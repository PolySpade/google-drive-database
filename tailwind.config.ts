import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#F9F8F5",
        surface: "#FFFFFF",
        border: "#E8E5DE",
        "border-mid": "#D3CFC4",
        text: "#1A1916",
        muted: "#7A7669",
        hint: "#B0AA9E",
        accent: "#2A5C45",
        "accent-light": "#EAF2EE",
        amber: "#A0622A",
        "amber-light": "#FBF0E6",
        blue: "#1A4A7A",
        "blue-light": "#EAF0F8",
        red: "#8B2020",
        "red-light": "#FAEBEB",
        purple: "#4A3080",
        "purple-light": "#EEEAF8",
      },
      fontFamily: {
        sans: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-fraunces)", "Georgia", "serif"],
        mono: ["var(--font-dm-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
