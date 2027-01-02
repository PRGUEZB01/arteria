import { huecoCartela, type Colocacion } from './medidas';
import type { ObraCompleta } from '@/data/tipos';

/**
 * Salas en las que cada cuadro tiene su propia luz: la que está pintada en él. Llega desde donde llega en la obra, a la hora
 * que es en la obra. Hay además, en el suelo, un objeto pequeño que también sale en ella: lo llevan todas, porque Pablo echó de
 * menos los que faltaban. Todo va por detrás o a un lado: nada tapa el cuadro, nada se mueve y nada se puede pulsar. Los objetos
 * se modelan con `scripts/objetos.py` y `scripts/objetos_pintores.py`.
 */
export type Escena = 'ventana' | 'amanecer' | 'ensayo' | 'mediodia' | 'arboleda' | 'cabaret' | 'farolillos' | 'agua' | 'noche' | 'playa'
  // Postimpresionismo y simbolismo
  | 'desfiladero' | 'puntos' | 'provenza' | 'amarillo' | 'estrellas' | 'gas' | 'ocaso' | 'taberna' | 'selva' | 'oro'
  | 'mosaico' | 'terraza' | 'dormitorio' | 'luna' | 'claro' | 'alcoba' | 'lluvia' | 'toldo' | 'estanque';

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
  foco?: 'izquierda' | 'derecha' | 'centro' | 'suelo';
  objeto?: Objeto;
  /** Con luz propia, las velas de las columnas sobran. Solo Edipo las conserva, por deseo de Pablo. */
  velas?: boolean;
}

