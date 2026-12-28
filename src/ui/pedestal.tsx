import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Cartela } from './cartela';
import { useIdentificador } from './identificador';
import { color } from './tema';

interface Props {
  ancho: number;
  alto: number;
  /** Sin título, el pedestal va liso. */
  titulo?: string;
  detalle: string;
}

/** Pedestal de nogal para las esculturas, con su cartela enmarcada en el frente. */
export function Pedestal({ ancho: w, alto: h, titulo, detalle }: Props) {
  const id = useIdentificador();
  const vuelo = 12;
  const tapa = 14;
  const base = 16;
  return (
    <View style={{ width: w, height: h }}>
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#6b4326" />
            <Stop offset="1" stopColor="#341d10" />
          </LinearGradient>
        </Defs>
        <Rect x={vuelo} y={tapa} width={w - vuelo * 2} height={h - tapa - base} fill={`url(#${id})`} />
        <Rect x={vuelo} y={tapa} width={w - vuelo * 2} height={6} fill="#1a0e07" fillOpacity={0.6} />
        <Rect width={w} height={tapa} fill="#7a4e2d" />
        <Rect width={w} height={3} fill="#a87647" />
        <Rect y={tapa - 2} width={w} height={2} fill={color.oro} />
        <Rect x={3} y={h - base} width={w - 6} height={base} fill="#4a2b17" />
        <Rect x={3} y={h - base} width={w - 6} height={2} fill="#8a5c36" />
      </Svg>
      {titulo && (
        <View style={[estilos.zona, { top: tapa, bottom: base }]}>
          <Cartela titulo={titulo} detalle={detalle} ancho={Math.min(300, w - (w < 420 ? 84 : 60))} />
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  zona: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
});
