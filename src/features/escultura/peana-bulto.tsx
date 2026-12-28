import type { Bulto } from './modelos';

export interface PeanaProps {
  bulto: Bulto;
  /** Medidas en la pantalla. */
  escultura: { ancho: number; alto: number };
  pedestal: { ancho: number; alto: number };
}

/** En la app instalada todavía no hay 3D: `bultoDe` no devuelve ninguno y se ve la foto en su vitrina. */
export const PeanaBulto = (_: PeanaProps) => null;
