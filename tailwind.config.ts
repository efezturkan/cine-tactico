import type { Config } from "tailwindcss";

const config: Config = {
  future: { hoverOnlyWhenSupported: true },
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/web/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    // Sınıf adı içeren veri dosyaları (avatar gradyanları vb.) taranmazsa stiller sessizce kaybolur
    "./src/types/**/*.{ts,tsx}",
    "./src/data/**/*.{ts,tsx}",
    "./src/i18n/**/*.{ts,tsx}",
    "./src/utils/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Tek kaynak: src/app/globals.css :root (--c-* kanalları). `bg-cell/50` gibi opaklık çalışır.
        background: "rgb(var(--c-canvas) / <alpha-value>)",
        foreground: "rgb(var(--c-fg) / <alpha-value>)",
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        board: "rgb(var(--c-board) / <alpha-value>)",
        cell: "rgb(var(--c-cell) / <alpha-value>)",
        elevated: "rgb(var(--c-elevated) / <alpha-value>)",
        fg: "rgb(var(--c-fg) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        danger: "rgb(var(--c-danger) / <alpha-value>)",
        valid: "rgb(var(--c-valid) / <alpha-value>)",
        xo: {
          x: "rgb(var(--c-xo-x) / <alpha-value>)",
          "x-light": "rgb(var(--c-xo-x-light) / <alpha-value>)",
          "x-dark": "rgb(var(--c-xo-x-dark) / <alpha-value>)",
          o: "rgb(var(--c-xo-o) / <alpha-value>)",
        },
        gilt: {
          DEFAULT: "rgb(var(--c-gilt) / <alpha-value>)",
          light: "rgb(var(--c-gilt-light) / <alpha-value>)",
          dark: "rgb(var(--c-gilt-dark) / <alpha-value>)",
        },
        paper: "rgb(var(--c-paper) / <alpha-value>)",
        mode: {
          teal: "rgb(var(--c-mode-teal) / <alpha-value>)",
          violet: "rgb(var(--c-mode-violet) / <alpha-value>)",
        },
        // Eski sınıf adları (night, gold, ink...) yeni tokenlara bağlı: kod taşınana kadar çalışmaya devam eder.
        night: "rgb(var(--c-canvas) / <alpha-value>)",
        panel: "rgb(var(--c-board) / <alpha-value>)",
        control: {
          DEFAULT: "rgb(var(--c-cell) / <alpha-value>)",
          hover: "rgb(var(--c-elevated) / <alpha-value>)",
        },
        gold: {
          DEFAULT: "rgb(var(--c-xo-x) / <alpha-value>)",
          hover: "rgb(var(--c-xo-x-light) / <alpha-value>)",
          active: "rgb(var(--c-xo-x-dark) / <alpha-value>)",
        },
        ink: "rgb(var(--c-fg) / <alpha-value>)",
        "team-red": "rgb(var(--c-danger) / <alpha-value>)",
        "team-blue": "rgb(var(--c-xo-o) / <alpha-value>)",
        scored: "rgb(var(--c-valid) / <alpha-value>)",
        missed: "rgb(var(--c-danger) / <alpha-value>)",
      },
      fontFamily: {
        // Sistem yazı tipi: indirme yok. `serif` ve `display` adları eski sınıflar için aynı yığına bağlı.
        sans: ["var(--font-sans)"],
        serif: ["var(--font-sans)"],
        display: ["var(--font-sans)"],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      animation: {
        "pulse-fast": "pulse 0.8s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "card-in": "card-in 0.35s ease-out both",
        "banner-in": "banner-in 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both",
        "reel-spin": "reel-spin 4s linear infinite",
        shake: "shake 0.18s ease-in-out",
      },
      keyframes: {
        "card-in": {
          "0%": {
            opacity: "0",
            transform: "translateY(12px) scale(0.98)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0) scale(1)",
          },
        },
        "banner-in": {
          "0%": {
            opacity: "0",
            transform: "scale(0.85)",
          },
          "60%": {
            opacity: "1",
            transform: "scale(1.03)",
          },
          "100%": {
            opacity: "1",
            transform: "scale(1)",
          },
        },
        "reel-spin": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        shake: {
          "0%, 100%": { transform: "translateX(0)" },
          "25%": { transform: "translateX(-3px)" },
          "75%": { transform: "translateX(3px)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
