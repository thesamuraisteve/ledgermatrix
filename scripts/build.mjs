import * as esbuild from 'esbuild';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const outDir = resolve(rootDir, 'assets');
mkdirSync(outDir, { recursive: true });

const isMinified = !process.argv.includes('--no-minify');

await esbuild.build({
  entryPoints: [resolve(rootDir, 'src/main.ts')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  outfile: resolve(outDir, 'app.js'),
  sourcemap: true,
  minify: isMinified,
  legalComments: 'none',
  define: {
    'process.env.NODE_ENV': JSON.stringify(isMinified ? 'production' : 'development')
  }
});

console.log(`[ledgermatrix] Built assets/app.js (${isMinified ? 'minified' : 'dev'})`);
