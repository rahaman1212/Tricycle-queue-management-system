/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#16834A",
          dark: "#105C38",
          light: "#E7F4EC",
          50: "#F0F9F4",
          100: "#DCF1E4",
          200: "#BCE4CA",
          600: "#16834A",
          700: "#105C38",
          800: "#0C4529",
        },
        accent: "#F4C542",
        ink: "#17231D",
        muted: "#6B7280",
        canvas: "#F5F7F6",
        line: "#E5E7EB",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,36,28,0.04), 0 8px 24px rgba(16,36,28,0.06)",
        soft: "0 1px 3px rgba(16,36,28,0.08)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};
