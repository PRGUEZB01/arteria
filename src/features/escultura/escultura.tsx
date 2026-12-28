import type { Modelo } from './modelos';

export interface EsculturaProps {
  modelo: Modelo;
  ancho: number;
  alto: number;
  descripcion: string;
}

/** En la app instalada todavía no hay 3D: `modeloDe` no devuelve ninguno. */
export const Escultura = (_: EsculturaProps) => null;
