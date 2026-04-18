import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef7f7',
          100: '#d4ecec',
          200: '#a9d8d9',
          300: '#6fbec0',
          400: '#3da0a3',
          500: '#2a8588',
          600: '#1e6a6d',
          700: '#1a5557',
          800: '#174547',
          900: '#133638',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
