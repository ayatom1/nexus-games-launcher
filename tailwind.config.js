/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'nexus-black': '#000000',
                'nexus-gray': '#1a1a1a',
                'nexus-gray-light': '#2a2a2a',
                'nexus-gray-lighter': '#404040',
                'nexus-silver': '#505050',
            },
            fontFamily: {
                'sans': ['Inter', 'system-ui', 'sans-serif'],
            },
            backgroundImage: {
                'nexus-gradient': 'linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #2a2a2a 100%)',
                'nexus-gradient-hover': 'linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 50%, #404040 100%)',
            },
        },
    },
    plugins: [],
}
