/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ── Palette DMT ──────────────────────────────────
        dmt: {
          50:  '#eef2f9',
          100: '#d5dff0',
          200: '#aabfe1',
          500: '#3b6fbf',
          600: '#2a5aaa',
          700: '#1e4490',
          800: '#1e3a6e',   // couleur principale navbar / sidebar
          900: '#152b52',
        },
        // ── Accent teal (boutons d'action) ───────────────
        teal: {
          500: '#0e7490',
          600: '#0c6478',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
