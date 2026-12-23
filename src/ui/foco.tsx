import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useIdentificador } from './identificador';
import { color } from './tema';

interface Props {
  /** Centro del foco y medidas del dibujo, que puede salirse de su tramo. */
  x: number;
  ancho: number;
  alto: number;
  centroY: number;
  anchoObra: number;
  altoObra: number;
  /** Altura a la que empieza el suelo, para dejar en él el reflejo. */
  sueloY?: number;
}

/** Foco del techo y la luz que deja en la pared, siempre por detrás de la obra. */
export function Foco({ x, ancho, alto, centroY, anchoObra, altoObra, sueloY }: Props) {
  const id = useIdentificador();
  const cx = ancho / 2;
  const rx = Math.min(anchoObra * 1.02, cx);
  const ry = altoObra * 0.95;
  const fin = centroY;
  const conos = [0.66, 0.56, 0.45];

  return (
    <Svg width={ancho} height={alto} style={{ position: 'absolute', left: x - cx, top: 0 }}>
      <Defs>
        <RadialGradient id={`${id}h`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color.luz} stopOpacity={0.8} />
          <Stop offset="0.45" stopColor="#c9c7b6" stopOpacity={0.6} />
          <Stop offset="0.7" stopColor={color.paredIluminada} stopOpacity={0.32} />
          <Stop offset="1" stopColor={color.paredIluminada} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={`${id}s`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color.luz} stopOpacity={0.3} />
          <Stop offset="1" stopColor={color.luz} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color.luz} stopOpacity={0.2} />
          <Stop offset="0.5" stopColor={color.luz} stopOpacity={0.09} />
          <Stop offset="1" stopColor={color.luz} stopOpacity={0.02} />
        </LinearGradient>
      </Defs>
      <Ellipse cx={cx} cy={centroY - altoObra * 0.06} rx={rx} ry={ry} fill={`url(#${id}h)`} />
      {conos.map((k) => (
        <Polygon
          key={k}
          points={`${cx - 8},30 ${cx + 8},30 ${cx + anchoObra * k},${fin} ${cx - anchoObra * k},${fin}`}
          fill={`url(#${id}r)`}
        />
      ))}
      {sueloY !== undefined && (
        <Ellipse cx={cx} cy={sueloY + (alto - sueloY) * 0.42} rx={rx * 0.95} ry={(alto - sueloY) * 0.4} fill={`url(#${id}s)`} />
      )}
      <G transform={`translate(${cx} 8)`}>
        <Rect x={-2} y={-2} width={4} height={9} fill="#0a0f18" />
        <Path d="M-8 6H8L11 22H-11Z" fill="#0f1622" />
        <Path d="M-8 6H-3L-5 22H-11Z" fill="#2a3950" />
        <Ellipse cx={0} cy={22} rx={11} ry={3} fill="#fff3d2" />
      </G>
    </Svg>
  );
}

/** Carril del techo del que cuelgan los focos. */
export const Carril = () => <View style={estilos.carril} />;

const estilos = StyleSheet.create({
  carril: { position: 'absolute', left: 0, right: 0, top: 4, height: 4, backgroundColor: '#0a0f18' },
});
