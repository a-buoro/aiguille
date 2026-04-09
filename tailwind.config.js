/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        aiguille: {
          green: "var(--aiguille-green)",
          olive: "var(--aiguille-olive)",
          cream: "var(--aiguille-cream)",
        },
      },
      fontFamily: {
        sans: ["var(--font-aiguille-sans)", "system-ui", "sans-serif"],
        display: [
          "var(--font-aiguille-display)",
          "Georgia",
          "serif",
        ],
        ticker: ["var(--font-aiguille-ticker)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
  future: {
    hoverOnlyWhenSupported: true,
  },
};
