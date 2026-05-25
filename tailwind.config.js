/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        vendor: {
          primary: 'var(--vendor-primary, #10b981)',
          secondary: 'var(--vendor-secondary, #059669)',
          accent: 'var(--vendor-accent, #34d399)',
        },
        surface: {
          primary: 'var(--bg-primary)',
          secondary: 'var(--bg-secondary)',
          tertiary: 'var(--bg-tertiary)',
          card: 'var(--bg-card)',
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      },
      textColor: {
        skin: {
          base: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        }
      },
      borderColor: {
        skin: 'var(--border-primary)',
      }
    },
  },
  plugins: [],
}
