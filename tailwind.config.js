/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Inter"',
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Text"',
          '"Segoe UI"',
          "sans-serif",
        ],
        mono: [
          '"JetBrains Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      colors: {
        canvas: "#ECECE9",
        shell: "#F8F8F6",
        ink: "#111111",
        muted: "#5E5E64",
        butter: "#F7FAD2",
        "butter-hover": "#EEF2B6",
        obsidian: "#141417",
      },
    },
  },
  plugins: [],
};
