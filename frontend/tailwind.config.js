/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        honey: {
          50: '#fef9ed',
          100: '#fdf2d5',
          200: '#fae2aa',
          300: '#f6cc74',
          400: '#f2ae3c',
          500: '#ee9419',
          600: '#d9750f',
          700: '#b45610',
          800: '#924414',
          900: '#783913',
        },
        earth: {
          50: '#f7f6f4',
          100: '#eeebe6',
          200: '#dcd7cc',
          300: '#c5bdad',
          400: '#aca08a',
          500: '#8f826d',
          600: '#766a59',
          700: '#5f564a',
          800: '#4d473e',
          900: '#3f3b35',
        },
      },
      fontFamily: {
        display: ['Cormorant Garamond', 'serif'],
        body: ['Lora', 'serif'],
        sans: ['Inter', 'sans-serif'],
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(238, 148, 25, 0.5)' },
          '100%': { boxShadow: '0 0 20px rgba(238, 148, 25, 0.8)' },
        },
      },
    },
  },
  plugins: [],
}