const HALLADO = {
  farola: { dibujo: require('@/assets/ambiente/objetos/farola.webp'), proporcion: 0.74, alto: 0.8, pie: 0.86 },
  sombrero: { dibujo: require('@/assets/ambiente/objetos/sombrero.webp'), proporcion: 0.76, alto: 1, pie: 0.92 },
  // La misma de Monet, con la tela blanca, como la de Clotilde.
  sombrilla: { dibujo: require('@/assets/ambiente/objetos/sombrilla-blanca.webp'), proporcion: 1.21, alto: 0.95, pie: 0.86 },
};
const LUCES: Record<string, LuzDeObra> = {
  'obra-135': { escena: 'ventana', foco: 'izquierda', objeto: { dibujo: require('@/assets/ambiente/objetos/cuna.webp'), proporcion: 0.94, alto: 1, pie: 0.90 } },
  'obra-136': { escena: 'amanecer', objeto: { dibujo: require('@/assets/ambiente/objetos/barca.webp'), proporcion: 2.60, alto: 0.62, pie: 0.77 } },
  'obra-137': { escena: 'ensayo', foco: 'izquierda', objeto: { dibujo: require('@/assets/ambiente/objetos/regadera.webp'), proporcion: 1.37, alto: 0.72, pie: 0.85 } },
  'obra-138': { escena: 'mediodia', foco: 'derecha', objeto: { dibujo: require('@/assets/ambiente/objetos/sombrilla.webp'), proporcion: 1.21, alto: 0.95, pie: 0.86 } },
  'obra-139': { escena: 'arboleda', objeto: { dibujo: require('@/assets/ambiente/objetos/sombrero.webp'), proporcion: 0.76, alto: 1, pie: 0.92 } },
  'obra-140': { escena: 'cabaret', foco: 'suelo', objeto: { dibujo: require('@/assets/ambiente/objetos/compotera.webp'), proporcion: 0.77, alto: 0.94, pie: 0.92 } },
  'obra-141': { escena: 'farolillos', objeto: { dibujo: require('@/assets/ambiente/objetos/farolillos.webp'), proporcion: 1.02, alto: 1, pie: 0.95 } },
  'obra-142': { escena: 'agua', foco: 'izquierda', objeto: { dibujo: require('@/assets/ambiente/objetos/jarra.webp'), proporcion: 1.12, alto: 0.94, pie: 0.88 } },
  'obra-143': { escena: 'noche', objeto: { dibujo: require('@/assets/ambiente/objetos/farola.webp'), proporcion: 0.74, alto: 0.8, pie: 0.86 } },
  'obra-144': { escena: 'playa', foco: 'izquierda', objeto: { dibujo: require('@/assets/ambiente/objetos/caracola.webp'), proporcion: 1.26, alto: 0.76, pie: 0.82 } },
  'obra-189': { escena: 'claro', objeto: { dibujo: require('@/assets/ambiente/objetos/cesta.webp'), proporcion: 1.70, alto: 0.62, pie: 0.81 } },
  'obra-190': { escena: 'alcoba', foco: 'centro', objeto: { dibujo: require('@/assets/ambiente/objetos/ramo.webp'), proporcion: 0.93, alto: 0.98, pie: 0.89 } },
  'obra-191': { escena: 'lluvia', foco: 'centro', objeto: HALLADO.farola },
  'obra-192': { escena: 'toldo', objeto: HALLADO.sombrero },
  'obra-193': { escena: 'estanque', objeto: { dibujo: require('@/assets/ambiente/objetos/nenufar.webp'), proporcion: 1.89, alto: 0.62, pie: 0.81 } },
  'obra-194': { escena: 'playa', foco: 'izquierda', objeto: HALLADO.sombrilla },
  'obra-145': { escena: 'desfiladero', foco: 'izquierda', velas: true, objeto: { dibujo: require('@/assets/ambiente/objetos/urna.webp'), proporcion: 0.78, alto: 1, pie: 0.94 } },
  'obra-146': { escena: 'puntos', objeto: { dibujo: require('@/assets/ambiente/objetos/sombrilla-roja.webp'), proporcion: 1.21, alto: 0.95, pie: 0.86 } },
  'obra-147': { escena: 'provenza', foco: 'derecha', objeto: { dibujo: require('@/assets/ambiente/objetos/pino.webp'), proporcion: 0.83, alto: 1, pie: 0.91 } },
  'obra-148': { escena: 'amarillo', foco: 'izquierda', objeto: { dibujo: require('@/assets/ambiente/objetos/girasoles.webp'), proporcion: 1.04, alto: 1, pie: 0.96 } },
  'obra-149': { escena: 'estrellas', objeto: { dibujo: require('@/assets/ambiente/objetos/cipres.webp'), proporcion: 0.58, alto: 1, pie: 0.92 } },
  'obra-150': { escena: 'gas', foco: 'suelo', objeto: { dibujo: require('@/assets/ambiente/objetos/chistera.webp'), proporcion: 0.80, alto: 1, pie: 0.92 } },
  'obra-151': { escena: 'ocaso', objeto: { dibujo: require('@/assets/ambiente/objetos/velero.webp'), proporcion: 1.58, alto: 0.82, pie: 0.88 } },
  'obra-152': { escena: 'taberna', foco: 'centro', objeto: { dibujo: require('@/assets/ambiente/objetos/fieltro.webp'), proporcion: 1.20, alto: 0.98, pie: 0.89 } },
  'obra-153': { escena: 'selva', objeto: { dibujo: require('@/assets/ambiente/objetos/mangos.webp'), proporcion: 2.54, alto: 0.55, pie: 0.80 } },
  'obra-154': { escena: 'oro', foco: 'centro', objeto: { dibujo: require('@/assets/ambiente/objetos/prado.webp'), proporcion: 0.94, alto: 1, pie: 0.91 } },
  'obra-195': { escena: 'terraza', objeto: { dibujo: require('@/assets/ambiente/objetos/cafe.webp'), proporcion: 0.91, alto: 1, pie: 0.88 } },
  'obra-196': { escena: 'dormitorio', foco: 'izquierda', objeto: { dibujo: require('@/assets/ambiente/objetos/silla.webp'), proporcion: 0.83, alto: 1, pie: 0.91 } },
  'obra-197': { escena: 'mosaico', foco: 'centro', objeto: { dibujo: require('@/assets/ambiente/objetos/joyero.webp'), proporcion: 0.86, alto: 1, pie: 0.90 } },
  'obra-198': { escena: 'luna', objeto: { dibujo: require('@/assets/ambiente/objetos/mandolina.webp'), proporcion: 0.94, alto: 1, pie: 0.94 } },
};
/** Si las columnas llevan velas encendidas mientras se mira esa obra. */
export const conVelas = (obra?: { id: string }) => !obra || !LUCES[obra.id] || Boolean(LUCES[obra.id].velas);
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
  obra: ObraCompleta;
  ancho: number;
  alto: number;
  altoPared: number;
  ordenador: boolean;
}
/** El objeto se deja en el suelo, a un lado: a la derecha en el móvil y bajo la cartela en el ordenador, donde está el letrero al otro lado. */
export function sitioObjeto({ proporcion, alto: parte, pie }: Objeto, sitio: Colocacion, { obra, ancho, alto, altoPared, ordenador }: Hueco): SitioObjeto {
  const suelo = alto - altoPared;
  const bajo = altoPared < 330;
  const y = Math.round(altoPared + suelo * (ordenador ? 0.44 : bajo ? 0.42 : 0.36));
  // Lo que puede levantarse sin llegar a la cartela.
  const debajo = sitio.luz.centroY + sitio.luz.alto / 2 + huecoCartela(obra, sitio.luz.ancho) - 30;
  const tope = ordenador
    ? Math.min(215, Math.max(100, altoPared * 0.235))
    : bajo
      ? 84
      : Math.min(ancho < 600 ? 134 : 180, Math.max(y - altoPared + 32, y - debajo - 8));
  const h = Math.min(tope * parte, (ordenador ? 215 : bajo ? 130 : ancho < 600 ? 136 : 180) / proporcion);
  const w = h * proporcion;
  let x = ancho * 0.885 - w / 2;
  if (ordenador) x = Math.max(118 + w / 2, ancho / 2 - sitio.luz.ancho / 2 - (sitio.amplia?.calle ?? 30) - sitio.anchoCartela / 2);
  // Con el móvil tumbado queda entre el altavoz y la obra.
  else if (bajo) x = Math.max(150 + w / 2, ancho / 2 - sitio.luz.ancho / 2 - w / 2 - 14);
  return { izquierda: Math.round(x - w / 2), arriba: Math.round(y - h * pie), ancho: Math.round(w), alto: Math.round(h), x: Math.round(x), y };
}
