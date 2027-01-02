/** Herramientas para pintar la luz de una obra en su sala (ver `luz-propia.web.tsx`). */
import { geometriaDe } from '@/ui/geometria';

/** Lo que el dibujo sobra por cada lado de la pantalla, para que al pasar de obra una luz se funda con la siguiente. */
export const VUELO = 0.16;
/** Lo que miden la cornisa y el rodapié (`ambiente.tsx`): la luz pintada en la pared se queda entre los dos. */
export const CORNISA = 26;
export const RODAPIE = 28;

export interface Pincel {
  c: CanvasRenderingContext2D;
  /** Ancho y alto de la sala, y altura a la que acaba la pared. */
  W: number;
  H: number;
  P: number;
  /** Centro del cuadro. Con el móvil en horizontal no es el de la sala: la cartela va a su lado. */
  X: number;
  /** El cuadro, con su marco. */
  o: { x: number; y: number; w: number; h: number };
  /** El objeto del suelo, si lo hay. */
  s: { x: number; y: number; w: number; h: number };
  /** El haz de un foco: de dónde sale, adónde llega y lo que abre. */
  haz: (x: number, y: number, hastaX: number, hastaY: number, abre: number, fuerza: number, tono?: string) => void;
  agua: HTMLImageElement;
  /** Pinta solo sobre la pared, entre la cornisa y el rodapié, y lo deja sin bordes duros. */
  pared: (pinta: (c: CanvasRenderingContext2D) => void, suave?: number) => void;
  /** Pinta en el parqué, tumbado: las cosas se dan en puntos del suelo y se ven con su perspectiva. */
  suelo: (pinta: (s: Suelo) => void, suave?: number) => void;
}
/** El suelo visto desde la sala. `u` va de lado, desde el centro; `v`, desde la pared hacia quien mira. */
export interface Suelo {
  c: CanvasRenderingContext2D;
  /** Hasta dónde llega el suelo en la pantalla. */
  fondo: number;
  /** De un punto del suelo a su sitio en la pantalla, con lo que crece por estar más cerca. */
  punto: (u: number, v: number) => [x: number, y: number, escala: number];
  /** Mancha redonda en el suelo, que se ve como un óvalo. */
  mancha: (u: number, v: number, r: number, color: string, a: number) => void;
}

export const tono = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
/** Siempre los mismos números «al azar», para que la luz no cambie de una visita a otra. */
export const azar = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Mancha redonda u ovalada que se deshace hacia fuera. */
export function mancha({ c }: Pincel, x: number, y: number, rx: number, ry: number, color: string, a: number, nucleo = 0) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, rx * nucleo, 0, 0, rx);
  // Baja en curva, como la luz de verdad: en línea recta se notaría el borde.
  for (const [t, k] of [[0, 1], [0.25, 0.8], [0.5, 0.42], [0.75, 0.13], [1, 0]]) g.addColorStop(t, tono(color, a * k));
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}
/** Tiñe la sala entera: el color y la fuerza en lo alto de la pared, a la altura del suelo y en el borde de abajo. */
export function velo({ c, W, H, P }: Pincel, arriba: [string, number], suelo: [string, number], abajo: [string, number]) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, tono(...arriba));
  g.addColorStop(P / H, tono(...suelo));
  g.addColorStop(1, tono(...abajo));
  c.fillStyle = g;
  c.fillRect(-W, 0, W * 3, H);
}
/** Brillo en el parqué, como en un suelo mojado: pinceladas cortas que se separan hacia quien mira. */
export function reflejo({ c, H, P }: Pincel, x: number, ancho: number, color: string, a: number, semilla: number, largo = 1) {
  const n = 13;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const y = P + 5 + (H - P) * 0.86 * largo * t ** 1.25;
    const w = ancho * (0.5 + 1.1 * t) * (0.55 + 0.8 * azar(i, semilla));
    c.fillStyle = tono(color, a * (1 - t * 0.72) * (0.55 + 0.45 * azar(i, semilla + 1)));
    c.beginPath();
    c.ellipse(x + (azar(i, semilla + 2) - 0.5) * ancho * (0.4 + t), y, w / 2, 1.6 + 2.6 * t, 0, 0, 7);
    c.fill();
  }
}


/** Quita los bordes duros: encoge el dibujo a la mitad varias veces y lo vuelve a estirar. Vale en todos los navegadores. */
function suavizar(lienzo: HTMLCanvasElement, pasos: number) {
  const copia = (de: HTMLCanvasElement, w: number, h: number) => {
    const a = document.createElement('canvas');
    a.width = Math.max(1, Math.round(w));
    a.height = Math.max(1, Math.round(h));
    const q = a.getContext('2d')!;
    q.imageSmoothingQuality = 'high';
    // La media de cuatro pasadas corridas medio punto: así no queda la cuadrícula de los puntos pequeños.
    q.globalCompositeOperation = 'lighter';
    q.globalAlpha = 0.25;
    for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) q.drawImage(de, x, y, a.width, a.height);
    return a;
  };
  const medidas: [number, number][] = [];
  let ahora = lienzo;
  for (let i = 0; i < pasos; i++) {
    medidas.push([ahora.width, ahora.height]);
    ahora = copia(ahora, ahora.width / 2, ahora.height / 2);
  }
  for (const [w, h] of medidas.reverse()) ahora = copia(ahora, w, h);
  return ahora;
}

