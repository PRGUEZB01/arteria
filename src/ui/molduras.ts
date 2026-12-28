import { Asset } from 'expo-asset';
import { Platform, type ViewStyle } from 'react-native';

import type { ModeloMarco } from '@/data/tipos';

/**
 * Molduras talladas por `scripts/marcos.py`. Cada dibujo tiene las cuatro esquinas y, entre ellas, un trozo que se repite
 * un número entero de veces: así el marco se ajusta a cualquier obra sin estirar los adornos.
 */
const GRUESO = 108;
const DIBUJOS: Record<ModeloMarco | 'filete', { dibujo: number; esquina: number }> = {
  rosetas: { dibujo: require('@/assets/ambiente/marcos/rosetas.webp'), esquina: 155 },
  gallones: { dibujo: require('@/assets/ambiente/marcos/gallones.webp'), esquina: 139 },
  acanto: { dibujo: require('@/assets/ambiente/marcos/acanto.webp'), esquina: 192 },
  laurel: { dibujo: require('@/assets/ambiente/marcos/laurel.webp'), esquina: 194 },
  flamenco: { dibujo: require('@/assets/ambiente/marcos/flamenco.webp'), esquina: 130 },
  estrias: { dibujo: require('@/assets/ambiente/marcos/estrias.webp'), esquina: 156 },
  filete: { dibujo: require('@/assets/ambiente/marcos/filete.webp'), esquina: 135 },
};
const EN_WEB = Platform.OS === 'web';
const direccion = (m: keyof typeof DIBUJOS) => Asset.fromModule(DIBUJOS[m].dibujo).uri;

/** Borde tallado de `g` puntos. Solo en el navegador: React Native no sabe repetir un dibujo por el borde. */
export function moldura(modelo: keyof typeof DIBUJOS, g: number): ViewStyle | null {
  if (!EN_WEB) return null;
  const { esquina } = DIBUJOS[modelo];
  return {
    borderWidth: g,
    borderStyle: 'solid',
    borderColor: '#a37423',
    borderImageSource: `url("${direccion(modelo)}")`,
    borderImageSlice: `${esquina}`,
    borderImageWidth: `${(g * esquina) / GRUESO}px`,
    borderImageRepeat: 'round',
  } as ViewStyle;
}

/** Pedestal tallado por `scripts/sala.py`: las molduras no se deforman y el frente se estira. */
export const PEDESTAL: ViewStyle | null = EN_WEB
  ? ({
      borderWidth: 1,
      borderStyle: 'solid',
      borderColor: 'transparent',
      borderImageSource: `url("${Asset.fromModule(require('@/assets/ambiente/pedestal.webp')).uri}")`,
      borderImageSlice: '96 84 120 84 fill',
      borderImageWidth: '32px 28px 40px 28px',
      borderImageRepeat: 'stretch',
    } as ViewStyle)
  : null;

/** Se piden al abrir para que ningún cuadro aparezca sin su marco. */
if (EN_WEB && typeof window !== 'undefined')
  for (const m of Object.keys(DIBUJOS) as (keyof typeof DIBUJOS)[]) new window.Image().src = direccion(m);
