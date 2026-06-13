/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Sora', 'sans-serif'],
        body: ['Outfit', 'sans-serif'],
      },
      colors: {
        midnight: '#070b14',
        surface: '#0f1629',
        panel: '#151d32',
        primary: '#818cf8',
        secondary: '#2dd4bf',
        accent: '#fbbf24',
        mint: '#2dd4bf',
        glow: '#818cf8',
      },
      boxShadow: {
        glow: '0 0 40px rgba(45, 212, 191, 0.15)',
        'glow-violet': '0 0 40px rgba(129, 140, 248, 0.2)',
      },
    },
  },
  plugins: [],
};
