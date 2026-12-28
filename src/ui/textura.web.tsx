import { Asset } from 'expo-asset';
import type { CSSProperties } from 'react';

import type { TexturaProps } from './textura';

const LLENA: CSSProperties = { display: 'block', width: '100%', height: '100%', pointerEvents: 'none', userSelect: 'none' };

/** Con una imagen suelta, el navegador guarda el dibujo a su tamaño, no al de la pantalla. */
export const Textura = ({ fuente }: TexturaProps) => (
  <img src={Asset.fromModule(fuente).uri} alt="" draggable={false} style={LLENA} />
);
