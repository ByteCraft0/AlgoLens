/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/App.jsx",
    "./src/pages/**/*.{js,jsx}",
    "./src/components/**/*.{js,jsx}",
    "./src/visualizers/**/*.{js,jsx}",
    "./src/styles/**/*.{js,jsx}",
    "./src/context/**/*.{js,jsx}",
    "./src/hooks/**/*.{js,jsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#0D1117',
          sidebar: '#161B22',
          surface: '#1C2128',
          border: '#30363D',
          text: '#E6EDF3',
          muted: '#8B949E',
        },
        light: {
          bg: '#F6F8FA',
          sidebar: '#FFFFFF',
          surface: '#F0F2F5',
          border: '#D0D7DE',
          text: '#1F2328',
          muted: '#656D76',
        },
        accent: {
          primary: '#818CF8',
          'primary-hover': '#6366F1',
          secondary: '#22D3EE',
          'secondary-hover': '#06B6D4',
        },
        status: {
          success: '#34D399',
          comparison: '#FBBF24',
          swap: '#F472B6',
          error: '#F87171',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      transitionProperty: {
        'height': 'height',
        'spacing': 'margin, padding',
      }
    },
  },
  plugins: [
    function ({ addVariant }) {
      addVariant('light', 'html.light &');
    },
  ],
}
