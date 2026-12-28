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
  /** El pedestal de frente, ya con las sombras de esta escultura: es lo que se ve hasta que llega el 3D, y donde no lo haya. */
  peana: number;
  proporcion: number;
  /** Lo que ocupa la base en la tapa, respecto al ancho de la escultura, cuánto está movida del centro, y su medio fondo en puntos. */
  base: { ancho: number; centro: number; fondo: number };
  /** Altura del ojo sobre la tapa y a qué distancia del borde de delante apoya. Cuanto más desde arriba está hecha la foto, más alto el ojo. */
  vista: { altura: number; apoyo: number };
  /** Lo que se mueve hacia la derecha, respecto a su ancho, para que las que no son simétricas queden asentadas en el pedestal. */
  corrida: number;
}

/**
 * Todas menos el busto en 3D. El recorte lo hace `scripts/relieve/recorte.py`; el visor enseña siempre la foto entera. Las listas
 * van escritas una a una porque Expo necesita ver cada `require` con su ruta.
 */
const NORMAL = { altura: 300, apoyo: 62 };
const BULTOS: Record<string, Bulto> = {
  'obra-031': {
    recorte: require('@/assets/modelos/obra-031.webp'),
    peana: require('@/assets/modelos/obra-031-peana.webp'),
    proporcion: 1172 / 1277,
    base: { ancho: 0.88, centro: -0.02, fondo: 72 },
    vista: { altura: 390, apoyo: 44 },
    corrida: 0,
  },
  'obra-032': {
    recorte: require('@/assets/modelos/obra-032.webp'),
    peana: require('@/assets/modelos/obra-032-peana.webp'),
    proporcion: 1072 / 1280,
    base: { ancho: 0.48, centro: -0.1, fondo: 45 },
    vista: NORMAL,
    corrida: 0.055,
  },
  'obra-033': {
    recorte: require('@/assets/modelos/obra-033.webp'),
    peana: require('@/assets/modelos/obra-033-peana.webp'),
    proporcion: 612 / 1400,
    base: { ancho: 0.96, centro: 0.02, fondo: 66 },
    vista: { altura: 400, apoyo: 40 },
    corrida: 0,
  },
  'obra-034': {
    recorte: require('@/assets/modelos/obra-034.webp'),
    peana: require('@/assets/modelos/obra-034-peana.webp'),
    proporcion: 1631 / 1336,
    base: { ancho: 0.95, centro: -0.01, fondo: 50 },
    vista: NORMAL,
    corrida: 0,
  },
  'obra-035': {
    recorte: require('@/assets/modelos/obra-035.webp'),
    peana: require('@/assets/modelos/obra-035-peana.webp'),
    proporcion: 1791 / 692,
    base: { ancho: 0.97, centro: 0, fondo: 42 },
    vista: NORMAL,
    corrida: 0,
  },
  'obra-036': {
    recorte: require('@/assets/modelos/obra-036.webp'),
    peana: require('@/assets/modelos/obra-036-peana.webp'),
    proporcion: 1106 / 1400,
    base: { ancho: 0.94, centro: 0.02, fondo: 45 },
    vista: NORMAL,
    corrida: 0,
  },
  'obra-037': {
    recorte: require('@/assets/modelos/obra-037.webp'),
    peana: require('@/assets/modelos/obra-037-peana.webp'),
    proporcion: 1861 / 512,
    base: { ancho: 0.95, centro: 0.02, fondo: 45 },
    vista: NORMAL,
    corrida: 0,
  },
  'obra-038': {
    recorte: require('@/assets/modelos/obra-038.webp'),
    peana: require('@/assets/modelos/obra-038-peana.webp'),
    proporcion: 419 / 1400,
    base: { ancho: 0.74, centro: 0.08, fondo: 34 },
    vista: NORMAL,
    corrida: -0.03,
  },
  'obra-039': {
    recorte: require('@/assets/modelos/obra-039.webp'),
    peana: require('@/assets/modelos/obra-039-peana.webp'),
    proporcion: 666 / 1400,
    base: { ancho: 0.46, centro: -0.2, fondo: 52 },
    vista: { altura: 340, apoyo: 52 },
    corrida: 0.07,
  },
  'obra-040': {
    recorte: require('@/assets/modelos/obra-040.webp'),
    peana: require('@/assets/modelos/obra-040-peana.webp'),
    proporcion: 504 / 1400,
    base: { ancho: 0.94, centro: 0, fondo: 56 },
    vista: { altura: 350, apoyo: 48 },
    corrida: 0,
  },
  'obra-041': {
    recorte: require('@/assets/modelos/obra-041.webp'),
    peana: require('@/assets/modelos/obra-041-peana.webp'),
    proporcion: 699 / 1400,
    base: { ancho: 0.76, centro: 0, fondo: 45 },
    vista: NORMAL,
    corrida: 0,
  },
  'obra-042': {
    recorte: require('@/assets/modelos/obra-042.webp'),
    peana: require('@/assets/modelos/obra-042-peana.webp'),
    proporcion: 772 / 1400,
    base: { ancho: 0.87, centro: 0, fondo: 45 },
    vista: NORMAL,
    corrida: 0,
  },
  'obra-044': {
    recorte: require('@/assets/modelos/obra-044.webp'),
    peana: require('@/assets/modelos/obra-044-peana.webp'),
    proporcion: 1243 / 1400,
    base: { ancho: 0.42, centro: -0.06, fondo: 42 },
    vista: NORMAL,
    corrida: 0.03,
  },
  'obra-045': {
    recorte: require('@/assets/modelos/obra-045.webp'),
    peana: require('@/assets/modelos/obra-045-peana.webp'),
    proporcion: 1148 / 1400,
    base: { ancho: 0.93, centro: 0, fondo: 45 },
    vista: NORMAL,
    corrida: 0,
  },
};

export const bultoDe = (obra: string): Bulto | undefined => (Platform.OS === 'web' ? BULTOS[obra] : undefined);

export const modeloDe = (obra: string): Modelo | undefined => (Platform.OS === 'web' ? MODELOS[obra] : undefined);
