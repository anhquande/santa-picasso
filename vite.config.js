import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { transform } from 'esbuild';
import react from '@vitejs/plugin-react';

const CLASSIC = [
  'i18n/en',
  'i18n/de',
  'i18n/fr',
  'i18n/vi',
  'i18n',
  'qrcode',
  'config',
  'net',
  'santa',
  'custom',
  'board',
  'applause',
  'fireworks',
  'words',
  'wordlist',
];
const LOADER = 'app/loader';
const FILES_ID = 'virtual:classic-files';
const FILES_MODULE = 'classic-files.js'; // also names the shared chunk, so no leading "_"

// The game scripts are classic scripts that share one global scope (until specs/019-react-migration is done).
// They are not bundled: each one is minified on its own, so its top-level names stay global, and gets a
// content-hashed name. The page entries get the name -> file list from "virtual:classic-files", the loader
// gets the list of the app parts in its PARTS constant.
function classicScriptsPlugin() {
  const built = new Map(); // script name -> { file, code }
  const sourceOf = (name) => path.resolve('src', name + (name === 'qrcode' ? '.js' : '.ts'));
  const add = async (name, edit = (code) => code) => {
    const { code } = await transform(edit(fs.readFileSync(sourceOf(name), 'utf8')), {
      loader: name === 'qrcode' ? 'js' : 'ts',
      target: 'es2020',
      minify: true, // no "format": top-level names are kept
      charset: 'utf8',
      legalComments: name === 'qrcode' ? 'inline' : 'none',
      sourcefile: name,
    });
    const hash = createHash('sha256').update(code).digest('hex').slice(0, 8);
    built.set(name, { file: `${name}-${hash}.js`, code });
  };
  let serve = false;
  return {
    name: 'classic-scripts',
    configResolved(config) {
      serve = config.command === 'serve';
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const match = req.url?.match(/^\/js\/(.+)\.js(?:\?.*)?$/);
        if (!match || match[1].startsWith('vendor/')) return next();
        const name = match[1];
        const source = sourceOf(name);
        if (!fs.existsSync(source)) return next();
        try {
          const contents = fs.readFileSync(source, 'utf8');
          const result = source.endsWith('.ts')
            ? await transform(contents, { loader: 'ts', target: 'es2020', sourcemap: 'inline', sourcefile: source })
            : { code: contents };
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
          res.end(result.code);
        } catch (error) {
          next(error);
        }
      });
    },
    async buildStart() {
      if (serve) return;
      built.clear();
      for (const name of CLASSIC) await add(name);
      const loaderSource = fs.readFileSync(sourceOf(LOADER), 'utf8');
      const parts = [...loaderSource.matchAll(/load\(\[([^\]]*)\]\)/g)].flatMap((match) =>
        [...match[1].matchAll(/'([^']+)'/g)].map((part) => part[1]),
      );
      if (!parts.length) throw new Error(`${LOADER}: no parts found in load([...])`);
      for (const part of parts) await add(`app/${part}`);
      const manifest = Object.fromEntries(
        parts.map((part) => [part, path.posix.basename(built.get(`app/${part}`).file)]),
      );
      await add(LOADER, (code) => {
        const empty = /const PARTS(: [^=]+)? = \{\};/; // the type annotation is optional
        if (!empty.test(code)) throw new Error(`${LOADER}: "const PARTS = {};" not found`);
        return code.replace(empty, `const PARTS$1 = ${JSON.stringify(manifest)};`);
      });
    },
    resolveId(id) {
      return id === FILES_ID ? FILES_MODULE : null;
    },
    load(id) {
      if (id !== FILES_MODULE) return null;
      const names = [...CLASSIC, LOADER];
      const files = Object.fromEntries(names.map((name) => [name, serve ? `${name}.js` : built.get(name).file]));
      return `export default ${JSON.stringify(files)};`;
    },
    generateBundle() {
      for (const { file, code } of built.values())
        this.emitFile({ type: 'asset', fileName: `js/${file}`, source: code });
    },
  };
}

function buildInfoPlugin() {
  return {
    name: 'build-info',
    closeBundle() {
      let commit = (process.env.GITHUB_SHA || '').slice(0, 7);
      if (!commit) {
        try {
          commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
            .toString()
            .trim();
        } catch {
          commit = 'unknown';
        }
      }
      const date = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
      fs.writeFileSync(
        path.resolve('dist/build-info.json'),
        JSON.stringify(
          {
            commit,
            date,
            version: `${date.slice(0, 10).replace(/-/g, '.')}-${commit}`,
          },
          null,
          2,
        ) + '\n',
      );
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  base: './', // relative URLs: GitHub Pages serves the game under /santa-picasso/
  publicDir: false,
  plugins: [
    react(),
    classicScriptsPlugin(),
    buildInfoPlugin(),
    {
      name: 'copy-runtime-assets',
      closeBundle() {
        for (const dir of ['fonts', 'img', 'words', 'assets', 'js/vendor']) {
          if (fs.existsSync(dir)) fs.cpSync(dir, path.join('dist', dir), { recursive: true });
        }
        for (const file of ['phone.png', '.nojekyll']) {
          if (fs.existsSync(file)) fs.copyFileSync(file, path.join('dist', file));
        }
      },
    },
  ],
  server: { host: '0.0.0.0', port: 5000, strictPort: true },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    cssCodeSplit: true,
    write: true,
    rollupOptions: {
      input: { main: path.resolve('index.html'), feedback: path.resolve('feedback.html') },
      output: {
        hashCharacters: 'hex', // firebase.json caches <name>-<8 hex digits> files for a year
        entryFileNames: 'js/[name]-[hash:8].js',
        chunkFileNames: 'js/[name]-[hash:8].js',
        assetFileNames: (asset) =>
          asset.name?.endsWith('.css') ? 'css/[name]-[hash:8][extname]' : 'assets/[name]-[hash:8][extname]',
      },
    },
  },
});
