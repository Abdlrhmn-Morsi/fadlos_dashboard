import type { Config } from 'tailwindcss'

export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#3155d9',
                    hover: '#2442b5',
                    light: '#eaf0ff',
                },
                secondary: {
                    DEFAULT: '#f3c94d',
                    hover: '#e5b936',
                    light: '#fff7db',
                },
                accent: '#cde8d5',
            },
            fontFamily: {
                sans: ['"Plus Jakarta Sans"', '"IBM Plex Sans Arabic"', 'system-ui', '-apple-system', 'sans-serif'],
                arabic: ['"IBM Plex Sans Arabic"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
            },
            borderRadius: {
                '3xl': '24px',
                '2xl': '20px',
                'xl': '16px',
                'lg': '12px',
                'md': '8px',
            },
            animation: {
                'float': 'float 3s ease-in-out infinite',
                'in': 'animate-in 0.5s ease-out',
                'fade': 'fade-in 0.5s ease-out',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-5px)' },
                },
                'fade-in': {
                    from: { opacity: '0' },
                    to: { opacity: '1' },
                },
                'animate-in': {
                    from: {
                        opacity: '0',
                        transform: 'translateY(10px)'
                    },
                    to: {
                        opacity: '1',
                        transform: 'translateY(0)'
                    },
                },
            },
        },
    },
    plugins: [],
} satisfies Config
