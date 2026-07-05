import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Message Future Me — warm letter palette
        primary: "#722F37",
        "primary-light": "#8B3A44",
        "primary-dark": "#5C252D",
        secondary: "#8B5CF6",
        background: "#FDF8F3",
        "background-alt": "#F5EDE4",
        surface: "#FFFBF7",
        ink: "#4A3428",
        "ink-light": "#6B5B4F",
        "ink-muted": "#8B7355",
        success: "#10B981",
        warning: "#F59E0B",
        error: "#EF4444",
        gold: "#D4A574",
        "gold-light": "#E8D4B8",
        parchment: "#F5EDE4",
        "parchment-light": "#FDF8F3",
        "parchment-dark": "#EDE4D8",
        burgundy: "#722F37",
        "rose-soft": "#FBE4E8",

        // Brand V1.1 — Soul Upgrade aliases
        "brand-wine": "#5A1E24",
        "brand-bone": "#F9F3E6",
        "brand-ink": "#1C1917",
        "brand-parchment": "#EDE4D8",

        // Obsidian accents for quiet, protected moments
        obsidian: "#0F0D0A",
        "obsidian-light": "#1A1612",
        "obsidian-glass": "rgba(26, 22, 18, 0.7)",
        "burgundy-deep": "#5A1E24",
        "burgundy-glow": "#8B3A44",
        "gold-dim": "#A68B5B",
        ivory: "#F9F3E6",
        "ivory-muted": "#B8A88A",

        brand: {
          wine: "#5A1E24",
          bone: "#F9F3E6",
          ink: "#1C1917",
          parchment: "#EDE4D8",
          obsidian: "#0F0D0A",
          burgundy: "#722F37",
          gold: "#D4A574",
          ivory: "#F9F3E6",
        },
      },
      // 100dvh statt 100vh: verhindert Höhen-Sprünge durch die mobile URL-Leiste
      // (Fallback für Browser ohne dvh-Support steht in globals.css)
      minHeight: {
        screen: "100dvh",
      },
      height: {
        screen: "100dvh",
      },
      fontFamily: {
        sans: ["Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        serif: ["Cormorant Garamond", "Georgia", "serif"],
        typewriter: ["Courier Prime", "Courier New", "monospace"],
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "glass-gradient": "linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)",
      },
      boxShadow: {
        sm: "0 1px 2px 0 rgba(74, 52, 40, 0.05)",
        md: "0 4px 6px -1px rgba(74, 52, 40, 0.08), 0 2px 4px -1px rgba(74, 52, 40, 0.04)",
        lg: "0 10px 15px -3px rgba(74, 52, 40, 0.1), 0 4px 6px -2px rgba(74, 52, 40, 0.05)",
        xl: "0 20px 25px -5px rgba(74, 52, 40, 0.1), 0 10px 10px -5px rgba(74, 52, 40, 0.04)",
        "glow-gold": "0 0 40px rgba(212, 165, 116, 0.3)",
        "glow-burgundy": "0 0 40px rgba(114, 47, 55, 0.3)",
        "glass": "0 8px 32px rgba(0, 0, 0, 0.3)",
        "glass-hover": "0 16px 48px rgba(0, 0, 0, 0.4)",
      },
      animation: {
        "float": "float 6s ease-in-out infinite",
        "pulse-glow": "pulse-glow 4s ease-in-out infinite",
        "drift": "drift 20s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "0.5" },
          "50%": { opacity: "1" },
        },
        drift: {
          "0%": { transform: "translate(0, 0)" },
          "25%": { transform: "translate(20px, -20px)" },
          "50%": { transform: "translate(0, -40px)" },
          "75%": { transform: "translate(-20px, -20px)" },
          "100%": { transform: "translate(0, 0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
