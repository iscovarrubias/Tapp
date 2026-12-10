/**
 * Compila la versión web del juego con esbuild + react-native-web.
 *
 *   npm run web          compila y abre un servidor de prueba en http://localhost:8080
 *   npm run web:build    compila para publicar (queda en server/public)
 *
 * Por defecto la web se conecta al servidor desde el que se abre la página.
 * Para usar otro servidor: TAPP_SERVER_URL=https://mi-servidor.com npm run web:build
 * En modo prueba (npm run web) se usa http://localhost:3000.
 */
import * as esbuild from 'esbuild';
import {
  cpSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename } from 'node:path';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outdir = resolve(root, 'server/public');
const serve = process.argv.includes('--serve');
const serverUrl =
  process.env.TAPP_SERVER_URL ?? (serve ? 'http://localhost:3000' : '');

rmSync(outdir, { recursive: true, force: true });
mkdirSync(outdir, { recursive: true });
for (const file of [
  'privacidad.html',
  'borrar-cuenta.html',
  'manifest.webmanifest',
  'icon.png',
]) {
  cpSync(resolve(root, 'web', file), resolve(outdir, file));
}
// Fuentes web: woff2 recortadas (latín, griego y símbolos), mucho más livianas
// que los .ttf de assets/fonts que usa el teléfono.
cpSync(resolve(root, 'web/fonts'), resolve(outdir, 'fonts'), {
  recursive: true,
});

/** Escribe index.html apuntando al app.js con su huella (para caché larga). */
function writeIndex(script) {
  const html = readFileSync(resolve(root, 'web/index.html'), 'utf8');
  writeFileSync(
    resolve(outdir, 'index.html'),
    html.replace('__APP_JS__', script),
  );
}

const options = {
  entryPoints: [resolve(root, 'web/index.tsx')],
  bundle: true,
  outdir,
  // En producción el nombre lleva una huella: el navegador lo guarda por un año
  entryNames: serve ? 'app' : 'app-[hash]',
  metafile: !serve,
  minify: !serve,
  sourcemap: serve,
  target: ['es2020'],
  jsx: 'automatic',
  loader: { '.js': 'jsx', '.png': 'file', '.mp4': 'empty' },
  assetNames: 'assets/[name]-[hash]',
  // Primero los archivos .web (p. ej. src/online/config.web.ts)
  resolveExtensions: [
    '.web.tsx',
    '.web.ts',
    '.web.js',
    '.tsx',
    '.ts',
    '.jsx',
    '.js',
  ],
  mainFields: ['browser', 'module', 'main'],
  alias: {
    'react-native': 'react-native-web',
    'react-native-video': resolve(root, 'web/video-stub.tsx'),
  },
  define: {
    __DEV__: String(serve),
    __TAPP_SERVER_URL__: JSON.stringify(serverUrl),
    'process.env.NODE_ENV': JSON.stringify(
      serve ? 'development' : 'production',
    ),
    global: 'globalThis',
  },
  logLevel: 'info',
};

if (serve) {
  writeIndex('app.js');
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: outdir, port: 8080 });
  console.log(`\nVersión web en http://localhost:${port}`);
  console.log(
    `Servidor del juego: ${serverUrl} (inícialo con "npm run dev" en server/)\n`,
  );
} else {
  const result = await esbuild.build(options);
  const js = Object.keys(result.metafile.outputs).find(file =>
    /app-[A-Z0-9]+\.js$/.test(file),
  );
  writeIndex(basename(js));
  console.log(`\nVersión web lista en ${outdir}`);
}
