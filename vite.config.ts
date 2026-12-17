import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { loadContent } from './scripts/load';

const VID = 'virtual:content';
const LEIS = 'virtual:leis';

/**
 * Transforma a pasta content/ em módulos do app: o material num só, e o texto de cada norma num arquivo próprio,
 * baixado quando é usado. Erros de formato derrubam o build.
 */
function material(): Plugin {
  let memo: ReturnType<typeof loadContent> | null = null;
  const get = () => (memo ??= loadContent());
  const data = (x: unknown) => `export default JSON.parse(${JSON.stringify(JSON.stringify(x))});`;
  return {
    name: 'trilha-material',
    resolveId: (id) => (id === VID || id.startsWith(LEIS) ? '\0' + id : undefined),
    watchChange: () => void (memo = null),
    handleHotUpdate: ({ file }) => {
      if (file.includes('/content/')) memo = null;
    },
    load(id) {
      if (id === '\0' + VID) {
        const { content, errors, files } = get();
        if (errors.length) this.error(`Material com erros:\n- ${errors.join('\n- ')}`);
        for (const f of files) this.addWatchFile(f);
        return data(content);
      }
      if (id === '\0' + LEIS) return `export default {${get().leis.map((l) => `${JSON.stringify(l.id)}: () => import(${JSON.stringify(`${LEIS}/lei-${l.id}`)})`).join(',')}};`;
      if (id.startsWith('\0' + LEIS + '/lei-')) {
        const l = get().leis.find((x) => x.id === id.slice(LEIS.length + 6));
        if (l) return data(l.pages.map((p) => [p.k, p.arts.map((a) => [a.a, a.d])]));
      }
    },
  };
}

function walk(dir: string, base = dir): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p, base) : [relative(base, p).split('\\').join('/')];
  });
}

/** Gera dist/sw.js com a lista de arquivos, para o app abrir sem internet. */
function serviceWorker(): Plugin {
  return {
    name: 'trilha-sw',
    apply: 'build',
    generateBundle(_o, bundle) {
      const built = Object.keys(bundle).filter((f) => f !== 'index.html' && !f.endsWith('.map'));
      const files = ['./', ...built, ...walk('public')].map((f) => (f === './' ? f : './' + f));
      const version = createHash('sha1').update(files.join('|')).update(String(Date.now())).digest('hex').slice(0, 10);
      const src = readFileSync('src/sw-template.js', 'utf8').replace('__PRECACHE__', JSON.stringify(files)).replace('__VERSION__', version);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

export default defineConfig({
  plugins: [react(), material(), serviceWorker()],
  base: './',
  server: { port: 5173, proxy: { '/api': 'http://localhost:8080' } },
  build: { outDir: 'dist', chunkSizeWarningLimit: 4000 },
});
