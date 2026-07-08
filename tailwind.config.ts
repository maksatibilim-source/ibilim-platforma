import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EEF7F1",
          100: "#D8EDE0",
          600: "#239354",
          700: "#1E7A46",
          800: "#176037",
          900: "#0F4527",
        },
        gold: {
          100: "#F7EDD4",
          400: "#D4A017",
          500: "#B8860B",
        },
        surface: {
          light: "#F8F7F2",
          dark: "#101914",
          card: "#18241D",
          border: "#24352B",
        },
        danger: "#C0392B",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
      },
    },
  },
  plugins: [],
};

export default config;
