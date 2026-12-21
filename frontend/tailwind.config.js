/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './src/**/*.{js,ts,jsx,tsx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        mindware: {
          bg: {
            subtle: '#FBF9F5',
            canvas: '#F7F4EE',
            muted: '#EFECE4',
          },
          card: {
            DEFAULT: '#FFFFFF',
            hover: '#FAF8F3',
            active: '#F4F0E8',
          },
          border: {
            subtle: 'rgba(41, 37, 36, 0.08)',
            strong: 'rgba(41, 37, 36, 0.16)',
          },
          text: {
            primary: '#1C1917',
            secondary: '#57534E',
            muted: '#78716C',
          },
          terracotta: {
            50: '#FCF5F3',
            100: '#F9ECE7',
            200: '#F4DACF',
            300: '#EABFA5',
            400: '#E29373',
            500: '#D85A38',
            600: '#C74D2C',
            700: '#B84324',
            800: '#8E331B',
            900: '#692614',
          },
          emerald: '#15803D',
          amber: '#B45309',
          rose: '#BE123C',
        },
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'Geist', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'Geist Mono', 'JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'soft-sm': '0 1px 3px 0 rgba(28, 25, 23, 0.04), 0 1px 2px -1px rgba(28, 25, 23, 0.04)',
        'soft-md': '0 4px 12px -2px rgba(28, 25, 23, 0.06), 0 2px 6px -2px rgba(28, 25, 23, 0.04)',
        'soft-lg': '0 12px 24px -4px rgba(28, 25, 23, 0.08), 0 4px 12px -2px rgba(28, 25, 23, 0.04)',
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
}
