import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  server: { allowedHosts: true, host: '0.0.0.0' },
  build: {
    rollupOptions: {
      input: {
        index: resolve(root, 'index.html'),
        shop: resolve(root, 'shop.html'),
        product: resolve(root, 'product.html'),
        about: resolve(root, 'about.html'),
        contact: resolve(root, 'contact.html'),
      },
    },
  },
});
