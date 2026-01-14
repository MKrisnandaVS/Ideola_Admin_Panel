/** @type {import('tailwindcss').Config} */
const withMT = require("@material-tailwind/react/utils/withMT");

module.exports = withMT({
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Custom warna Ideola
        ideola: {
          DEFAULT: "#FBEF76", // Kuning Utama
          dark: "#F9A825",    // Kuning Gelap (buat border/text)
          bg: "#1a1b1e"       // Background gelap (opsional, buat chart)
        }
      },
    },
  },
  plugins: [],
});
