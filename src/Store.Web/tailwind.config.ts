import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/context/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#FBF8F1',
          100: '#F5EDDC',
          200: '#E8D5B0',
          300: '#D8B97E',
          400: '#C69B53',
          500: '#B4833E',
          600: '#96682D',
          700: '#785024',
          800: '#5E3F20',
          900: '#4D341D',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        persian: ['Vazirmatn', 'Tahoma', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 20px 50px -15px rgba(10, 10, 11, 0.08)',
        card: '0 4px 24px -4px rgba(10, 10, 11, 0.05)',
      },
    },
  },
  plugins: [],
};

export default config;
