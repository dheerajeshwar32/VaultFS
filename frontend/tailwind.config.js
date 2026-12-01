/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      gridTemplateColumns: {
        '16': 'repeat(16, minmax(0, 1fr))',
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"SF Pro Display"',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          '"SF Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        canvas: '#F5F5F7',
        surface: '#FFFFFF',
        inset: '#F2F2F7',
        ink: {
          primary: '#1D1D1F',
          secondary: '#515154',
          tertiary: '#6E6E73',
        },
        apple: {
          blue: '#0071E3',
          blueHover: '#0077ED',
          green: '#16A34A',
          indigo: '#5856D6',
          sky: '#0284C7',
          purple: '#9333EA',
          amber: '#D97706',
          red: '#E11D48',
        },
      },
      boxShadow: {
        'apple-card': '0 1px 2px rgba(0, 0, 0, 0.04), 0 8px 24px -6px rgba(0, 0, 0, 0.06)',
        'apple-elevated': '0 4px 12px rgba(0, 0, 0, 0.06), 0 20px 44px -12px rgba(0, 0, 0, 0.12)',
        'apple-segment': '0 1px 3px rgba(0, 0, 0, 0.10), 0 1px 1px rgba(0, 0, 0, 0.04)',
      },
    },
  },
  plugins: [],
};
