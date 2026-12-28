import { Platform } from 'react-native';

export interface Modelo {
  /** Malla con su mármol, en .glb. */
  malla: number;
  /** La escultura recortada, para enseñar algo mientras llega el 3D y donde no se pueda ver. */
  recorte: number;
  /** Cuánto se puede girar a cada lado, en radianes. Más allá se vería la espalda, que no sale en la foto. */
  giro: number;
}

/**
 * Esculturas que se ven en 3D. De momento es una prueba con una sola. Su volumen lo calcula `scripts/relieve.py` a partir
 * de la foto del museo: es una aproximación, y la pantalla lo dice.
 */
const MODELOS: Record<string, Modelo> = {
  'obra-043': {
    malla: require('@/assets/modelos/obra-043.glb'),
    recorte: require('@/assets/modelos/obra-043.webp'),
    giro: 0.62,
  },
};

/** Escultura recortada de su foto, sin marco ni fondo, sobre un pedestal con volumen. */
export interface Bulto {
  recorte: number;
  /** El pedestal de frente, ya con la sombra de esta escultura: es lo que se ve hasta que llega el 3D, y donde no lo haya. */
  peana: number;
  proporcion: number;
}

/** De momento es una prueba con una sola. El recorte lo hace `scripts/relieve/recorte.py`; el visor enseña siempre la foto entera. */
const BULTOS: Record<string, Bulto> = {
  'obra-042': {
    recorte: require('@/assets/modelos/obra-042.webp'),
    peana: require('@/assets/modelos/obra-042-peana.webp'),
    proporcion: 772 / 1400,
  },
};

export const bultoDe = (obra: string): Bulto | undefined => (Platform.OS === 'web' ? BULTOS[obra] : undefined);

export const modeloDe = (obra: string): Modelo | undefined => (Platform.OS === 'web' ? MODELOS[obra] : undefined);
