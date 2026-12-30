import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sand: {
          50: "#FAF8F5",
          100: "#F3EFE8",
          200: "#E7E0D3",
          300: "#D5C9B6",
        },
        obsidian: {
          900: "#111111",
          800: "#1E1E1E",
          700: "#333333",
        },
        copper: {
          500: "#C86D3B",
          600: "#B25A2A",
          700: "#94481F",
          100: "#F8E9DF",
        },
        emeraldBrand: {
          700: "#1F4E43",
          800: "#163A32",
          100: "#E3F0EC",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
