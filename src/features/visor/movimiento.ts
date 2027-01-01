/** Cálculo del zoom, sin nada de pantalla: así se puede probar solo (`scripts/zoom.test.mjs`). Todo se mide desde el centro del hueco. */
export const MAXIMO = 6;
/** Lo que un borde de la foto ampliada puede separarse del borde del hueco: deja ver las esquinas que quedan bajo los botones. */
const HOLGURA = 60;

export interface Vista {
  escala: number;
  x: number;
  y: number;
}
export interface Medidas {
  /** La foto entera, sin ampliar. */
  ancho: number;
  alto: number;
  /** El sitio que tiene para verse. */
  hueco: { ancho: number; alto: number };
}
export interface PropsAmpliable {
  fuente: number;
  miniatura: number;
  proporcion: number;
  descripcion: string;
  /** Si la tabla acaba en arco: ver `Obra.arco`. */
  arco?: number[];
  /** La foto entera deja que un dedo suba la pantalla que tiene debajo; ampliada, el dedo la recorre. Solo en la web. */
  deslizable?: boolean;
}

const entre = (min: number, v: number, max: number) => {
  'worklet';
  return Math.min(max, Math.max(min, v));
};

/** Deja la foto dentro de sus límites. Entera siempre está centrada; la holgura crece poco a poco al ampliar, para que nunca dé un salto. */
export function encajada({ escala, x, y }: Vista, { ancho, alto, hueco }: Medidas): Vista {
  'worklet';
  const s = entre(1, escala, MAXIMO);
  const holgura = Math.min(HOLGURA, (s - 1) * 90);
  const topeX = Math.max(0, (ancho * s - hueco.ancho) / 2) + holgura;
  const topeY = Math.max(0, (alto * s - hueco.alto) / 2) + holgura;
  return { escala: s, x: entre(-topeX, x, topeX) || 0, y: entre(-topeY, y, topeY) || 0 };
}

/** Amplía `veces` y lleva a (ax, ay) el punto de la foto que estaba en (dx, dy): lo que se tiene bajo los dedos no se escapa. */
export function llevada(v: Vista, m: Medidas, veces: number, dx: number, dy: number, ax = dx, ay = dy): Vista {
  'worklet';
  const s = entre(1, v.escala * veces, MAXIMO);
  const k = s / v.escala;
  return encajada({ escala: s, x: ax - (dx - v.x) * k, y: ay - (dy - v.y) * k }, m);
}
