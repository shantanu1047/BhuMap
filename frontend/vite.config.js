import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      // Allow Vite dev server to import the shared GeoJSON file from ../data/
      allow: ['..'],
    },
  },
});
