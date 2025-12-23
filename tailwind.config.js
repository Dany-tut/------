/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // Включаем поддержку темной темы через класс
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#000000',
          light: '#333333',
        },
        dark: {
          bg: '#0A0A0A', // Почти черный для карточек
          surface: '#111111', // Очень темный для поверхностей
          border: '#1A1A1A', // Темный для границ
        },
      },
    },
  },
  plugins: [],
}
