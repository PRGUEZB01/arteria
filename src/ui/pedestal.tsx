import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useIdentificador } from './identificador';
import { color, letra, TOPE_LETRA } from './tema';

interface Props {
  ancho: number;
  alto: number;
  /** Sin título no se dibuja la placa. */
  titulo?: string;
  detalle: string;
}

/** Pedestal de nogal con placa de latón para las esculturas. */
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
        <Rect
          x={vuelo + 9}
          y={tapa + 14}
          width={w - vuelo * 2 - 18}
          height={Math.max(0, h - tapa - base - 24)}
          fill="none"
          stroke="#1f1108"
          strokeWidth={1.5}
        />
        <Rect width={w} height={tapa} fill="#7a4e2d" />
        <Rect width={w} height={3} fill="#a87647" />
        <Rect y={tapa - 2} width={w} height={2} fill={color.oro} />
        <Rect x={3} y={h - base} width={w - 6} height={base} fill="#4a2b17" />
        <Rect x={3} y={h - base} width={w - 6} height={2} fill="#8a5c36" />
      </Svg>
      {titulo && (
        <View style={[estilos.zona, { top: tapa + 14, bottom: base + 10, left: vuelo + 9, right: vuelo + 9 }]}>
          <View style={estilos.placa}>
            <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.titulo} numberOfLines={2}>
              {titulo}
            </Text>
            <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.detalle}>
              {detalle}
            </Text>
            <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.leer}>
              Leer la ficha
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  zona: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  placa: {
    maxWidth: '94%',
    backgroundColor: '#d3b170',
    borderWidth: 1,
    borderColor: '#8a6930',
    paddingHorizontal: 12,
    paddingVertical: 6,
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.5)',
  },
  titulo: { fontFamily: letra.titulo, fontSize: 17, lineHeight: 19, color: color.tinta, textAlign: 'center' },
  leer: { fontFamily: letra.textoFuerte, fontSize: 13, lineHeight: 17, color: '#5a3209', textAlign: 'center' },
  detalle: { fontFamily: letra.texto, fontSize: 13, lineHeight: 17, color: '#3b2a12', textAlign: 'center' },
});
