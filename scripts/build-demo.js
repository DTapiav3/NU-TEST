// Empaqueta el gimnasio en un solo HTML que corre sin servidor (una persona + bots).
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(root + p);
const { outputFiles } = await build({ entryPoints: [`${root}client/main.js`], bundle: true, write: false, format: 'iife', charset: 'utf8', banner: { js: 'globalThis.EQUIS_LOCAL=true;' } });
const css = read('client/style.css').toString().replace(/url\(\/(client\/fonts\/[^)]+)\)/g, (_, p) => `url(data:font/woff2;base64,${read(p).toString('base64')})`);
const html = read('client/index.html').toString()
  .replace('<link rel="stylesheet" href="/client/style.css">', () => `<style>${css}</style>`)
  .replace('<script type="module" src="/client/main.js"></script>', () => `<script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`);
mkdirSync(`${root}dist`, { recursive: true });
writeFileSync(`${root}dist/index.html`, html);
console.log(`dist/index.html: ${Math.round(html.length / 1024)} KB`);
