import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { getRequestListener } from '@hono/node-server';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

type ServerModule = typeof import('./src/server/index');

// En développement, /api/* est servi par la même application Hono que sur Vercel,
// avec les variables de .dev.vars. `npm run dev` reste la seule commande.
function devApi(): Plugin {
  return {
    name: 'iwadu-dev-api',
    apply: 'serve',
    configureServer(server) {
      const vars = existsSync('.dev.vars') ? parseEnv(readFileSync('.dev.vars', 'utf8')) : {};
      let listener: ReturnType<typeof getRequestListener> | undefined;
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        try {
          if (!listener) {
            const mod = (await server.ssrLoadModule('/src/server/index.ts')) as ServerModule;
            listener = getRequestListener(mod.createRequestHandler({ ...process.env, ...vars }));
          }
          await listener(req, res);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
});
