import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { Textura } from './textura';

interface Props {
  /** Centro del foco. */
  x: number;
  alto: number;
  centroY: number;
  anchoObra: number;
  altoObra: number;
  /** Altura a la que empieza el suelo, para dejar en él el reflejo. */
  sueloY?: number;
  /** Envuelve cada luz, para que cada una se encienda y se apague por su cuenta. */
  capa?: (luz: ReactNode, style: ViewStyle, clave: string) => ReactNode;
}

const sinCapa = (luz: ReactNode, style: ViewStyle, clave: string) => (
  <View key={clave} style={style}>
    {luz}
  </View>
);

/** Foco del techo y la luz que deja en la pared, siempre por detrás de la obra. */
export function Foco({ x, alto, centroY, anchoObra, altoObra, sueloY, capa = sinCapa }: Props) {
  const zona = (cx: number, cy: number, rx: number, ry: number): ViewStyle => ({
    position: 'absolute',
    left: Math.round(cx - rx),
    top: Math.round(cy - ry),
    width: Math.round(rx * 2),
    height: Math.round(ry * 2),
  });
  const rx = Math.min(anchoObra * 1.02, 650);
  const suelo = sueloY === undefined ? 0 : alto - sueloY;
  return (
    <View style={estilos.todo}>
      {capa(<Textura fuente={require('@/assets/ambiente/luz-halo.png')} />, zona(x, centroY - altoObra * 0.06, rx, altoObra * 0.95), 'halo')}
      {capa(
        <Textura fuente={require('@/assets/ambiente/luz-cono.png')} />,
        zona(x, (30 + centroY) / 2, anchoObra * 0.66, (centroY - 30) / 2),
        'cono',
      )}
      {sueloY !== undefined &&
        capa(<Textura fuente={require('@/assets/ambiente/luz-suelo.png')} />, zona(x, sueloY + suelo * 0.42, rx * 0.95, suelo * 0.4), 'suelo')}
      <Svg width={24} height={26} viewBox="-12 -2 24 28" style={{ position: 'absolute', left: x - 12, top: 6 }}>
        <Path d="M-2 -2H2V7H-2Z" fill="#0a0f18" />
        <Path d="M-8 6H8L11 22H-11Z" fill="#0f1622" />
        <Path d="M-8 6H-3L-5 22H-11Z" fill="#2a3950" />
        <Ellipse cx={0} cy={22} rx={11} ry={3} fill="#fff3d2" />
      </Svg>
    </View>
  );
}

/** Carril del techo del que cuelgan los focos. */
export const Carril = () => <View style={estilos.carril} />;

const estilos = StyleSheet.create({
  todo: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  carril: { position: 'absolute', left: 0, right: 0, top: 4, height: 4, backgroundColor: '#0a0f18' },
});
