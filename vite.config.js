import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { transform } from 'esbuild';
import react from '@vitejs/plugin-react';

function classicScriptsPlugin() {
  return {
    name: 'classic-scripts',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const match = req.url?.match(/^\/js\/(.+)\.js(?:\?.*)?$/);
        if (!match || match[1].startsWith('vendor/')) return next();
        const name = match[1];
        const ext = name === 'qrcode' ? '.js' : '.ts';
        const source = path.resolve('src', name + ext);
        if (!fs.existsSync(source)) return next();
        try {
          const contents = fs.readFileSync(source, 'utf8');
          const result =
            ext === '.ts'
              ? await transform(contents, { loader: 'ts', target: 'es2020', sourcemap: 'inline', sourcefile: source })
              : { code: contents };
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
          res.end(result.code);
        } catch (error) {
          next(error);
        }
      });
    },
    async closeBundle() {
      const out = path.resolve('dist/js');
      fs.mkdirSync(path.join(out, 'app'), { recursive: true });
      const files = [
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
        'app/loader',
        'app/core',
        'app/voice',
        'app/room',
        'app/net-ui',
        'app/referee',
        'app/host',
        'app/drawer',
        'app/guide',
        'app/telephone',
        'app/activity',
        'app/join',
        'app/settings',
        'app/admin',
        'app/archive',
        'app/activity-board',
        'app/album',
        'app/main',
        'feedback',
      ];
      const loaderSource = fs.readFileSync(path.resolve('src/app/loader.ts'), 'utf8');
      const dynamicParts = [...loaderSource.matchAll(/load\(\[([^\]]*)\]\)/g)].flatMap((match) =>
        [...match[1].matchAll(/'([^']+)'/g)].map((part) => `app/${part[1]}`),
      );
      for (const name of dynamicParts) if (!files.includes(name)) files.push(name);
      for (const name of files) {
        const ext = name === 'qrcode' ? '.js' : '.ts';
        const source = path.resolve('src', name + ext);
        if (!fs.existsSync(source)) continue;
        const target = path.join(out, `${name}.js`);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        const code = fs.readFileSync(source, 'utf8');
        const result = ext === '.ts' ? await transform(code, { loader: 'ts', target: 'es2020' }) : { code };
        fs.writeFileSync(target, result.code);
      }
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
        entryFileNames: 'js/[name]-[hash].js',
        chunkFileNames: 'js/[name]-[hash].js',
        assetFileNames: (asset) =>
          asset.name?.endsWith('.css') ? 'css/[name]-[hash][extname]' : 'assets/[name]-[hash][extname]',
      },
    },
  },
});