/** Las dos superficies de la sala, cada una con su dibujo aparte: lo de la pared no baja al suelo ni al revés. */
export function superficies(c: CanvasRenderingContext2D, W: number, H: number, P: number): Pick<Pincel, 'pared' | 'suelo'> {
  const aparte = (pinta: (q: CanvasRenderingContext2D) => void, suave: number, arriba: number, abajo: number) => {
    const l = document.createElement('canvas');
    l.width = c.canvas.width;
    l.height = c.canvas.height;
    const q = l.getContext('2d')!;
    q.setTransform(c.getTransform());
    pinta(q);
    const hecho = suave ? suavizar(l, suave) : l;
    c.save();
    c.beginPath();
    c.rect(-W, arriba, W * 3, abajo - arriba);
    c.clip();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(hecho, 0, 0);
    c.restore();
  };
  // Los mismos ojos con los que se ve el parqué (`SueloYTecho`, en `ambiente.tsx`).
  const { lejos, arriba: ojos, abajo: alSuelo } = geometriaDe({ vista: W, alto: H, techo: 0, altoPared: P, paradas: 1, ordenador: W >= 900 });
  const punto: Suelo['punto'] = (u, v) => {
    const k = lejos / (lejos - v);
    return [W / 2 + u * k, ojos + alSuelo * k, k];
  };
  return {
    pared: (pinta, suave = 2) => aparte(pinta, suave, CORNISA, P - RODAPIE),
    suelo: (pinta, suave = 2) =>
      aparte(
        (q) =>
          pinta({
            c: q,
            fondo: lejos * (1 - alSuelo / (H - ojos)),
            punto,
            mancha: (u, v, r, color, a) => {
              const [x, y, k] = punto(u, v);
              const [rx, ry] = [r * k, (r * alSuelo * k * k) / lejos];
              q.save();
              q.translate(x, y);
              q.scale(1, ry / rx);
              const g = q.createRadialGradient(0, 0, 0, 0, 0, rx);
              for (const [t, f] of [[0, 1], [0.45, 0.72], [0.75, 0.24], [1, 0]]) g.addColorStop(t, tono(color, a * f));
              q.fillStyle = g;
              q.fillRect(-rx, -rx, rx * 2, rx * 2);
              q.restore();
            },
          }),
        suave,
        P,
        H,
      ),
  };
}

type Tinte = [color: string, a: number];
/** El color de la luz en cada plano de la sala. Las molduras lo cogen a medias, y así se siguen viendo de madera y oro. */
export function tintar({ c, W, H, P }: Pincel, arriba: Tinte, abajo: Tinte, sueloLejos: Tinte, sueloCerca: Tinte) {
  const franja = (y0: number, y1: number, a: Tinte, b: Tinte, k = 1) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, tono(a[0], a[1] * k));
    g.addColorStop(1, tono(b[0], b[1] * k));
    c.fillStyle = g;
    c.fillRect(-W, y0, W * 3, y1 - y0);
  };
  franja(0, CORNISA, arriba, arriba, 0.4);
  franja(CORNISA, P - RODAPIE, arriba, abajo);
  franja(P - RODAPIE, P, abajo, abajo, 0.4);
  franja(P, H, sueloLejos, sueloCerca);
}
/**
 * Lo que da cuerpo a la sala: la sombra bajo la cornisa, el rincón entre la pared y el suelo, y la penumbra que crece al
 * alejarse del cuadro. Sin ella la luz parece un papel pegado.
 */
export function volumen({ c, W, H, P, X, o }: Pincel, k = 1) {
  const sombra = (y0: number, y1: number, a: number, b: number) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, tono('#04060c', k * (a + (b - a) * (1 - (1 - i / 4) ** 2))));
    c.fillStyle = g;
    c.fillRect(-W, y0, W * 3, y1 - y0);
  };
  sombra(CORNISA, CORNISA + Math.min(90, P * 0.16), 0.5, 0);
  sombra(P - RODAPIE - Math.min(110, P * 0.2), P - RODAPIE, 0, 0.34);
  sombra(P, P + Math.min(46, (H - P) * 0.3), 0.55, 0);
  // Penumbra de los lados, en la pared y en el suelo
  const [cx, cy] = [X, o.y + o.h * 0.5];
  const r = Math.max(W * 0.72, P * 0.78);
  c.save();
  c.translate(cx, cy);
  c.scale(1, Math.min(1.25, Math.max(0.8, P / W)));
  const g = c.createRadialGradient(0, 0, r * 0.34, 0, 0, r);
  for (const [t, f] of [[0, 0], [0.35, 0.1], [0.7, 0.4], [1, 0.66]]) g.addColorStop(t, tono('#04060c', k * f));
  c.fillStyle = g;
  c.fillRect(-W * 2, -H * 2, W * 4, H * 4);
  c.restore();
}
