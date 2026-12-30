import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        emerald: {
          quantum: "#60A5FA",
        },
        teal: {
          quantum: "#3B82F6",
        },
        indigo: {
          quantum: "#1D4ED8",
        },
        bg: {
          main: "#04070F",
          secondary: "#070F1F",
          card: "#081122",
          elevated: "#13223D",
        },
        text: {
          primary: "#FFFFFF",
          secondary: "#9FB2CC",
          muted: "#7589A6",
        },
        status: {
          success: "#10B981",
          warning: "#F59E0B",
          error: "#EF4444",
        },
        border: {
          subtle: "rgba(147,197,253,0.14)",
          strong: "rgba(147,197,253,0.28)",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      backgroundImage: {
        "quantum-gradient":
          "linear-gradient(115deg, #93C5FD 0%, #3B82F6 48%, #1D4ED8 100%)",
        "quantum-radial":
          "radial-gradient(ellipse at top left, rgba(59,130,246,0.16), transparent 55%), radial-gradient(ellipse at bottom right, rgba(29,78,216,0.14), transparent 55%)",
      },
      boxShadow: {
        "glow-emerald": "0 10px 28px -10px rgba(37, 99, 235, 0.55)",
        "glow-indigo": "0 10px 28px -10px rgba(29, 78, 216, 0.5)",
        "panel": "0 18px 48px rgba(2, 6, 23, 0.55)",
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
      },
    },
  },
  plugins: [],
};

export default config;
