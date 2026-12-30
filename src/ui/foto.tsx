import { Image } from 'expo-image';
import { PixelRatio, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';

import type { Pieza } from '@/data/tipos';

import { color } from './tema';

interface Props {
  pieza: Pieza;
  ancho: number;
  alto: number;
  /** Foto con detalle para verla en su sala o en su ficha. */
  grande?: boolean;
  /** En una sala, si es la que se está mirando: se pide antes que las de al lado. */
  primero?: boolean;
}

/** Medidas de las fotos reducidas (`scripts/miniaturas.py`). Se usa la más pequeña que se vea nítida. */
const MEDIDAS = { deSala: [760, 1040], mediana: [1100, 1500] } as const;
const DENSIDAD = Math.min(2, PixelRatio.get());

/** Tapa solo las esquinas en blanco de la foto de una tabla acabada en arco: la pintura se ve completa. */
export function Arco({ medidas: [izquierda, arranque, derecha, abajo, radio], ancho: w, alto: h }: { medidas: number[]; ancho: number; alto: number }) {
  const r = radio * w;
  const contorno = `M${izquierda * w} ${abajo * h}V${arranque * h}A${r} ${r} 0 0 1 ${derecha * w} ${arranque * h}V${abajo * h}Z`;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Path fillRule="evenodd" fill="#2b1a0d" d={`M-1 -1H${w + 1}V${h + 1}H-1Z${contorno}`} />
      <Path d={contorno} fill="none" stroke={color.oro} strokeWidth={Math.max(1.5, w * 0.008)} />
    </Svg>
  );
}

const cabe = ([ancho, alto]: readonly [number, number], w: number, h: number) => w * DENSIDAD <= ancho && h * DENSIDAD <= alto;
/** La foto más pequeña que se ve nítida a ese tamaño. */
export const fotoPara = (pieza: Pieza, w: number, h: number) =>
  cabe(MEDIDAS.deSala, w, h) ? pieza.deSala : cabe(MEDIDAS.mediana, w, h) ? pieza.mediana : pieza.fuente;

/** Miniaturas que ya han llegado: solo ellas se aprovechan mientras se espera la grande. Pedirlas a propósito la retrasaría. */
const llegadas = new Set<number>();
/** La obra borrosa, dibujada con los datos que ya trae la app: así el marco nunca se ve negro. */
const borrosa = (previa?: string) =>
  Platform.OS === 'web' && previa ? ({ backgroundImage: `url(data:image/webp;base64,${previa})`, backgroundSize: '100% 100%' } as ViewStyle) : null;

/** Fotografía entera de una pieza. Las pinturas ovaladas o acabadas en arco llevan su paspartú. */
export function Foto({ pieza, ancho: w, alto: h, grande, primero }: Props) {
  const [cx, cy, rx, ry] = (Array.isArray(pieza.ovalo) ? pieza.ovalo : [0.5, 0.5, 0.5, 0.5]).map(
    (v, i) => v * (i % 2 ? h : w) - (i > 1 ? 1 : 0),
  );
  const conMiniatura = grande && (Platform.OS !== 'web' || llegadas.has(pieza.miniatura));
  return (
    <>
      <View style={[StyleSheet.absoluteFill, borrosa(pieza.previa)]} />
      <Image
        source={grande ? fotoPara(pieza, w, h) : pieza.miniatura}
        placeholder={conMiniatura ? pieza.miniatura : undefined}
        priority={primero === undefined ? 'normal' : primero ? 'high' : 'low'}
        onLoad={grande ? undefined : () => llegadas.add(pieza.miniatura)}
        placeholderContentFit="contain"
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        // En una sala, las de al lado aparecen sin fundido: hacía repintar su pared varias veces justo mientras se pasa.
        transition={primero === false ? 0 : grande ? 300 : 200}
        accessible={false}
        // Lo que se ve lo dicen el título y el autor, que siempre van al lado.
        accessibilityLabel=""
      />
      {pieza.ovalo && (
        // Tapa solo las esquinas en blanco de la foto: la pintura es ovalada y se ve completa.
        <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
          <Path
            fillRule="evenodd"
            fill="#2b1a0d"
            d={`M-1 -1H${w + 1}V${h + 1}H-1ZM${cx} ${cy - ry}A${rx} ${ry} 0 1 0 ${cx} ${cy + ry}A${rx} ${ry} 0 1 0 ${cx} ${cy - ry}Z`}
          />
          <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={color.oro} strokeWidth={Math.max(1.5, w * 0.008)} />
        </Svg>
      )}
      {pieza.arco && <Arco medidas={pieza.arco} ancho={w} alto={h} />}
    </>
  );
}
