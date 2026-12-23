// Lo que cada persona guarda en su dispositivo: favoritas, salas propias y visitas.
// Son funciones puras, sin pantallas ni almacenamiento, para poder probarlas con `npm test`.

export interface SalaPropia {
  id: string;
  nombre: string;
  obras: string[];
}

export interface Visita {
  obra: string;
  /** Momento de la última visita, en milisegundos. */
  cuando: number;
}

export interface Personal {
  version: 1;
  /** La última marcada va primero. */
  favoritas: string[];
  salas: SalaPropia[];
  /** Una por obra. La más reciente va primero. */
  visitas: Visita[];
}

export const VACIO: Personal = { version: 1, favoritas: [], salas: [], visitas: [] };
export const LARGO_NOMBRE = 40;

const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const textos = (v: unknown) => [...new Set(lista(v).filter((t): t is string => typeof t === 'string'))];

/** Lee lo guardado. Lo que no se entienda se descarta sin perder el resto. */
export function leer(texto: string | null): Personal {
  let datos: Partial<Record<keyof Personal, unknown>>;
  try {
    datos = JSON.parse(texto ?? '') ?? {};
  } catch {
    return VACIO;
  }
  return {
    version: 1,
    favoritas: textos(datos.favoritas),
    salas: lista(datos.salas).flatMap((s) => {
      const { id, nombre, obras } = (s ?? {}) as Partial<SalaPropia>;
      return typeof id === 'string' && typeof nombre === 'string' ? [{ id, nombre, obras: textos(obras) }] : [];
    }),
    visitas: lista(datos.visitas).flatMap((v) => {
      const { obra, cuando } = (v ?? {}) as Partial<Visita>;
      return typeof obra === 'string' && typeof cuando === 'number' ? [{ obra, cuando }] : [];
    }),
  };
}

const alternar = (ids: string[], id: string) => (ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids]);

export const alternarFavorita = (p: Personal, obra: string): Personal => ({ ...p, favoritas: alternar(p.favoritas, obra) });

export const anotarVisita = (p: Personal, obra: string, cuando: number): Personal => ({
  ...p,
  visitas: [{ obra, cuando }, ...p.visitas.filter((v) => v.obra !== obra)],
});

export const limpiarNombre = (nombre: string) => nombre.replace(/\s+/g, ' ').trim().slice(0, LARGO_NOMBRE).trim();

/** Explica por qué no vale un nombre, o devuelve `null` si vale. */
export function problemaDeNombre(p: Personal, nombre: string, propia?: string) {
  const limpio = limpiarNombre(nombre);
  if (!limpio) return 'Escribe un nombre para la sala.';
  const repetido = p.salas.some((s) => s.id !== propia && s.nombre.toLowerCase() === limpio.toLowerCase());
  return repetido ? 'Ya tienes una sala con ese nombre.' : null;
}

export const crearSala = (p: Personal, id: string, nombre: string, obras: string[] = []): Personal => ({
  ...p,
  salas: [{ id, nombre: limpiarNombre(nombre), obras }, ...p.salas],
});

const enSala = (p: Personal, id: string, cambio: (s: SalaPropia) => SalaPropia): Personal => ({
  ...p,
  salas: p.salas.map((s) => (s.id === id ? cambio(s) : s)),
});

export const renombrarSala = (p: Personal, id: string, nombre: string) => enSala(p, id, (s) => ({ ...s, nombre: limpiarNombre(nombre) }));

export const borrarSala = (p: Personal, id: string): Personal => ({ ...p, salas: p.salas.filter((s) => s.id !== id) });

/** Añade la obra al final de la sala, o la quita si ya estaba. */
export const alternarEnSala = (p: Personal, id: string, obra: string) =>
  enSala(p, id, (s) => ({ ...s, obras: s.obras.includes(obra) ? s.obras.filter((o) => o !== obra) : [...s.obras, obra] }));

/** Adelanta (-1) o retrasa (1) una obra dentro de su sala. */
export const moverEnSala = (p: Personal, id: string, obra: string, paso: -1 | 1) =>
  enSala(p, id, (s) => {
    const i = s.obras.indexOf(obra);
    const j = i + paso;
    if (i < 0 || j < 0 || j >= s.obras.length) return s;
    const obras = [...s.obras];
    [obras[i], obras[j]] = [obras[j], obras[i]];
    return { ...s, obras };
  });

const MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** «Hoy», «Ayer» o la fecha. */
export function diaDe(cuando: number, ahora = Date.now()) {
  const d = new Date(cuando);
  const hoy = new Date(ahora);
  const pasados = Math.round((dia(hoy) - dia(d)) / 86400000);
  if (pasados <= 0) return 'Hoy';
  if (pasados === 1) return 'Ayer';
  const fecha = `${d.getDate()} de ${MESES[d.getMonth()]}`;
  return d.getFullYear() === hoy.getFullYear() ? fecha : `${fecha} de ${d.getFullYear()}`;
}
