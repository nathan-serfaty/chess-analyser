import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'chess-dark': '#312e2b',
        'chess-light': '#eeeed2',
        'chess-highlight': '#f7f769',
        'chess-move': '#baca44',
      },
    },
  },
  plugins: [],
}
export default config
