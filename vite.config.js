import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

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
