import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0F1420",
        panel: "#151A26",
        border: "#232838",
        gold: "#C9A24B",
        goldLight: "#D9B25E",
        muted: "#8B93A7",
        faint: "#5A6178",
        cream: "#f5f0c8",
        sky: "#dce4ed",
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "serif"],
        sans: ["var(--font-inter)", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
