import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The built app is served by Django as static files under /static/app/.
// In development, `npm run dev` proxies API and auth routes to Django.
const DJANGO = 'http://127.0.0.1:8000';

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
    proxy: Object.fromEntries(
      ['/api', '/auth', '/dashboard/qrcode', '/u', '/static', '/media', '/mypanel', '/petit@'].map(
        (path) => [path, DJANGO],
      ),
    ),
  },
}));
