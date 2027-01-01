/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        void: '#030408',
        obsidian: '#0B0D17',
        surface: '#101424',
        elevated: '#161C30',
        cyan: {
          DEFAULT: 'rgb(var(--accent-cyan) / <alpha-value>)',
          soft: 'rgb(var(--accent-cyan) / 0.14)',
        },
        violet: {
          DEFAULT: 'rgb(var(--accent-violet) / <alpha-value>)',
          deep: 'rgb(var(--accent-violet-deep) / <alpha-value>)',
          soft: 'rgb(var(--accent-violet) / 0.16)',
        },
        mint: {
          DEFAULT: 'rgb(var(--accent-mint) / <alpha-value>)',
          soft: 'rgb(var(--accent-mint) / 0.15)',
        },
        amber: {
          DEFAULT: 'rgb(var(--accent-amber) / <alpha-value>)',
          soft: 'rgb(var(--accent-amber) / 0.14)',
        },
        rose: {
          DEFAULT: 'rgb(var(--accent-rose) / <alpha-value>)',
        },
        sky: {
          DEFAULT: 'rgb(var(--accent-sky) / <alpha-value>)',
        },
        ink: {
          primary: '#F8FAFC',
          secondary: '#94A3B8',
          muted: '#64748B',
        },
        border: {
          subtle: 'rgba(255, 255, 255, 0.12)',
          strong: 'rgba(255, 255, 255, 0.24)',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"Space Grotesk"', 'sans-serif'],
        hero: ['"Bricolage Grotesque"', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glass: '0 20px 50px rgba(0, 0, 0, 0.55)',
        panel: '0 28px 80px rgba(0, 0, 0, 0.72)',
        'glow-cyan': '0 0 36px rgba(0, 240, 255, 0.28)',
        'glow-violet': '0 0 40px rgba(168, 85, 247, 0.26)',
        'glow-mint': '0 0 32px rgba(52, 211, 153, 0.24)',
      },
    },
  },
  plugins: [],
};
