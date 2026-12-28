import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useIdentificador } from './identificador';
import { color } from './tema';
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

/** Medidas del proyector y altura a la que queda su lente. */
const LAMPARA = { ancho: 48, alto: 54, lente: 47 };

/** Proyector de museo: soporte de latón, cuerpo negro torneado con aletas, aro dorado y lente encendida. */
function Lampara({ x, escala }: { x: number; escala: number }) {
  const id = useIdentificador();
  const metal = (n: string, tonos: string[]) => (
    <LinearGradient id={id + n} x1="0" y1="0" x2="1" y2="0">
      {tonos.map((t, i) => (
        <Stop key={i} offset={i / (tonos.length - 1)} stopColor={t} />
      ))}
    </LinearGradient>
  );
  const w = LAMPARA.ancho * escala;
  return (
    <View style={{ position: 'absolute', left: x - w / 2, top: 0 }}>
      <Svg width={w} height={LAMPARA.alto * escala} viewBox={`-24 0 ${LAMPARA.ancho} ${LAMPARA.alto}`}>
        <Defs>
          {metal('n', ['#04060a', '#1b222d', '#5c6675', '#2a323e', '#10151d', '#04060a'])}
          {metal('o', ['#4d3714', '#b98f45', '#fff0c4', '#c29a52', '#80602a', '#3b2a0f'])}
          <RadialGradient id={`${id}l`} cx="50%" cy="42%" r="60%">
            <Stop offset="0" stopColor="#ffffff" />
            <Stop offset="0.45" stopColor="#fff1cc" />
            <Stop offset="1" stopColor="#ffc665" />
          </RadialGradient>
        </Defs>
        {/* Florón del techo y tija */}
        <Path d="M-11 0H11V2.4C11 5 7 6 3.4 6.2H-3.4C-7 6 -11 5 -11 2.4Z" fill={`url(#${id}o)`} />
        <Rect x={-1.8} y={6} width={3.6} height={9} fill={`url(#${id}o)`} />
        {/* Horquilla que sujeta el cuerpo */}
        <Path d="M-15.5 27V19.5C-15.5 16 -13 14.6 -9.5 14.6H9.5C13 14.6 15.5 16 15.5 19.5V27" fill="none" stroke="#0b0f16" strokeWidth={3.4} />
        <Path d="M-15.5 26V19.5C-15.5 16 -13 14.6 -9.5 14.6H9.5" fill="none" stroke="#475061" strokeWidth={0.9} />
        {/* Cuerpo con aletas */}
        <Path d="M-9.6 18.4C-9.6 17.4 -8.8 16.8 -7.6 16.8H7.6C8.8 16.8 9.6 17.4 9.6 18.4V23H-9.6Z" fill={`url(#${id}n)`} />
        <Path d="M-9.6 19.2H9.6M-9.6 21.4H9.6" stroke="#04060a" strokeWidth={0.9} />
        <Path d="M-10.6 23H10.6C11.8 23 12.4 23.8 12.5 25L14 41H-14L-12.5 25C-12.4 23.8 -11.8 23 -10.6 23Z" fill={`url(#${id}n)`} />
        <Ellipse cx={-15.2} cy={27} rx={2.3} ry={2.7} fill={`url(#${id}o)`} />
        <Ellipse cx={15.2} cy={27} rx={2.3} ry={2.7} fill={`url(#${id}o)`} />
        {/* Aro dorado y lente */}
        <Path d="M-15 40.4C-15 39.6 -14.4 39.2 -13.6 39.2H13.6C14.4 39.2 15 39.6 15 40.4L15.8 46.6H-15.8Z" fill={`url(#${id}o)`} />
        <Path d="M-15.2 42.4H15.2" stroke="#4d3714" strokeWidth={0.7} strokeOpacity={0.7} />
        <Ellipse cx={0} cy={46.8} rx={15.8} ry={4.4} fill="#4d3714" />
        <Ellipse cx={0} cy={47} rx={14.2} ry={3.5} fill={`url(#${id}l)`} />
      </Svg>
    </View>
  );
}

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
  // Con poca altura, el proyector se encoge para no tocar el marco.
  const escala = Math.max(0.5, Math.min(1.12, (centroY - altoObra / 2 - 6) / LAMPARA.alto));
  const lente = LAMPARA.lente * escala;
  return (
    <View style={estilos.todo}>
      {capa(<Textura fuente={require('@/assets/ambiente/luz-halo.png')} />, zona(x, centroY - altoObra * 0.06, rx, altoObra * 0.95), 'halo')}
      {capa(
        <Textura fuente={require('@/assets/ambiente/luz-cono.png')} />,
        zona(x, (lente + centroY) / 2, Math.min(anchoObra * 0.72, 420), (centroY - lente) / 2),
        'haz',
      )}
      {sueloY !== undefined &&
        capa(<Textura fuente={require('@/assets/ambiente/luz-suelo.png')} />, zona(x, sueloY + suelo * 0.42, rx * 0.95, suelo * 0.4), 'suelo')}
      <Lampara x={x} escala={escala} />
      {capa(<Textura fuente={require('@/assets/ambiente/luz-lente.png')} />, zona(x, lente + 2, 38 * escala, 20 * escala), 'lente')}
    </View>
  );
}

/** Carril del techo del que cuelgan los focos. */
export const Carril = () => <View style={estilos.carril} />;

const estilos = StyleSheet.create({
  todo: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  carril: { position: 'absolute', left: 0, right: 0, top: 0, height: 3, backgroundColor: color.nogalOscuro, borderBottomWidth: 1, borderBottomColor: color.bronce },
});
