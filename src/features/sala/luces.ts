import type { Colocacion } from './medidas';

/**
 * Salas en las que cada cuadro tiene su propia luz: la que está pintada en él. Llega desde donde llega en la obra, a la hora
 * que es en la obra, y en el suelo hay un objeto pequeño que también sale en ella. Todo va por detrás o a un lado: nada tapa
 * el cuadro, nada se mueve y nada se puede pulsar. Los objetos se modelan con `scripts/objetos.py`.
 */
export type Escena = 'ventana' | 'amanecer' | 'ensayo' | 'mediodia' | 'arboleda' | 'cabaret' | 'farolillos' | 'agua' | 'noche' | 'playa';

interface Objeto {
  dibujo: number;
  /** Ancho partido por alto del dibujo. */
  proporcion: number;
  /** Alto respecto al hueco que hay para él: 1 es lo más que puede medir. */
  alto: number;
  /** A qué altura del dibujo toca el suelo, de 0 (arriba) a 1. */
  pie: number;
}
export interface LuzDeObra {
  escena: Escena;
  /** De dónde llega: un foco del techo a un lado, los del suelo, o ninguno, porque alumbra el sol o el propio objeto. */
  foco?: 'izquierda' | 'derecha' | 'suelo';
  objeto: Objeto;
}

const LUCES: Record<string, LuzDeObra> = {
  'obra-135': { escena: 'ventana', foco: 'izquierda', objeto: { dibujo: require('@/assets/ambiente/objetos/cuna.webp'), proporcion: 1.08, alto: 1, pie: 0.89 } },
  'obra-136': { escena: 'amanecer', objeto: { dibujo: require('@/assets/ambiente/objetos/barca.webp'), proporcion: 3.09, alto: 0.44, pie: 0.77 } },
  'obra-137': { escena: 'ensayo', foco: 'izquierda', objeto: { dibujo: require('@/assets/ambiente/objetos/regadera.webp'), proporcion: 1.42, alto: 0.76, pie: 0.84 } },
  'obra-138': { escena: 'mediodia', foco: 'derecha', objeto: { dibujo: require('@/assets/ambiente/objetos/sombrilla.webp'), proporcion: 1.23, alto: 0.96, pie: 0.84 } },
  'obra-139': { escena: 'arboleda', objeto: { dibujo: require('@/assets/ambiente/objetos/sombrero.webp'), proporcion: 2.35, alto: 0.4, pie: 0.74 } },
  'obra-140': { escena: 'cabaret', foco: 'suelo', objeto: { dibujo: require('@/assets/ambiente/objetos/compotera.webp'), proporcion: 0.74, alto: 1, pie: 0.94 } },
  'obra-141': { escena: 'farolillos', objeto: { dibujo: require('@/assets/ambiente/objetos/farolillos.webp'), proporcion: 1.50, alto: 0.78, pie: 0.93 } },
  'obra-142': { escena: 'agua', foco: 'izquierda', objeto: { dibujo: require('@/assets/ambiente/objetos/jarra.webp'), proporcion: 1.65, alto: 0.72, pie: 0.86 } },
  'obra-143': { escena: 'noche', objeto: { dibujo: require('@/assets/ambiente/objetos/farola.webp'), proporcion: 0.44, alto: 1, pie: 0.92 } },
  'obra-144': { escena: 'playa', foco: 'izquierda', objeto: { dibujo: require('@/assets/ambiente/objetos/caracola.webp'), proporcion: 3.29, alto: 0.5, pie: 0.73 } },
};
export const luzDe = (obra?: { id: string }): LuzDeObra | undefined => obra && LUCES[obra.id];

export interface SitioObjeto {
  izquierda: number;
  arriba: number;
  ancho: number;
  alto: number;
  /** Donde toca el suelo. */
  x: number;
  y: number;
}
interface Hueco {
  ancho: number;
  alto: number;
  altoPared: number;
  ordenador: boolean;
}
/** El objeto se deja en el suelo, a un lado: a la derecha en el móvil y bajo la cartela en el ordenador, donde está el letrero al otro lado. */
export function sitioObjeto({ proporcion, alto: parte, pie }: Objeto, sitio: Colocacion, { ancho, alto, altoPared, ordenador }: Hueco): SitioObjeto {
  const suelo = alto - altoPared;
  const bajo = altoPared < 330;
  const y = Math.round(altoPared + suelo * (ordenador ? 0.44 : bajo ? 0.42 : 0.36));
  // Lo que se levanta sobre el rodapié sin llegar a la cartela.
  const tope = ordenador ? Math.min(168, Math.max(96, altoPared * 0.19)) : bajo ? 74 : y - altoPared + 32;
  const h = Math.min(tope * parte, (ordenador ? 190 : bajo ? 130 : 128) / proporcion);
  const w = h * proporcion;
  let x = ancho * 0.885 - w / 2;
  if (ordenador) x = Math.max(118 + w / 2, ancho / 2 - sitio.luz.ancho / 2 - (sitio.amplia?.calle ?? 30) - sitio.anchoCartela / 2);
  // Con el móvil tumbado queda entre el altavoz y la obra.
  else if (bajo) x = Math.max(150 + w / 2, ancho / 2 - sitio.luz.ancho / 2 - w / 2 - 14);
  return { izquierda: Math.round(x - w / 2), arriba: Math.round(y - h * pie), ancho: Math.round(w), alto: Math.round(h), x: Math.round(x), y };
}
