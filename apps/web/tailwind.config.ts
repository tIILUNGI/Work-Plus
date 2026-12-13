import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#04080f",
          900: "#070d19",
          850: "#0a1220",
          800: "#0d1728",
          750: "#101c31",
          700: "#14223a",
          600: "#1b2d4b",
        },
        brand: {
          50: "#eef4ff",
          100: "#dbe7ff",
          200: "#b9d0ff",
          300: "#8bb0ff",
          400: "#5b8cff",
          500: "#2f6bff",
          600: "#1f55e8",
          700: "#1a44bb",
          800: "#1a3c93",
          900: "#1b3874",
        },
        mint: {
          200: "#ccffd4",
          300: "#9bf3a4",
          400: "#63e878",
          500: "#37cf55",
          600: "#22a941",
          700: "#1c8736",
        },
        night: {
          950: "#050514",
          900: "#070718",
          800: "#0a0a20",
          700: "#0e0f2a",
          600: "#151637",
        },
        iris: {
          200: "#d9d2ff",
          300: "#b9adff",
          400: "#9583ff",
          500: "#7460f7",
          600: "#5d47ea",
          700: "#4b36c9",
        },
        aqua: {
          300: "#7de3f4",
          400: "#4cc9e0",
          500: "#22aecb",
        },
        paper: {
          50: "#f8f9fe",
          100: "#f1f3fb",
          200: "#e7eaf6",
          300: "#d9deee",
        },
        slateink: {
          400: "#8b93b5",
          500: "#6b7396",
          600: "#4c5375",
          700: "#333a5c",
          800: "#1c2144",
          900: "#0b1035",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      opacity: {
        4: "0.04",
        6: "0.06",
        8: "0.08",
        12: "0.12",
        15: "0.15",
        18: "0.18",
        22: "0.22",
        35: "0.35",
        45: "0.45",
        55: "0.55",
        65: "0.65",
        85: "0.85",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(255,255,255,.06), 0 30px 80px -24px rgba(47,107,255,.45)",
        card: "0 24px 60px -32px rgba(0,0,0,.9)",
        soft: "0 12px 30px -18px rgba(0,0,0,.8)",
        float: "0 24px 60px -24px rgba(24,29,85,.28), 0 4px 14px -8px rgba(24,29,85,.18)",
        "float-lg": "0 40px 90px -40px rgba(24,29,85,.45)",
        iris: "0 18px 40px -16px rgba(116,96,247,.6)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to right, rgba(148,177,232,.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,177,232,.07) 1px, transparent 1px)",
      },
      keyframes: {
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-14px)" },
        },
        floatSlow: {
          "0%,100%": { transform: "translateY(0) rotate(0deg)" },
          "50%": { transform: "translateY(-22px) rotate(1.2deg)" },
        },
        glow: {
          "0%,100%": { opacity: "0.45" },
          "50%": { opacity: "0.9" },
        },
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        shimmer: {
          from: { backgroundPosition: "200% 0" },
          to: { backgroundPosition: "-200% 0" },
        },
        rise: {
          from: { opacity: "0", transform: "translateY(18px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        pingSoft: {
          "0%": { transform: "scale(1)", opacity: "0.6" },
          "80%,100%": { transform: "scale(2.2)", opacity: "0" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-slow": "floatSlow 9s ease-in-out infinite",
        glow: "glow 6s ease-in-out infinite",
        marquee: "marquee 32s linear infinite",
        rise: "rise .7s cubic-bezier(.22,1,.36,1) both",
        "ping-soft": "pingSoft 2.4s cubic-bezier(0,0,.2,1) infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
