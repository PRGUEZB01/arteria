// Convierte `dist` en una web que se puede instalar en el móvil y abrir sin conexión.
// Uso: npm run web:compilar. Variables: ARTERIA_BASE (carpeta, como /arteria) y ARTERIA_URL (dirección completa).
import { createHash } from 'node:crypto';
import { cpSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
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
// Lo imprescindible se guarda al instalar. Las fotos, según se van viendo. La música, solo si alguien pide guardarla.
const armazon = archivos
  .filter((f) => /\.(js|ttf)$/.test(f) && f !== '/sin-conexion.js' && !EN_3D.test(f))
  .concat(archivos.filter((f) => f.includes('/ambiente/')));
const fotos = archivos.filter((f) => (/\/assets\/.*\.(jpg|png)$|\/bar\/.*\.(webp|mp3)$/.test(f) || EN_3D.test(f)) && !armazon.includes(f));
const canciones = archivos.filter((f) => f.endsWith('.mp3') && !f.includes('/bar/'));
// Lo que se puede guardar entero desde «Verlo sin internet» (`src/features/sin-internet`), con su peso.
const conPeso = (lista) => lista.map((f) => [base + f, statSync(dist + f).size]);
const LISTA = '/para-guardar.json';
writeFileSync(
  dist + LISTA,
  JSON.stringify({
    salas: conPeso(fotos.filter((f) => !/\/(obras|medianas|retratos)\//.test(f))),
    detalle: conPeso(fotos.filter((f) => /\/(obras|retratos)\//.test(f))),
    musica: conPeso(canciones),
  }),
);
armazon.push(LISTA);
const version = createHash('sha256').update(pagina).update(archivos.join()).digest('hex').slice(0, 12);

writeFileSync(
  `${dist}sin-conexion.js`,
  `// Generado por scripts/preparar-web.mjs
const VERSION = 'arteria-${version}';
const FOTOS = 'arteria-fotos';
const MUSICA = 'arteria-musica';
const BASE = '${base}';
const ARMAZON = ${JSON.stringify(armazon)};
const VIGENTES = new Set(${JSON.stringify(fotos)}.map((f) => BASE + f));
const CANCIONES = new Set(${JSON.stringify(canciones)}.map((f) => BASE + f));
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
      for (const k of await caches.keys()) if (![VERSION, FOTOS, MUSICA].includes(k)) await caches.delete(k);
      for (const [k, sirven] of [[FOTOS, VIGENTES], [MUSICA, CANCIONES]]) {
        const c = await caches.open(k);
        for (const p of await c.keys()) if (!sirven.has(nombre(p.url))) await c.delete(p);
      }
      await clients.claim();
    })(),
  );
});
/** Las páginas, de la red si contesta pronto; si no, la que está guardada. */
const conPlazo = (p, ms) => Promise.race([fetch(p), new Promise((_, no) => setTimeout(() => no(new Error('lenta')), ms))]);

/** Cada foto está en cuatro tamaños. Sin internet, si falta el que se pide, vale otro que sí esté guardado. */
const TAMANOS = ['medianas', 'salas', 'obras', 'miniaturas'];
const POR_OBRA = {};
/** De quién es la foto y en qué tamaño. La grande de un retrato está en su propia carpeta. */
const deQuien = (n) => {
  const m = /\\/(medianas|salas|obras|miniaturas|retratos)\\/([^/.]+)\\./.exec(n);
  return m && (m[1] === 'retratos' ? ['obras', 'retrato-' + m[2]] : [m[1], m[2]]);
};
for (const f of VIGENTES) {
  const d = deQuien(f);
  if (d) (POR_OBRA[d[1]] ??= {})[d[0]] = f;
}
const otroTamano = async (n) => {
  const d = deQuien(n);
  for (const t of d ? TAMANOS : []) {
    const f = POR_OBRA[d[1]]?.[t];
    const r = f && (await caches.match(f));
    if (r) return r;
  }
};
/** La música guardada. El navegador la pide a trozos para poder saltar dentro de la pieza. */
const cancion = async (p) => {
  const hecha = await caches.match(nombre(p.url));
  if (!hecha) return fetch(new URL(p.url).pathname, { headers: p.headers });
  const trozo = /^bytes=(\\d+)-(\\d*)$/.exec(p.headers.get('range') ?? '');
  if (!trozo) return hecha;
  const b = await hecha.blob();
  const desde = Number(trozo[1]);
  const hasta = Math.min(trozo[2] ? Number(trozo[2]) : b.size, b.size - 1);
  if (desde > hasta) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + b.size } });
  return new Response(b.slice(desde, hasta + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Accept-Ranges': 'bytes',
      'Content-Length': String(hasta - desde + 1),
      'Content-Range': 'bytes ' + desde + '-' + hasta + '/' + b.size,
    },
  });
};

addEventListener('fetch', (e) => {
  const { request: p } = e;
  const u = new URL(p.url);
  if (p.method !== 'GET' || u.origin !== location.origin || p.headers.has('x-guardar')) return;
  // El sonido del bar se pide entero y se guarda como los dibujos.
  if (u.pathname.endsWith('.mp3') && !u.pathname.includes('/bar/')) {
    // La app añade «?guardada» solo a la que ya está en el aparato. Las demás van a la red sin pasar por aquí.
    if (u.search === '?guardada') e.respondWith(cancion(p));
    return;
  }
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
      let r;
      try {
        r = await fetch(p);
      } catch (fallo) {
        const otra = await otroTamano(nombre(p.url));
        if (otra) return otra;
        throw fallo;
      }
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
