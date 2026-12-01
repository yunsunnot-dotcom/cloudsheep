/** Tailwind — pastel cotton-candy palette + no preflight conflicts with transparent bg */
export default {
  content: ['./src/renderer/index.html', './src/renderer/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        candy: {
          white: '#FFF8FA',
          pink: '#FFB7CF',
          rose: '#FF9EC4',
          'pink-dark': '#E86A9B',
          lilac: '#E6D7FF',
          mint: '#D9F7EC',
          ink: '#5A465A',
        },
      },
      fontFamily: {
        sheep: ['"Segoe UI"', 'Comfortaa', 'Nunito', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
