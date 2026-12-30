import { Platform } from 'react-native';

import { crearAlmacen } from '@/data/almacen';
import { avisar } from '@/ui/aviso';

/**
 * Guarda en el aparato lo que hace falta para ver la web sin internet. Comparte los almacenes del service worker que
 * escribe `scripts/preparar-web.mjs`: aquí se llenan de una vez, y allí se sirven. En la app de Android no hace falta,
 * porque ya lo lleva todo dentro.
 */
export const PARTES = ['salas', 'detalle', 'musica'] as const;
export type Parte = (typeof PARTES)[number];
type Archivo = [ruta: string, bytes: number];
type Lista = Record<Parte, Archivo[]>;

const ALMACEN: Record<Parte, string> = { salas: 'arteria-fotos', detalle: 'arteria-fotos', musica: 'arteria-musica' };
/** Partes que esta persona ha pedido tener. Si una versión nueva trae obras nuevas, se completan solas. */
const CLAVE = 'arteria.sin-internet';
/** Hasta aquí se completa sin preguntar, y nunca con datos del móvil. */
const TOPE_SOLO = 25e6;
const A_LA_VEZ = 4;

interface Estado {
  /** Lo que falta de cada parte y lo que pesa entera, en bytes. Sin esto todavía no se ha mirado. */
  partes?: Record<Parte, { falta: number; total: number }>;
  marcha?: { hecho: number; total: number };
  fallo?: 'red' | 'sitio';
}
const almacen = crearAlmacen<Estado>({});
export const useSinInternet = () => almacen.useDato((e) => e);

export const sePuedeGuardar = Platform.OS === 'web' && 'caches' in globalThis && 'serviceWorker' in navigator && window.top === window.self;

/** El mismo nombre que usa el service worker: sin codificar y sin dominio. */
const nombre = (u: string) => decodeURIComponent(new URL(u, location.href).pathname);
let lista: Lista | undefined;
let tiene = new Set<string>();
let corte: AbortController | undefined;

const elegidas = (): Parte[] => {
  try {
    return PARTES.filter((p) => (localStorage.getItem(CLAVE) ?? '').split(' ').includes(p));
  } catch {
    return [];
  }
};
const recordar = (partes: Parte[]) => {
  try {
    localStorage.setItem(CLAVE, partes.join(' '));
  } catch {
    // Sin este recuerdo todo sigue guardado; solo no se completará solo.
  }
};

const suma = (l: Archivo[]) => l.reduce((n, [, bytes]) => n + bytes, 0);
const faltan = (p: Parte) => (lista ? lista[p].filter(([ruta]) => !tiene.has(ruta)) : []);
const poner = (mas: Partial<Estado> = {}) => {
  const l = lista;
  const partes = l && (Object.fromEntries(PARTES.map((p) => [p, { falta: suma(faltan(p)), total: suma(l[p]) }])) as Estado['partes']);
  almacen.poner({ ...almacen.leer(), partes, ...mas });
};

/** Cuenta lo que ya hay guardado en el aparato. */
export async function mirar() {
  if (!sePuedeGuardar) return;
  try {
    const r = lista ? undefined : await fetch(`${process.env.EXPO_BASE_URL ?? ''}/para-guardar.json`);
    if (r) lista = r.ok ? await r.json() : undefined;
    const claves = await Promise.all([...new Set(Object.values(ALMACEN))].map(async (a) => (await caches.open(a)).keys()));
    tiene = new Set(claves.flat().map((p) => nombre(p.url)));
    poner();
  } catch {
    poner({ fallo: 'red' });
  }
}

/** Si la pieza está guardada, su dirección para pedírsela al service worker. Si no, la de siempre. */
export const musicaGuardada = (uri: string) => (sePuedeGuardar && tiene.has(nombre(uri)) ? `${uri}?guardada` : uri);

/** Si se puede oír ahora mismo: hay conexión o ya está guardada. */
export const sePuedeOir = (uri: string) => Platform.OS !== 'web' || navigator.onLine || tiene.has(nombre(uri));

/** Con la pantalla apagada, el móvil deja la descarga a medias. */
const pantallaEncendida = async () => {
  try {
    return await navigator.wakeLock?.request('screen');
  } catch {
    return undefined;
  }
};

const traer = async (ruta: string, senal: AbortSignal) => {
  for (let intento = 0; ; intento++) {
    try {
      const r = await fetch(encodeURI(ruta), { headers: { 'x-guardar': '1' }, signal: senal });
      if (!r.ok) throw new Error(String(r.status));
      return r;
    } catch (e) {
      if (senal.aborted || intento === 2) throw e;
      await new Promise((seguir) => setTimeout(seguir, 800 * (intento + 1)));
    }
  }
};

export async function guardar(partes: Parte[], enSilencio = false) {
  if (corte || !lista) return;
  const mio = new AbortController();
  corte = mio;
  recordar([...new Set([...elegidas(), ...partes])]);
  const cola = partes.flatMap((p) => faltan(p).map((archivo) => ({ archivo, donde: ALMACEN[p] })));
  const total = suma(cola.map((c) => c.archivo));
  let hecho = 0;
  poner({ marcha: { hecho, total }, fallo: undefined });
  const pantalla = enSilencio ? undefined : await pantallaEncendida();
  let fallo: Estado['fallo'];
  try {
    await navigator.storage?.persist?.();
    const { quota = Infinity, usage = 0 } = (await navigator.storage?.estimate?.()) ?? {};
    if (quota - usage < total * 1.05) throw new DOMException('', 'QuotaExceededError');
    const obrero = async () => {
      for (let c = cola.shift(); c && !mio.signal.aborted; c = cola.shift()) {
        const [ruta, bytes] = c.archivo;
        const r = await traer(ruta, mio.signal);
        await (await caches.open(c.donde)).put(ruta, r);
        tiene.add(ruta);
        hecho += bytes;
        poner({ marcha: { hecho, total } });
      }
    };
    await Promise.all(Array.from({ length: A_LA_VEZ }, obrero));
  } catch (e) {
    if (!mio.signal.aborted) fallo = (e as Error).name === 'QuotaExceededError' ? 'sitio' : 'red';
    mio.abort();
  }
  corte = undefined;
  pantalla?.release().catch(() => {});
  poner({ marcha: undefined, fallo: enSilencio ? undefined : fallo });
  // Con su ventana abierta ya se ve que ha acabado.
  if (!enSilencio && !mio.signal.aborted && !location.pathname.endsWith('/sin-internet')) avisar('Ya puedes verlo sin internet');
}

/** Lo que ya ha llegado se queda, y la próxima vez se sigue desde ahí. */
export const parar = () => corte?.abort();

export async function quitar(parte: Parte) {
  recordar(elegidas().filter((p) => p !== parte));
  const c = await caches.open(ALMACEN[parte]);
  await Promise.all((lista?.[parte] ?? []).map(([ruta]) => c.delete(ruta)));
  await mirar();
}

/** Al abrir la app: si alguien ha pedido tenerla guardada, mira si le falta algo y lo trae si es poco. */
export async function alAbrir() {
  const partes = sePuedeGuardar ? elegidas() : [];
  if (!partes.length) return;
  await mirar();
  const red = (navigator as { connection?: { saveData?: boolean; type?: string } }).connection;
  if (!navigator.onLine || red?.saveData || red?.type === 'cellular') return;
  const falta = partes.reduce((n, p) => n + suma(faltan(p)), 0);
  if (falta > 0 && falta <= TOPE_SOLO) setTimeout(() => guardar(partes, true), 10_000);
}
