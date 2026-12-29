import { Asset } from 'expo-asset';
import { Platform, type ViewStyle } from 'react-native';

import type { ModeloMarco } from '@/data/tipos';

import PINTADOS from './marcos-pintados.json';

/**
 * Molduras talladas por `scripts/marcos.py`. Cada dibujo tiene las cuatro esquinas y, entre ellas, un trozo que se repite
 * un número entero de veces: así el marco se ajusta a cualquier obra sin estirar los adornos.
 */
const GRUESO = 108;
type Pintado = keyof typeof PINTADOS;
const DIBUJOS: Record<Exclude<ModeloMarco, 'moderno' | Pintado> | 'filete', { dibujo: number; esquina: number }> = {
  rosetas: { dibujo: require('@/assets/ambiente/marcos/rosetas.webp'), esquina: 155 },
  gallones: { dibujo: require('@/assets/ambiente/marcos/gallones.webp'), esquina: 139 },
  acanto: { dibujo: require('@/assets/ambiente/marcos/acanto.webp'), esquina: 192 },
  laurel: { dibujo: require('@/assets/ambiente/marcos/laurel.webp'), esquina: 194 },
  flamenco: { dibujo: require('@/assets/ambiente/marcos/flamenco.webp'), esquina: 130 },
  estrias: { dibujo: require('@/assets/ambiente/marcos/estrias.webp'), esquina: 156 },
  gotico: { dibujo: require('@/assets/ambiente/marcos/gotico.webp'), esquina: 162 },
  cueros: { dibujo: require('@/assets/ambiente/marcos/cueros.webp'), esquina: 186 },
  placas: { dibujo: require('@/assets/ambiente/marcos/placas.webp'), esquina: 179 },
  rocalla: { dibujo: require('@/assets/ambiente/marcos/rocalla.webp'), esquina: 210 },
  palmetas: { dibujo: require('@/assets/ambiente/marcos/palmetas.webp'), esquina: 194 },
  canas: { dibujo: require('@/assets/ambiente/marcos/canas.webp'), esquina: 140 },
  liso: { dibujo: require('@/assets/ambiente/marcos/liso.webp'), esquina: 135 },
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

/**
 * Marcos pintados, preparados por `scripts/marcos_pintados.py`. También se repiten por el borde, pero algunos llevan además un
 * adorno suelto en medio de cada lado (`h` arriba, `b` abajo si es otro, `v` a los lados), y sus tallas asoman por fuera.
 */
const DIBUJOS_PINTADOS: Record<Pintado, { marco: number; h?: number; b?: number; v?: number }> = {
  negro: { marco: require('@/assets/ambiente/marcos/negro.webp') },
  filetes: { marco: require('@/assets/ambiente/marcos/filetes.webp') },
  nogal: {
    marco: require('@/assets/ambiente/marcos/nogal.webp'),
    h: require('@/assets/ambiente/marcos/nogal-h.webp'),
    b: require('@/assets/ambiente/marcos/nogal-b.webp'),
    v: require('@/assets/ambiente/marcos/nogal-v.webp'),
  },
  retablo: {
    marco: require('@/assets/ambiente/marcos/retablo.webp'),
    h: require('@/assets/ambiente/marcos/retablo-h.webp'),
    v: require('@/assets/ambiente/marcos/retablo-v.webp'),
  },
  estofado: { marco: require('@/assets/ambiente/marcos/estofado.webp') },
  recortes: { marco: require('@/assets/ambiente/marcos/recortes.webp') },
  traceria: { marco: require('@/assets/ambiente/marcos/traceria.webp') },
  marmol: { marco: require('@/assets/ambiente/marcos/marmol.webp') },
  arabesco: { marco: require('@/assets/ambiente/marcos/arabesco.webp') },
  grutesco: { marco: require('@/assets/ambiente/marcos/grutesco.webp') },
};
const GRUESO_PINTADO = 120;

export interface Adorno {
  dibujo: number;
  estilo: ViewStyle;
}
interface MarcoPintado {
  borde: ViewStyle;
  /** Lo que se mete la moldura respecto a las tallas de las esquinas: desde ahí cae la sombra. */
  mete: number;
  adornos: Adorno[];
}

/** Lo que hace falta para dibujar un marco pintado alrededor de un hueco de `w` por `h`, o nada si el modelo no lo es. */
export function pintado(modelo: ModeloMarco, w: number, h: number, g: number): MarcoPintado | null {
  if (!EN_WEB || !(modelo in DIBUJOS_PINTADOS)) return null;
  const nombre = modelo as Pintado;
  const dibujos = DIBUJOS_PINTADOS[nombre];
  const { esquina, vuelo, mete, centro_h, centro_v } = PINTADOS[nombre] as {
    esquina: [number, number];
    vuelo: number;
    mete: number;
    centro_h?: [number, number];
    centro_v?: [number, number];
  };
  const k = g / GRUESO_PINTADO;
  const fuera = g + vuelo * k;
  const adornos: Adorno[] = [];
  /** Un adorno con su centro en (cx, cy), contado desde el hueco. En un lado corto no cabe entre las esquinas, y no se pone. */
  const poner = (dibujo: number | undefined, [largo, alto]: [number, number], cx: number, cy: number, transform: string, lado: number, esq: number) => {
    if (!dibujo || lado + 2 * (fuera - esq * k) < largo * k * 0.9) return;
    adornos.push({
      dibujo,
      estilo: { position: 'absolute', left: cx - (largo * k) / 2, top: cy - (alto * k) / 2, width: largo * k, height: alto * k, transform },
    });
  };
  if (centro_h) {
    const lejos = fuera - (centro_h[1] * k) / 2;
    poner(dibujos.h, centro_h, w / 2, -lejos, 'none', w, esquina[0]);
    poner(dibujos.b ?? dibujos.h, centro_h, w / 2, h + lejos, dibujos.b ? 'none' : 'scaleY(-1)', w, esquina[0]);
  }
  if (centro_v) {
    const lejos = fuera - (centro_v[1] * k) / 2;
    poner(dibujos.v, centro_v, -lejos, h / 2, 'rotate(-90deg)', h, esquina[1]);
    poner(dibujos.v, centro_v, w + lejos, h / 2, 'rotate(90deg)', h, esquina[1]);
  }
  return {
    borde: {
      borderWidth: g,
      borderStyle: 'solid',
      borderColor: '#3d2a12',
      borderImageSource: `url("${Asset.fromModule(dibujos.marco).uri}")`,
      borderImageSlice: `${esquina[1]} ${esquina[0]}`,
      borderImageWidth: `${esquina[1] * k}px ${esquina[0] * k}px`,
      borderImageOutset: `${vuelo * k}px`,
      borderImageRepeat: 'round',
    } as ViewStyle,
    mete: mete * g,
    adornos,
  };
}

/** Se piden al abrir para que ningún cuadro aparezca sin su marco. Los pintados, que pesan más, cuando ya se ve el inicio. */
if (EN_WEB && typeof window !== 'undefined') {
  const pedir = (dibujo: number) => (new window.Image().src = Asset.fromModule(dibujo).uri);
  Object.values(DIBUJOS).forEach(({ dibujo }) => pedir(dibujo));
  const luego = () => setTimeout(() => Object.values(DIBUJOS_PINTADOS).forEach((d) => Object.values(d).forEach((n) => pedir(n))), 600);
  if (document.readyState === 'complete') luego();
  else window.addEventListener('load', luego, { once: true });
}
