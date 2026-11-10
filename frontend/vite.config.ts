import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const DJANGO_URL = process.env.DJANGO_URL ?? 'http://127.0.0.1:8000';
// Routes still served by Django; everything else is handled by the React router.
const PROXIED_PATHS = ['/api', '/auth/logout', '/auth/verifier', '/dashboard/qrcode', '/u/', '/static', '/media', '/petit@'];

export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/static/app/' : '/',
  build: {
    outDir: 'dist/app',
    emptyOutDir: true,
    manifest: true,
    rollupOptions: { input: 'src/main.tsx' },
  },
  server: {
    open: '/',
    proxy: Object.fromEntries(PROXIED_PATHS.map((path) => [path, DJANGO_URL])),
  },
}));
