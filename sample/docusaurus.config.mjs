export default {
  title: 'Runtime content sample',
  url: 'http://localhost',
  baseUrl: '/',
  trailingSlash: undefined,
  onBrokenLinks: 'throw',
  presets: [['classic', { docs: false, blog: false, theme: {} }]],
  plugins: [
    ['../dist/index.js', { manifestUrl: '/runtime/manifest.json', addresses: ['/content'] }],
  ],
};
