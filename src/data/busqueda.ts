// Buscador. Funciones puras, sin pantallas, para poder probarlas con `npm test`.

/** Algo que se puede encontrar: una obra, un artista, un museo, un movimiento o un siglo. */
export interface Entrada {
  id: string;
  /** Lo que lo identifica, de más a menos importante. */
  campos: string[];
  /** Texto largo donde también puede aparecer. Se ofrece aparte. */
  texto?: string;
}

interface Preparada {
  id: string;
  campos: string[][];
  texto: Set<string>;
}

/** Sin tildes, mayúsculas ni signos. */
export const llano = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const palabras = (t: string) => llano(t).match(/[a-z0-9]+/g) ?? [];

/** Palabras que no distinguen nada: «el museo del Prado» busca lo mismo que «Prado». */
const VACIAS = new Set('a al con de del el en la las lo los o por su un una y the of'.split(' '));
const terminos = (consulta: string) => {
  const todas = palabras(consulta);
  const utiles = todas.filter((p) => !VACIAS.has(p));
  return utiles.length ? utiles : todas;
};

export const preparar = (entradas: Entrada[]): Preparada[] =>
  entradas.map((e) => ({ id: e.id, campos: e.campos.map(palabras), texto: new Set(palabras(e.texto ?? '')) }));

const ROMANO = /^[ivxl]+$/;
/** Basta con el principio de la palabra, salvo en los siglos: «XV» no es «XVI». */
const coincide = (palabra: string, termino: string) => palabra === termino || (palabra.startsWith(termino) && !ROMANO.test(palabra));

/** Letras de diferencia entre dos palabras, hasta un máximo. Un cambio de orden cuenta como una sola. */
export function distancia(a: string, b: string, maximo = 2) {
  if (Math.abs(a.length - b.length) > maximo) return maximo + 1;
  let previa: number[] = [];
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) {
      nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) nueva[j] = Math.min(nueva[j], previa[j - 2] + 1);
    }
    [previa, fila] = [fila, nueva];
  }
  return fila[b.length];
}
const parecida = (palabra: string, termino: string) => {
  const margen = termino.length < 4 ? 0 : termino.length < 8 ? 1 : 2;
  return distancia(palabra, termino, margen) <= margen || distancia(palabra.slice(0, termino.length), termino, margen) <= margen;
};

type Prueba = (palabra: string, termino: string) => boolean;
/** Puntos de una entrada si cumple todos los términos, cada uno en el campo que sea. Si falta uno, `null`. */
function puntuar(campos: string[][], ts: string[], vale: Prueba) {
  let puntos = 0;
  for (const t of ts) {
    const i = campos.findIndex((c) => c.some((p) => vale(p, t)));
    if (i < 0) return null;
    puntos += campos.length - i + (campos[i].includes(t) ? 0.5 : 0);
  }
  return puntos;
}

const ordenar = (lista: { id: string; puntos: number | null }[]) =>
  lista
    .flatMap(({ id, puntos }) => (puntos === null ? [] : [{ id, puntos }]))
    .sort((a, b) => b.puntos - a.puntos)
    .map((x) => x.id);

export interface Hallazgo {
  ids: string[];
  /** No aparecen en el título ni en los datos, pero sí en el texto de su ficha. */
  mencionan: string[];
  /** No había nada con esas letras: esto es lo más parecido. */
  parecidos: boolean;
}

/** Busca todos los términos. Con la caja vacía devuelve todo, en el orden original. */
export function buscar(indice: Preparada[], consulta: string): Hallazgo {
  const ts = terminos(consulta);
  if (!ts.length) return { ids: indice.map((e) => e.id), mencionan: [], parecidos: false };
  const ids = ordenar(indice.map((e) => ({ id: e.id, puntos: puntuar(e.campos, ts, coincide) })));
  const mencionan = indice
    .filter((e) => !ids.includes(e.id) && ts.every((t) => t.length > 2 && [...e.texto, ...e.campos.flat()].some((p) => coincide(p, t))))
    .map((e) => e.id);
  if (ids.length || mencionan.length) return { ids, mencionan, parecidos: false };
  return { ids: ordenar(indice.map((e) => ({ id: e.id, puntos: puntuar(e.campos, ts, parecida) }))), mencionan: [], parecidos: true };
}
