import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

const MIME_TYPES: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary',
};

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      // Sirve js/, css/ y assets/ directamente en bruto durante la vista previa
      // de AI Studio para que el navegador resuelva el import map de Three.js (CDN)
      // exactamente igual que en GitHub Pages.
      {
        name: 'serve-static-site-raw',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const rawUrl = (req.url || '/').split('?')[0];
            if (
              rawUrl === '/' ||
              rawUrl === '/index.html' ||
              rawUrl.startsWith('/js/') ||
              rawUrl.startsWith('/css/') ||
              rawUrl.startsWith('/assets/')
            ) {
              const rel = rawUrl === '/' ? 'index.html' : rawUrl.replace(/^\/+/, '');
              const root = path.resolve(__dirname);
              const fullPath = path.resolve(root, rel);
              if (
                fullPath.startsWith(root) &&
                fs.existsSync(fullPath) &&
                fs.statSync(fullPath).isFile()
              ) {
                const ext = path.extname(fullPath).toLowerCase();
                res.setHeader(
                  'Content-Type',
                  MIME_TYPES[ext] || (ext === '.html' ? 'text/html; charset=utf-8' : 'application/octet-stream')
                );
                res.setHeader('Cache-Control', 'no-cache');
                fs.createReadStream(fullPath).pipe(res);
                return;
              }
            }
            next();
          });
        },
      },
      {
        name: 'copy-static-site-files',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          fs.mkdirSync(distDir, { recursive: true });
          for (const dir of ['css', 'js', 'assets']) {
            const srcDir = path.resolve(__dirname, dir);
            const destDir = path.resolve(distDir, dir);
            if (fs.existsSync(srcDir)) {
              fs.cpSync(srcDir, destDir, { recursive: true, force: true });
            }
          }
          const srcIndex = path.resolve(__dirname, 'index.html');
          if (fs.existsSync(srcIndex)) {
            fs.copyFileSync(srcIndex, path.resolve(distDir, 'index.html'));
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        external: [/^three($|\/)/, /^\.\/js\/main\.js$/, /^\.\/css\/estilos\.css$/],
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
