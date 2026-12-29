import datos from '../../content/musica.json';

export interface Pieza {
  id: string;
  compositor: string;
  obra: string;
  parte: string;
  interprete: string;
  anio?: number;
  segundos: number;
  /** Movimientos dentro de una grabación larga. La música empieza en el primero. */
  partes?: { nombre: string; segundo: number }[];
  /** Segundo en el que acaba la música, si detrás viene otra cosa. */
  termina?: number;
  licencia: string;
  licencia_url?: string;
  fuente: string;
  fuente_url: string;
  cambios: string;
}
export interface Compositor {
  id: string;
  nombre: string;
  corto: string;
  nacimiento: number;
  fallecimiento: number;
  /** Grabación con derechos: no va en la app, solo se enlaza. */
  enlace?: { texto: string; detalle: string; url: string };
}

export const compositores: Compositor[] = datos.compositores;
export const piezas: Pieza[] = datos.piezas;

const porId = new Map(piezas.map((p) => [p.id, p]));
export const piezaPorId = (id?: string | null) => (id ? porId.get(id) : undefined);
export const piezasDe = (compositor: string) => piezas.filter((p) => p.compositor === compositor);
export const compositorDe = (p: Pieza) => compositores.find((c) => c.id === p.compositor)!;

/** Tramo de la grabación en el que hay música, en segundos. */
export const tramo = (p: Pieza) => ({ desde: p.partes?.[0].segundo ?? 0, hasta: p.termina ?? p.segundos });
/** Pieza que va detrás o delante. Al llegar al final vuelve a empezar. */
export const vecina = (id: string, paso: -1 | 1) => {
  const i = piezas.findIndex((p) => p.id === id);
  return piezas[(i + paso + piezas.length) % piezas.length];
};
/** Todas las piezas en un orden al azar. `antes` es la que acaba de sonar: nunca vuelve a salir la primera. */
export function barajar(antes?: string | null, azar: () => number = Math.random) {
  const orden = piezas.map((p) => p.id);
  for (let i = orden.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [orden[i], orden[j]] = [orden[j], orden[i]];
  }
  if (orden[0] === antes) orden.push(orden.shift()!);
  return orden;
}
export const reloj = (segundos: number) => {
  const s = Math.max(0, Math.round(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
