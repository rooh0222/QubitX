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
          quantum: "#00D4AA",
        },
        teal: {
          quantum: "#14B8A6",
        },
        indigo: {
          quantum: "#6366F1",
        },
        bg: {
          main: "#090D14",
          secondary: "#101722",
          card: "#151C27",
          elevated: "#1B2633",
        },
        text: {
          primary: "#FFFFFF",
          secondary: "#A5B4C5",
          muted: "#718096",
        },
        status: {
          success: "#10B981",
          warning: "#F59E0B",
          error: "#EF4444",
        },
        border: {
          subtle: "rgba(148,163,184,0.14)",
          strong: "rgba(148,163,184,0.24)",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      backgroundImage: {
        "quantum-gradient":
          "linear-gradient(115deg, #00D4AA 0%, #14B8A6 45%, #6366F1 100%)",
        "quantum-radial":
          "radial-gradient(ellipse at top left, rgba(0,212,170,0.12), transparent 55%), radial-gradient(ellipse at bottom right, rgba(99,102,241,0.10), transparent 55%)",
      },
      boxShadow: {
        "glow-emerald": "0 0 24px -6px rgba(0, 212, 170, 0.35)",
        "glow-indigo": "0 0 24px -6px rgba(99, 102, 241, 0.35)",
        "panel": "0 12px 40px rgba(0, 0, 0, 0.45)",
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
