import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        navy: {
          950: '#040814',
          900: '#060B18',
          850: '#0B1221',
          800: '#111B2E',
          700: '#1A2742',
        },
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(37, 99, 235, 0.35)',
        'glow-cyan': '0 0 36px -12px rgba(6, 182, 212, 0.35)',
      },
      backgroundImage: {
        'grid-subtle':
          'linear-gradient(to right, rgba(148, 163, 184, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.06) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid-subtle': '44px 44px',
      },
    },
  },
  plugins: [],
};

export default config;
