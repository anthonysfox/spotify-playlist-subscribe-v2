import plugin from "tailwindcss/plugin";
import typography from "@tailwindcss/typography";

// ES module syntax: package.json has "type": "module", so Node loads this file
// as ESM, and `require` throws when Tailwind re-imports it on a CSS reload.

export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [
    plugin(function ({ addUtilities }) {
      addUtilities({
        ".rotate-y-180": {
          transform: "rotateY(180deg)",
        },
      });
    }),
    typography,
  ],
};
