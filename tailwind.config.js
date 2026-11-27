export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors: { olive: { DEFAULT: '#263D32', 700: '#34503f', 100: '#e3e9e4' }, ivory: '#F5F1E8', gold: { DEFAULT: '#C6A15B', 100: '#f3ead7' }, clay: '#A4442F' },
    fontFamily: { sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'] },
    boxShadow: { soft: '0 2px 14px rgba(38,61,50,.08)' }
  } },
  plugins: []
};
