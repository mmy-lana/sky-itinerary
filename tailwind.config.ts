import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";
import animate from "tailwindcss-animate";

/**
 * The palette is closed: `theme.colors` replaces Tailwind's default scale, so a
 * component cannot reach for `slate-500` or `sky-600` and silently inherit a
 * stock hue. Every token below is measured; the contrast pairs that matter are
 * recorded in the README table and re-checked by `npm run verify:ui`.
 *
 * Two neutral families are deliberate:
 *   ink  - warm paper-to-charcoal neutrals for surfaces, borders, and copy.
 *   jade - the single interactive family (actions, links, focus, selection).
 * The remaining four families are semantic, not decorative: they name the
 * activity categories and the destructive action, and each ships a tint (50), a
 * border (200), and a text shade (700) that measure above 4.5:1.
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    colors: {
      inherit: "inherit",
      current: "currentColor",
      transparent: "transparent",
      white: "#ffffff",
      black: "#000000",
      ink: {
        50: "#fbfaf7",
        100: "#f4f2ec",
        200: "#e3ded1",
        300: "#c9c2b1",
        400: "#6a6557",
        500: "#5c584c",
        600: "#4a463c",
        700: "#3a372f",
        800: "#2b2922",
        900: "#1c1b16",
        950: "#131310",
      },
      jade: {
        50: "#eef6f3",
        100: "#d8ebe4",
        200: "#b4d8cd",
        300: "#86bdb0",
        400: "#4f9c8d",
        500: "#2f8172",
        600: "#256a5e",
        700: "#1d544b",
        800: "#173f39",
        900: "#12302c",
      },
      brass: {
        50: "#fbf3e2",
        100: "#f5e6c5",
        200: "#ecdcb8",
        300: "#d9bc7d",
        400: "#bb9440",
        500: "#9a7522",
        600: "#856218",
        700: "#7a5a12",
      },
      plum: {
        50: "#f7eff5",
        100: "#eedde9",
        200: "#e3cfe0",
        300: "#cba7c4",
        400: "#a877a0",
        500: "#8b5283",
        600: "#7a4473",
        700: "#6d3a63",
      },
      pine: {
        50: "#eef4ea",
        100: "#dcead2",
        200: "#cfe0c4",
        300: "#a9c894",
        400: "#7aa963",
        500: "#5b8a45",
        600: "#4a7333",
        700: "#3f5c26",
      },
      steel: {
        50: "#eff3f7",
        100: "#dfe8f0",
        200: "#cfdbe6",
        300: "#a4bacd",
        400: "#6f8fa8",
        500: "#4a6b83",
        600: "#3a566c",
        700: "#2d4a63",
      },
      brick: {
        50: "#fbeeec",
        100: "#f6dcda",
        200: "#f0cec9",
        300: "#dfa39c",
        400: "#c47064",
        500: "#b2503f",
        600: "#a5342a",
        700: "#8c2a22",
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", ...defaultTheme.fontFamily.sans],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(28 27 22 / 0.05), 0 1px 3px 0 rgb(28 27 22 / 0.08)",
      },
    },
  },
  plugins: [animate],
};

export default config;
