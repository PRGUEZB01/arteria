// Dibuja el altavoz de las salas a partir de su modelo en 3D (`src/features/sala3d/piezas.ts`), visto en 21 posturas.
// Uso: node scripts/altavoz/hacer.mjs   (necesita esbuild, playwright y, para guardar en webp, python3 con Pillow)
import { execFileSync, execSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const carpeta = mkdtempSync(join(tmpdir(), 'altavoz-'));
execSync(`npx --no-install esbuild scripts/altavoz/dibujo.ts --bundle --outfile=${carpeta}/dibujo.js --log-level=error`, { cwd: raiz, stdio: 'inherit' });
copyFileSync(`${raiz}assets/ambiente/nogal.webp`, `${carpeta}/nogal.webp`);
writeFileSync(`${carpeta}/index.html`, '<!doctype html><script src="dibujo.js"></script>');
const servidor = createServer((p, r) => {
  try {
    r.end(readFileSync(join(carpeta, p.url === '/' ? 'index.html' : p.url)));
  } catch {
    r.writeHead(404).end();
  }
}).listen(0);
const { chromium } = createRequire(import.meta.url)('playwright');
const navegador = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pagina = await navegador.newPage();
pagina.on('pageerror', (e) => console.error(e.message));
await pagina.goto(`http://localhost:${servidor.address().port}/`);
const { hoja, golpe, datos } = await pagina.evaluate(() => window.dibujar());
await navegador.close();
servidor.close();
for (const [nombre, png] of [['altavoz', hoja], ['altavoz-golpe', golpe]]) {
  writeFileSync(`${carpeta}/${nombre}.png`, Buffer.from(png.split(',')[1], 'base64'));
  execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],quality=84,alpha_quality=88,method=6)', `${carpeta}/${nombre}.png`, `${raiz}assets/ambiente/${nombre}.webp`]);
}
writeFileSync(`${raiz}src/features/musica/altavoz.json`, `${JSON.stringify(datos, null, 2)}\n`);
console.log('✓ Altavoz dibujado', datos, carpeta);
