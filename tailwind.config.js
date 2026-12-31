/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        void: '#05060A',
        obsidian: '#0B0E17',
        surface: '#111624',
        elevated: '#171E30',
        cyan: {
          DEFAULT: '#00F0FF',
          soft: 'rgba(0, 240, 255, 0.14)',
        },
        violet: {
          DEFAULT: '#A855F7',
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
        ink: {
          primary: '#F8FAFC',
          secondary: '#94A3B8',
          muted: '#64748B',
        },
        border: {
          subtle: 'rgba(255, 255, 255, 0.09)',
          strong: 'rgba(255, 255, 255, 0.18)',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'sans-serif'],
        hero: ['"Syne"', '"Space Grotesk"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glass: '0 12px 40px rgba(0, 0, 0, 0.48)',
        panel: '0 20px 60px rgba(0, 0, 0, 0.65)',
        'glow-cyan': '0 0 36px rgba(0, 240, 255, 0.28)',
        'glow-violet': '0 0 40px rgba(168, 85, 247, 0.26)',
      },
    },
  },
  plugins: [],
};
