/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        background: "#07111f",
        foreground: "#edf4ff",
        primary: "#5eead4",
        accent: "#60a5fa",
        secondary: "#f59e0b",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(94, 234, 212, 0.22), 0 24px 70px rgba(8, 15, 31, 0.45)",
      },
      backgroundImage: {
        "hero-grid":
          "radial-gradient(circle at 20% 20%, rgba(96, 165, 250, 0.16), transparent 26%), radial-gradient(circle at 80% 0%, rgba(94, 234, 212, 0.16), transparent 26%), linear-gradient(135deg, rgba(8,15,31,1) 0%, rgba(12,22,45,0.96) 45%, rgba(6,10,22,1) 100%)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
