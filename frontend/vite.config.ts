import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const DJANGO_URL = process.env.DJANGO_URL ?? 'http://127.0.0.1:8000';
const PROXIED_PATHS = ['/api', '/auth', '/dashboard/qrcode', '/u', '/static', '/media', '/mypanel', '/petit@'];

// The app lives under /app/; send the dev server root there.
const redirectRootToApp: Plugin = {
  name: 'redirect-root-to-app',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url === '/' || req.url === '/app') {
        res.writeHead(302, { Location: '/app/' }).end();
        return;
      }
      next();
    });
  },
};

export default defineConfig(({ command }) => ({
  plugins: [react(), redirectRootToApp],
  base: command === 'build' ? '/static/app/' : '/',
  build: {
    outDir: 'dist/app',
    emptyOutDir: true,
    manifest: true,
    rollupOptions: { input: 'src/main.tsx' },
  },
  server: {
    open: '/app/',
    proxy: Object.fromEntries(PROXIED_PATHS.map((path) => [path, DJANGO_URL])),
  },
}));
