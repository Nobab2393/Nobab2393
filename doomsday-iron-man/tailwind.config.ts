import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { ink: "#07080c", blood: "#a1121f", gold: "#ffd400" } } },
  plugins: [],
} satisfies Config;
