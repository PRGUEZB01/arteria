import type { Modelo } from './modelos';

export interface EsculturaProps {
  modelo: Modelo;
  ancho: number;
  alto: number;
  /** Se gira con el dedo. En la sala no: allí gira sola un poco al pasar de obra, y al pulsarla se abre el visor. */
  interactiva?: boolean;
  descripcion?: string;
}

/** En la app instalada todavía no hay 3D: `modeloDe` no devuelve ninguno y se ve la foto. */
export const Escultura = (_: EsculturaProps) => null;
