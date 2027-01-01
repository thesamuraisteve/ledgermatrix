import * as esbuild from 'esbuild';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, normalize } from 'node:path';
import { mkdirSync } from 'node:fs';

const rootDir = resolve(import.meta.dirname, '..');
const outDir = resolve(rootDir, 'assets');
mkdirSync(outDir, { recursive: true });

const port = Number(process.env.PORT || 4173);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const ctx = await esbuild.context({
  entryPoints: [resolve(rootDir, 'src/main.ts')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  outfile: resolve(outDir, 'app.js'),
  sourcemap: true,
  minify: false
});

await ctx.watch();
console.log('[ledgermatrix] Watching src/ for changes...');

const server = createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${port}`);
    let pathname = decodeURIComponent(reqUrl.pathname);
    if (pathname === '/') pathname = '/index.html';

    const safePath = normalize(resolve(rootDir, '.' + pathname));
    if (!safePath.startsWith(rootDir)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const content = await readFile(safePath);
    const ext = extname(safePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': mimeTypes[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(content);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`[ledgermatrix] Dev server running at http://127.0.0.1:${port}`);
});

process.on('SIGINT', async () => {
  await ctx.dispose();
  server.close(() => process.exit(0));
});
