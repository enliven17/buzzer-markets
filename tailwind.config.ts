import type { Config } from "tailwindcss";

// Class number = pixels (p-24 is 24px), as in the reference design system.
const px = (ns: number[]) => Object.fromEntries(ns.map((n) => [n, `${n}px`]));

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}", "./hooks/**/*.{ts,tsx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    screens: { xs: "480px", sm: "768px", md: "940px", lg: "1200px" },
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["var(--font-plex)", "ui-monospace", "monospace"],
      },
      fontWeight: { normal: "400", medium: "500", semibold: "500" },
      colors: {
        "primary-background": "var(--color-primary-background)",
        "secondary-background": "var(--color-secondary-background)",
        "secondary-background-dark": "var(--color-secondary-background-dark)",
        "primary-label": "var(--color-primary-label)",
        "secondary-label": "var(--color-secondary-label)",
        "secondary-label-aa": "var(--color-secondary-label-aa)",
        "tertiary-label": "var(--color-tertiary-label)",
        disabled: "var(--color-disabled)",
        border: "var(--color-border)",
        shading: "var(--color-shading)",
        "shading-dark": "var(--color-shading-dark)",
        hover: "var(--color-hover)",
        "button-label-primary": "var(--color-button-label-primary)",
        green: "var(--color-green)",
        "accent-green": "var(--color-accent-green)",
        "soft-red": "var(--color-soft-red)",
        "green-shading": "var(--color-green-shading)",
        red: "var(--color-red)",
        "unwrap-red": "var(--color-unwrap-red)",
        "shading-red": "var(--color-shading-red)",
        up: { DEFAULT: "var(--color-up)", text: "var(--color-up-text)", tint: "var(--color-up-tint)" },
        down: { DEFAULT: "var(--color-down)", text: "var(--color-down-text)", tint: "var(--color-down-tint)" },
      },
      spacing: px([2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 54, 64, 84, 96, 112, 128, 164, 196]),
      borderRadius: px([4, 8, 10, 12, 16, 20, 24, 32]),
      boxShadow: {
        lg: "0 4px 15px #00000026",
        sm: "0 4px 10px #0000000f",
        "2xl": "0 4px 10px #0003",
        long: "0 1px 2px #0000000d, 0 8px 16px #0000000d, 0 20px 32px #0000000d",
        popover: "0 8px 40px #00000040, 0 0 3px #0000008c",
      },
      backgroundImage: {
        elevated: "var(--color-elevated-background-gradient)",
      },
      transitionTimingFunction: { DEFAULT: "cubic-bezier(.4,0,.2,1)" },
      transitionDuration: { DEFAULT: "150ms" },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "fade-up-in": { from: { opacity: "0", transform: "translateY(5px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        spin: { to: { transform: "rotate(360deg)" } },
        "rise-in": { from: { opacity: "0", transform: "translateY(16px) scale(.985)" }, to: { opacity: "1", transform: "none" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(calc(-50% - 6px))" } },
      },
      animation: {
        "fade-in": "fade-in .35s cubic-bezier(.4,0,.2,1)",
        "fade-up-in": "fade-up-in .3s cubic-bezier(0,0,.2,1)",
        "spin-slow": "spin 24s linear infinite",
        marquee: "marquee 40s linear infinite",
        "rise-in": "rise-in .6s cubic-bezier(.16,1,.3,1) both",
      },
      maxWidth: { feed: "560px", dialog: "390px", page: "1384px" },
    },
  },
};

export default config;
