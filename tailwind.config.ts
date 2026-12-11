import type { Config } from "tailwindcss";

// Brand tokens. The RGB triplets live in src/index.css (:root) so CSS and inline styles can use them with alpha too.
const c = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        graphite: c("graphite"),
        gold: { DEFAULT: c("gold"), light: c("gold-light"), deep: c("gold-deep") },
        cream: c("cream"),
        muted: c("muted"),
        dim: c("dim"),
        panel: c("panel"),
        raised: c("raised"),
        line: { DEFAULT: c("line"), soft: c("line-soft"), strong: c("line-strong") },
        ghost: c("ghost"),
        danger: c("danger"),
        info: c("info"),
        ok: c("ok"),
        alarm: c("alarm"),
        warn: c("warn"),
      },
      fontFamily: {
        display: ['"Bebas Neue"', "Impact", "sans-serif"],
        sans: ['"DM Sans"', "system-ui", "sans-serif"],
      },
      letterSpacing: { kicker: "0.16em" },
      maxWidth: { page: "1280px" },
    },
  },
  plugins: [],
} satisfies Config;
