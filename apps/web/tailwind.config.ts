import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef8ff",
          100: "#d8eeff",
          200: "#b9e0ff",
          300: "#89cdff",
          400: "#52afff",
          500: "#2a8bff",
          600: "#136bfc",
          700: "#0d53e8",
          800: "#1143bc",
          900: "#143c94",
          950: "#0b2052",
        },
        navy: {
          800: "#111827",
          850: "#0f172a",
          900: "#0b0f19",
          950: "#06090e",
        },
        market: {
          up: "#10b981", // Emerald 500 for gains
          down: "#ef4444", // Red 500 for drops
          neutral: "#94a3b8"
        }
      },
    },
  },
  plugins: [],
};
export default config;
