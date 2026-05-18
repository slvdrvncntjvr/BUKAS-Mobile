/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        cream: '#FDF6E3',
        'cream-dark': '#F5ECD7',
        amber: '#D4A056',
        'amber-light': '#F0D9A0',
        forest: '#2D5A3F',
        'forest-light': '#3D7A55',
        indigo: '#3B4F7A',
        'indigo-light': '#5A6FA0',
        coral: '#E07A5F',
        'text-primary': '#2C2C2C',
        'text-secondary': '#5A5A5A',
        'text-muted': '#8A8A8A',
      },
      fontFamily: {
        sans: ['PlusJakartaSans_400Regular'],
        medium: ['PlusJakartaSans_500Medium'],
        semibold: ['PlusJakartaSans_600SemiBold'],
        bold: ['PlusJakartaSans_700Bold'],
        extrabold: ['PlusJakartaSans_800ExtraBold'],
      },
    },
  },
  plugins: [],
};
