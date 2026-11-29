import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#f7f9fb',
        surface: '#ffffff',
        'surface-low': '#f2f4f6',
        'surface-container': '#eceef0',
        ink: '#191c1e',
        muted: '#58413f',
        outline: '#8c716e',
        'outline-variant': '#e0bfbb',
        primary: '#6f0009',
        vermilion: '#911c1c',
        'vermilion-dark': '#751616',
        'vermilion-soft': '#ffdad6',
        gold: '#fed65b',
        'gold-dark': '#735c00',
        tertiary: '#263448',
      },
      fontFamily: {
        sans: [
          'Inter',
          'Microsoft YaHei',
          'PingFang SC',
          'Hiragino Sans GB',
          'Noto Sans CJK SC',
          'Arial',
          'sans-serif',
        ],
        serif: ['Source Serif 4', 'Noto Serif SC', 'SimSun', 'serif'],
      },
      boxShadow: {
        card: '0 2px 8px rgba(25, 28, 30, 0.05)',
      },
    },
  },
  plugins: [],
};

export default config;
