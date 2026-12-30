import type { Historia } from '@/data/tipos';

/** Lo que va diciendo don Víctor, por parlamentos: lo que se lee de una vez antes de pedirle que siga. */
export const parlamentos = (h: Historia) => [h.introduccion, ...h.narracion, h.contexto, ...(h.conexion ? [h.conexion] : []), h.dato, h.cierre];

/** Cuánto se parecen dos historias, por sus personajes, su arte y su tono. Dos parecidas seguidas cansan. */
function parecido(a: Historia, b: Historia) {
  const iguales = a.protagonistas.filter((p) => b.protagonistas.includes(p)).length;
  return iguales * 3 + (a.arte === b.arte ? 2 : 0) + (a.tono === b.tono ? 1 : 0);
}

/**
 * Elige la siguiente al azar, sin repetir ninguna hasta haberlas contado todas. `contadas` va de la primera a la última.
 * Entre las que quedan, se escoge de las que menos se parecen a las dos anteriores. Al dar la vuelta, se empieza de nuevo.
 */
export function siguiente(contadas: string[], lista: Historia[], azar: () => number = Math.random) {
  const ids = new Set(contadas);
  const quedan = lista.filter((h) => !ids.has(h.id));
  const vuelta = quedan.length === 0;
  const ultimas = contadas.slice(-2).flatMap((id) => lista.find((h) => h.id === id) ?? []);
  const libres = vuelta ? lista.filter((h) => lista.length === 1 || h.id !== contadas.at(-1)) : quedan;
  const peso = (h: Historia) => ultimas.reduce((s, u, i) => s + parecido(h, u) * (i + 1), 0);
  const menos = Math.min(...libres.map(peso));
  // Un poco de margen, para que el orden no se adivine.
  const buenas = libres.filter((h) => peso(h) <= menos + 2);
  const historia = buenas[Math.floor(azar() * buenas.length)] as Historia;
  return { historia, contadas: vuelta ? [historia.id] : [...contadas.filter((id) => lista.some((h) => h.id === id)), historia.id], vuelta };
}

/** Lo que hay apuntado en el dispositivo. Si está estropeado, se empieza de cero. */
export function leerContadas(texto: string | null): string[] {
  try {
    const v: unknown = JSON.parse(texto ?? '');
    return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : [];
  } catch {
    return [];
  }
}
