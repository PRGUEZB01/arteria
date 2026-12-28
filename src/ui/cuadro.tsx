import type { Pieza } from '@/data/tipos';

import { Foto } from './foto';
import { Marco } from './marco';

interface Props {
  pieza: Pieza;
  ancho: number;
  alto: number;
  grosor: number;
  grande?: boolean;
}

/** Una pieza entera con su marco. */
export function Cuadro({ pieza, ancho, alto, grosor: g, grande }: Props) {
  const w = Math.round(Math.min(ancho - g * 2, (alto - g * 2) * pieza.proporcion));
  const h = Math.round(w / pieza.proporcion);
  return (
    <Marco ancho={w} alto={h} grosor={g} modelo={pieza.marco}>
      <Foto pieza={pieza} ancho={w} alto={h} grande={grande} />
    </Marco>
  );
}
