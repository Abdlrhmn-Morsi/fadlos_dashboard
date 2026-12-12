import type { User } from '../../../contexts/AuthContext';
import type { GoogleRegistration } from '../google-registration';
import apiService from '../../../services/api.service';
import {
    getPortal,
    portalAllowsRegistration,
    portalAuthPath,
} from '../../../portal';

/**
 * Authentication & Registration API
 */
export interface BusinessGoogleResponse {
    user?: User;
    requiresVerification?: boolean;
    verificationToken?: string;
    requiresRegistration?: boolean;
    registrationToken?: string;
    googleProfile?: GoogleRegistration['googleProfile'];
}
export const authApi = {
    googleBusiness: async (
        idToken: string,
    ): Promise<BusinessGoogleResponse> => {
        if (getPortal() !== 'business')
            throw new Error('Google business login unavailable');
        return apiService.post('/auth/google/business', { idToken });
    },
    registerGoogleStoreOwner: async (
        data: object,
    ): Promise<BusinessGoogleResponse> => {
        if (getPortal() !== 'business')
            throw new Error('Google business registration unavailable');
        return apiService.post('/auth/register/google/store-owner', data);
    },
    linkGoogle: async (idToken: string) =>
        apiService.post('/auth/google/link', { idToken }),

    /**
     * Login user
     */
    login: async (credentials: any) => {
        return apiService.post(
            portalAuthPath(getPortal(), 'login'),
            credentials,
        );
    },

    /**
     * Register a new store owner
     */
    registerStoreOwner: async (data: any) => {
        if (!portalAllowsRegistration(getPortal()))
            throw new Error('Store registration is unavailable in this portal');
        return apiService.post('/auth/register/store-owner', data);
    },

    /**
     * Fetch active business types
     */
    getActiveBusinessTypes: async () => {
        return apiService.get('/business-types/active');
    },

    /**
     * Fetch active towns
     */
    getTowns: async () => {
        return apiService.get('/towns');
    },

    /**
     * Fetch active places for a specific town
     */
    getPlacesByTown: async (townId: string) => {
        return apiService.get(`/places/by-town/${townId}`);
    },

    /**
     * Verify email with 6-digit code
     */
    verifyEmail: async (token: string, code: string) => {
        return apiService.post(
            '/auth/verify-email',
            { code },
            {
                headers: { Authorization: `Bearer ${token}` },
            },
        );
    },

    /**
     * Resend verification code
     */
    resendVerificationCode: async (token: string) => {
        return apiService.post(
            '/auth/resend-verification',
            {},
            {
                headers: { Authorization: `Bearer ${token}` },
            },
        );
    },

    /**
     * Request a password reset code
     */
    forgotPassword: async (identifier: string, role?: string) => {
        return apiService.post(portalAuthPath(getPortal(), 'forgot-password'), {
            identifier,
            role,
        });
    },

    /**
     * Verify the password reset code
     */
    verifyResetCode: async (code: string, sessionToken: string) => {
        return apiService.post(
            '/auth/verify-reset-code',
            { code },
            {
                headers: { Authorization: `Bearer ${sessionToken}` },
            },
        );
    },

    /**
     * Reset password using the reset token
     */
    resetPassword: async (newPassword: string, authorizedToken: string) => {
        return apiService.post(
            '/auth/reset-password',
            { newPassword },
            {
                headers: { Authorization: `Bearer ${authorizedToken}` },
            },
        );
    },
};

export default authApi;
