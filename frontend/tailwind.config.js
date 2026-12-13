/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { DEFAULT: '#171433', soft: '#4b4872', faint: '#8885a8' },
        stage: '#eceaf6',
        violet: { stub: '#4a2fe0', deep: '#2b1a99' },
        glow: '#d6ff3f',
        coral: '#ff5d73',
      },
    },
  },
  plugins: [],
};
