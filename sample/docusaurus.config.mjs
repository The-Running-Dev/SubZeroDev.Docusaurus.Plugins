export default {
  title: 'Runtime content sample',
  url: 'http://localhost',
  baseUrl: '/',
  trailingSlash: undefined,
  onBrokenLinks: 'throw',
  presets: [['classic', { docs: false, blog: false, theme: {} }]],
  plugins: [
    [
      '../dist/index.js',
      {
        manifestUrl: process.env.RUNTIME_MANIFEST_URL ?? '/runtime/manifest.json',
        addresses: ['/content'],
      },
    ],
  ],
};
