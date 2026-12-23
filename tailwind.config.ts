import type { Config } from "tailwindcss";

// Brand theme. Swap these values to make the site your own.
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { night: "#150d22", plum: "#221634", line: "#4a3460", ink: "#3A1C2B", pink: "#E8447A", rose: "#FF7FAE", mauve: "#B9A3C6", blush: "#FCE4EC", paper: "#FBF6FA" },
      fontFamily: { heading: ["'EB Garamond Variable'", "Georgia", "serif"], body: ["Poppins", "system-ui", "sans-serif"], mono: ["'IBM Plex Mono'", "ui-monospace", "monospace"] },
    },
  },
} satisfies Config;
