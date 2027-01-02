import type { ComponentProps } from 'react';

import { Foco } from '@/ui/foco';

import type { LuzDeObra, SitioObjeto } from './luces';

export interface LuzPropiaProps extends ComponentProps<typeof Foco> {
  luz: LuzDeObra;
  objeto?: SitioObjeto;
  /** Ancho de la pared. Si no se dice, el cuadro está en el centro. */
  ancho?: number;
}

/** En la app instalada, estas obras llevan el foco de siempre: React Native no tiene lienzo donde pintar las demás luces. */
export const LuzPropia = ({ luz: _, objeto: __, ancho: ___, ...foco }: LuzPropiaProps) => <Foco {...foco} />;
