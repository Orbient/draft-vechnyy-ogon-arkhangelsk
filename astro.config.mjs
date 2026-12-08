import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Черновик: адрес задаётся SITE_URL и BASE_PATH при выкладке.
  site: process.env.SITE_URL || 'http://127.0.0.1:4571',
  base: (process.env.BASE_PATH || '/').replace(/\/?$/, '/'),
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'always' },
  image: { responsiveStyles: false },
  vite: {
    plugins: [tailwindcss()],
    build: { assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined) },
  },
});
