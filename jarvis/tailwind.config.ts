import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0A0A0F',
        surface: {
          DEFAULT: '#111118',
          2: '#16161F',
        },
        blue: {
          DEFAULT: '#1A56DB',
          hover: '#2563EB',
          dim: 'rgba(26,86,219,0.15)',
        },
        text: {
          DEFAULT: '#F0F0F5',
          muted: '#9B9BAA',
          dim: '#5C5C70',
        },
        border: 'rgba(255,255,255,0.08)',
      },
      fontFamily: {
        sans: ['Space Grotesk', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      backgroundImage: {
        'blue-gradient': 'linear-gradient(135deg, #1A56DB, #2563EB)',
        'dark-gradient': 'linear-gradient(180deg, #0A0A0F 0%, #0F0F18 100%)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease forwards',
        'slide-in': 'slideIn 0.25s ease forwards',
        'pulse-ring': 'pulse-ring 2s ease infinite',
        'spin-slow': 'spin-slow 8s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
