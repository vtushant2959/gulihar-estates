import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({mode}) => {
  if (mode === 'development') {
    dotenv.config({path: path.resolve(__dirname, '.env.local')});
    dotenv.config({path: path.resolve(__dirname, '.env')});
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'local-vercel-api-bridge',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            const urlPath = (req.url || '').split('?')[0];
            if (urlPath === '/admin/sw.js') {
              res.setHeader('Service-Worker-Allowed', '/admin/');
              res.setHeader('Cache-Control', 'no-cache');
            }
            if (urlPath === '/admin/manifest.webmanifest') {
              res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            }
            if (!urlPath.startsWith('/api/')) {
              next();
              return;
            }

            const rel = urlPath.replace(/^\/+/, '').replace(/\.\.+/g, '');
            const candidateTs = path.resolve(__dirname, `${rel}.ts`);
            const candidateIndexTs = path.resolve(__dirname, rel, 'index.ts');
            const targetFile = fs.existsSync(candidateTs)
              ? candidateTs
              : fs.existsSync(candidateIndexTs)
                ? candidateIndexTs
                : null;

            if (!targetFile) {
              res.statusCode = 404;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({error: `API route not found: ${urlPath}`}));
              return;
            }

            try {
              const mod = await server.ssrLoadModule(targetFile);
              if (typeof mod?.default !== 'function') {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.end(JSON.stringify({error: 'API handler default export missing.'}));
                return;
              }
              await mod.default(req, res);
            } catch (err) {
              console.error(`Dev API bridge error (${urlPath}):`, err);
              if (!res.headersSent) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.end(JSON.stringify({error: 'Internal server error in dev API bridge.'}));
              }
            }
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('firebase') || id.includes('@firebase')) return 'vendor-firebase';
            if (id.includes('three')) return 'vendor-three';
            if (id.includes('gsap') || id.includes('lenis') || id.includes('motion')) {
              return 'vendor-motion';
            }
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify: file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
