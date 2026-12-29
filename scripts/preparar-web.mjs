// Convierte `dist` en una web que se puede instalar en el móvil y abrir sin conexión.
// Uso: npm run web:compilar. Variables: ARTERIA_BASE (carpeta, como /arteria) y ARTERIA_URL (dirección completa).
import { createHash } from 'node:crypto';
import { cpSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const base = process.env.ARTERIA_BASE ?? '';
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const url = process.env.ARTERIA_URL ?? (vercel && `https://${vercel}`);
const cuantas = ['catalogo_60_obras', 'catalogo_movimientos']
  .flatMap((n) => JSON.parse(readFileSync(new URL(`../content/${n}.json`, import.meta.url), 'utf8')))
  .filter((o) => o.estado === 'contrastada').length;
const RESUMEN = `Una sala de museo en el móvil: ${cuantas} obras de arte clásico, sus artistas y sus historias.`;

const manifiesto = {
  name: 'ARTÉRIA',
  short_name: 'ARTÉRIA',
  description: RESUMEN,
  lang: 'es',
  id: `${base}/`,
  start_url: `${base}/`,
  scope: `${base}/`,
  display: 'standalone',
  background_color: '#0b1526',
  theme_color: '#1a0e07',
  icons: [
    { src: `${base}/icono-192.png`, sizes: '192x192', type: 'image/png' },
    { src: `${base}/icono-512.png`, sizes: '512x512', type: 'image/png' },
    { src: `${base}/icono-recortable.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
writeFileSync(`${dist}manifest.json`, JSON.stringify(manifiesto, null, 2));

const cabecera = `
    <meta name="description" content="${RESUMEN}" />
    <meta name="theme-color" content="#1a0e07" />
    <link rel="manifest" href="${base}/manifest.json" />
    <link rel="apple-touch-icon" href="${base}/icono-ios.png" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta property="og:title" content="ARTÉRIA" />
    <meta property="og:description" content="${RESUMEN}" />${
      url ? `\n    <meta property="og:url" content="${url}/" />\n    <meta property="og:image" content="${url}/portada.jpg" />` : ''
    }
    <script>
      addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        window.ofertaInstalar = e;
      });
      if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('${base}/sin-conexion.js'));
    </script>
  </head>`;
const pagina = readFileSync(`${dist}index.html`, 'utf8').replace(/\s*<\/head>/, () => cabecera);
writeFileSync(`${dist}index.html`, pagina);
// GitHub Pages enseña esta página cuando se abre directamente la dirección de una obra.
cpSync(`${dist}index.html`, `${dist}404.html`);

const archivos = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => `${f.parentPath.slice(dist.length).replaceAll('\\', '/')}/${f.name}`.replace(/^\/*/, '/'));
// La librería 3D pesa y casi nadie la necesita al instalar: se guarda la primera vez que se ve una escultura que la usa.
const EN_3D = /\/escena-.*\.js$|\/modelos\//;
// Lo imprescindible se guarda al instalar. Las fotos, según se van viendo. La música siempre se pide a la red.
const armazon = archivos
  .filter((f) => /\.(js|ttf)$/.test(f) && f !== '/sin-conexion.js' && !EN_3D.test(f))
  .concat(archivos.filter((f) => f.includes('/ambiente/')));
const fotos = archivos.filter((f) => (/\/assets\/.*\.(jpg|png)$/.test(f) || EN_3D.test(f)) && !armazon.includes(f));
const version = createHash('sha256').update(pagina).update(archivos.join()).digest('hex').slice(0, 12);

writeFileSync(
  `${dist}sin-conexion.js`,
  `// Generado por scripts/preparar-web.mjs
const VERSION = 'arteria-${version}';
const FOTOS = 'arteria-fotos';
const BASE = '${base}';
const ARMAZON = ${JSON.stringify(armazon)};
const VIGENTES = new Set(${JSON.stringify(fotos)}.map((f) => BASE + f));
/** Un mismo archivo puede pedirse como «[id].js» o «%5Bid%5D.js»: se guarda siempre con el nombre sin codificar. */
const nombre = (u) => decodeURIComponent(new URL(u, location).pathname);
const guardar = async (c, u) => {
  const r = await fetch(u, { cache: 'no-cache' });
  if (!r.ok) throw new Error(u);
  await c.put(nombre(u), r);
};

addEventListener('install', (e) => {
  // Una versión nueva entra en uso cuando se cierra la app: así nunca se mezclan archivos de dos versiones.
  e.waitUntil(
    caches.open(VERSION).then((c) => Promise.all([BASE + '/', ...ARMAZON.map((f) => encodeURI(BASE + f))].map((u) => guardar(c, u)))),
  );
});
addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k !== VERSION && k !== FOTOS) await caches.delete(k);
      const c = await caches.open(FOTOS);
      for (const p of await c.keys()) if (!VIGENTES.has(nombre(p.url))) await c.delete(p);
      await clients.claim();
    })(),
  );
});
/** Las páginas, de la red si contesta pronto; si no, la que está guardada. */
const conPlazo = (p, ms) => Promise.race([fetch(p), new Promise((_, no) => setTimeout(() => no(new Error('lenta')), ms))]);

addEventListener('fetch', (e) => {
  const { request: p } = e;
  const u = new URL(p.url);
  if (p.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.mp3')) return;
  if (p.mode === 'navigate') {
    e.respondWith(
      conPlazo(p, 4000)
        .then((r) => (r.ok || r.status === 404 ? r : Promise.reject(new Error(r.status))))
        .catch(() => caches.match(BASE + '/')),
    );
    return;
  }
  e.respondWith(
    (async () => {
      const hecha = await caches.match(nombre(p.url));
      if (hecha) return hecha;
      const r = await fetch(p);
      if (r.ok && VIGENTES.has(nombre(p.url))) (await caches.open(FOTOS)).put(nombre(p.url), r.clone()).catch(() => {});
      return r;
    })(),
  );
});
`,
);
console.log(
  `✓ Web instalable en dist${base ? ` para ${base}` : ''}: ${armazon.length} archivos sin conexión y ${fotos.length} fotos que se guardan al verlas.`,
);
