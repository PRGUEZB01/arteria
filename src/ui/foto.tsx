import { Image } from 'expo-image';
import { PixelRatio, StyleSheet } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';

import type { Pieza } from '@/data/tipos';

import { color } from './tema';

interface Props {
  pieza: Pieza;
  ancho: number;
  alto: number;
  /** Foto con detalle para verla en su sala o en su ficha. Mientras llega se ve la pequeña: nunca hay un hueco vacío. */
  grande?: boolean;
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

/** Fotografía entera de una pieza. Las pinturas ovaladas o acabadas en arco llevan su paspartú. */
export function Foto({ pieza, ancho: w, alto: h, grande }: Props) {
  const [cx, cy, rx, ry] = (Array.isArray(pieza.ovalo) ? pieza.ovalo : [0.5, 0.5, 0.5, 0.5]).map(
    (v, i) => v * (i % 2 ? h : w) - (i > 1 ? 1 : 0),
  );
  const cabe = ([ancho, alto]: readonly [number, number]) => w * DENSIDAD <= ancho && h * DENSIDAD <= alto;
  const detallada = cabe(MEDIDAS.deSala) ? pieza.deSala : cabe(MEDIDAS.mediana) ? pieza.mediana : pieza.fuente;
  return (
    <>
      <Image
        source={grande ? detallada : pieza.miniatura}
        placeholder={grande ? pieza.miniatura : undefined}
        placeholderContentFit="contain"
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        transition={grande ? 300 : 200}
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
