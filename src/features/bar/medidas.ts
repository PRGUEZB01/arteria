import DIBUJO from './dibujo.json';

/** Ancho y alto del dibujo que se ven como mínimo: caben don Víctor, el reloj, la cafetera y la barra. */
const MIRA = { ancho: 1000, alto: 1600 };

/**
 * Cómo se coloca la escena en la pantalla. Se dibuja una vez, grande, y cada pantalla ve el trozo que le cabe, siempre con
 * don Víctor en el centro. `k` es lo que mide un punto del dibujo; `x` e `y`, dónde cae su esquina.
 */
export function encuadrar({ ancho, alto, margen = 0 }: { ancho: number; alto: number; margen?: number }) {
  const k = Math.max(Math.min(ancho / MIRA.ancho, alto / MIRA.alto), ancho / DIBUJO.ancho, alto / DIBUJO.alto);
  const ojos = alto * (ancho > alto ? 0.36 : 0.335) + margen * 0.5;
  const y = Math.min(0, Math.max(alto - DIBUJO.alto * k, ojos - DIBUJO.horizonte * k));
  // Con el centro de la escena basta en los móviles, y pesa la mitad.
  const [desde, hasta] = DIBUJO.movil as [number, number];
  return { k, x: ancho / 2 - (DIBUJO.ancho / 2) * k, y, movil: ancho / k <= hasta - desde };
}
export type Encuadre = ReturnType<typeof encuadrar>;

/** El bocadillo va abajo, sobre el frente de la barra. La escena sube un poco para que don Víctor quede encima. */
export function bocadillo({ ancho, alto }: { ancho: number; alto: number }) {
  const bajo = alto < 480;
  const grande = ancho >= 1600 && alto >= 900;
  const altura = Math.round(bajo ? alto * 0.56 : Math.min(grande ? 336 : ancho > alto ? 292 : 372, alto * 0.46));
  return { ancho: Math.min(ancho - (bajo ? 32 : 20), grande ? 900 : 760), altura, sube: Math.round(alto * (bajo ? 0.12 : ancho > alto ? 0.075 : 0.05)) };
}
