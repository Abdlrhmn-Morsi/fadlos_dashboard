import axios from 'axios';

// Create axios instance
const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api/v1',
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: true, // If using cookies
});

// Request interceptor for adding the bearer token and language header
api.interceptors.request.use(
    (config) => {
        // Token is now handled by HttpOnly cookies automatically by the browser
        
        // Add language header for backend translations
        const language = localStorage.getItem('language') || 'ar';
        config.headers['lang'] = language;
        
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Prevent multiple simultaneous refresh attempts
let isRefreshing = false;
let refreshPromise: Promise<any> | null = null;

function redirectToLoginWhenRequired() {
    const path = window.location.pathname.replace(/\/+$/, '');
    // Paddle payment links must survive an anonymous auth bootstrap. API
    // failures still reject normally; protected routes keep their login guard.
    if (path !== '/login' && path !== '/checkout') {
        window.location.href = '/login';
    }
}

// Response interceptor for handling errors
api.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error) => {
        const originalRequest = error.config;

        if(error.response?.status === 401 && ['/auth/google/business','/auth/register/google/store-owner'].includes(originalRequest?.url)) return Promise.reject(error);

        // Handle 401 Unauthorized
        if (error.response && error.response.status === 401 && !originalRequest._retry) {
            // We ignore 401s from the refresh endpoint itself to prevent infinite loops
            if (originalRequest.url === '/auth/refresh-token' || originalRequest.url?.includes('login')) {
                redirectToLoginWhenRequired();
                return Promise.reject(error);
            }

            if (!isRefreshing) {
                isRefreshing = true;
                originalRequest._retry = true;

                refreshPromise = api.post('/auth/refresh-token')
                    .then((res) => {
                        return res;
                    })
                    .catch((err) => {
                        // Refresh token failed/expired
                        redirectToLoginWhenRequired();
                        return Promise.reject(err);
                    })
                    .finally(() => {
                        isRefreshing = false;
                        refreshPromise = null;
                    });
            }

            try {
                await refreshPromise;
                // Retry the original request after successful refresh
                return api(originalRequest);
            } catch (err) {
                return Promise.reject(err);
            }
        }

        return Promise.reject(error);
    }
);

export default api;
