import type { Bulto } from './modelos';

export interface RodeableProps {
  bulto: Bulto;
  /** Altura a la que empieza la escultura. */
  arriba: number;
  escultura: { ancho: number; alto: number };
  pedestal: { ancho: number; alto: number };
  titulo: string;
  detalle: string;
  /** Si la cartela cabe en el frente del pedestal. */
  conCartela: boolean;
}

/** En la app instalada todavía no hay 3D. */
export const Rodeable = (_: RodeableProps) => null;
