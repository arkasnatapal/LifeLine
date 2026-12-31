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
          DEFAULT: '#00F0FF',
          soft: 'rgba(0, 240, 255, 0.14)',
        },
        violet: {
          DEFAULT: '#A855F7',
          deep: '#7C3AED',
          soft: 'rgba(168, 85, 247, 0.16)',
        },
        mint: {
          DEFAULT: '#34D399',
          soft: 'rgba(52, 211, 153, 0.15)',
        },
        amber: {
          DEFAULT: '#FBBF24',
          soft: 'rgba(251, 191, 36, 0.14)',
        },
        rose: {
          DEFAULT: '#FB7185',
        },
        sky: {
          DEFAULT: '#38BDF8',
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
