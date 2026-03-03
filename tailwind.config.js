/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
                mono: ['Space Mono', 'monospace'],
            },
            colors: {
                darkest: '#0a0a0f',
                dark: '#111118',
                mid: '#1a1a26',
                panel: '#22223a',
                border: '#2d2d4a',
                accent: {
                    cyan: '#00d4ff',
                    purple: '#8b5cf6',
                    pink: '#ec4899',
                    green: '#10b981',
                    orange: '#f59e0b',
                    red: '#ef4444',
                },
                text: {
                    primary: '#e2e8f0',
                    muted: '#64748b',
                    dim: '#374151',
                },
            },
            boxShadow: {
                glow: '0 0 20px rgba(0,212,255,0.15)',
                'glow-purple': '0 0 20px rgba(139,92,246,0.2)',
                'glow-pink': '0 0 15px rgba(236,72,153,0.2)',
                'glow-green': '0 0 15px rgba(16,185,129,0.2)',
            },
        },
    },
    plugins: [],
}
