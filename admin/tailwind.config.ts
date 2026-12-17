import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#142D4E',
          light: '#1E3F6B',
          dark: '#0D1E36',
        },
        teal: {
          DEFAULT: '#16B8A6',
          soft: '#E6FAF7',
          dark: '#0F8E80',
        },
        surface: '#F8FAFC',
      },
    },
  },
  plugins: [],
};

export default config;
