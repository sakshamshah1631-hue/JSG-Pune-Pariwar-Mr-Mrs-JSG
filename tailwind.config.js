/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        gala: {
          950: '#03081C',
          900: '#050E36',
          850: '#07154B',
          800: '#081B66',
          700: '#0B2586',
        },
        gold: {
          300: '#FDE68A',
          400: '#F5C542',
          500: '#EAB308',
          600: '#CA8A04',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Calibri"', 'system-ui', 'sans-serif'],
        display: ['"Cinzel"', '"Georgia"', 'serif'],
        hindi: ['"Nirmala UI"', '"Noto Sans Devanagari"', '"Mangal"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
