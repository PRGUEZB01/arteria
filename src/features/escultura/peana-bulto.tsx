import type { Ref } from 'react';

import type { Bulto } from './modelos';

export interface Mando {
  /** Gira el pedestal, en radianes. Devuelve si el 3D ya estaba listo. */
  rodear: (angulo: number, alPasar?: boolean) => boolean;
}

export interface PeanaProps {
  bulto: Bulto;
  /** Lo que ocupan en la pantalla. */
  escultura: { ancho: number; alto: number };
  pedestal: { ancho: number; alto: number };
  mando?: Ref<Mando>;
}

/** En la app instalada todavía no hay 3D: `bultoDe` no devuelve ninguno. */
export const PeanaBulto = (_: PeanaProps) => null;
