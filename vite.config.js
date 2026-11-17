import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// The development server must not be exposed on Wi-Fi or to the internet.
// Vite 7.3.8 contains the November 2026 security patches.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    fs: {strict: true}
  },
  preview: {host: '127.0.0.1'},
  build: {sourcemap: false, target: 'es2022'}
});
