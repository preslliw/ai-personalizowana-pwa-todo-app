/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class', // саме це важливо — dark mode через клас .dark на html/body
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // можна додати свої кольори, якщо хочеш
      },
    },
  },
  plugins: [],
}