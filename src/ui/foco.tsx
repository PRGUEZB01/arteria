import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useIdentificador } from './identificador';
import { Luz } from './luz';
import { color } from './tema';

interface Props {
  /** Centro del foco. */
  x: number;
  alto: number;
  centroY: number;
  anchoObra: number;
  altoObra: number;
  /** Altura a la que empieza el suelo, para dejar en él el reflejo. */
  sueloY?: number;
  /** Tamaño del proyector. Si no se dice, el que cabe encima de la obra. */
  escala?: number;
  /** Envuelve la luz, para que se encienda y se apague al pasar. */
  capa?: (luz: ReactNode, style: ViewStyle, clave: string) => ReactNode;
}

export const sinCapa = (luz: ReactNode, style: ViewStyle, clave: string) => (
  <View key={clave} style={style}>
    {luz}
  </View>
);

/** Medidas del proyector y altura a la que queda su lente. */
export const LAMPARA = { ancho: 48, alto: 54, lente: 47 };

/** Del techo, el florón y la tija de latón. De ahí cuelgan los proyectores y, donde no hay ninguno, el soporte de la tabla del bar. */
const FLORON = 'M-11 0H11V2.4C11 5 7 6 3.4 6.2H-3.4C-7 6 -11 5 -11 2.4Z';
const ORO = ['#4d3714', '#b98f45', '#fff0c4', '#c29a52', '#80602a', '#3b2a0f'];
const metal = (id: string, tonos: string[]) => (
  <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
    {tonos.map((t, i) => (
      <Stop key={i} offset={i / (tonos.length - 1)} stopColor={t} />
    ))}
  </LinearGradient>
);

/** Soporte de latón que baja del techo con dos anillas, a la misma altura que los tornillos del proyector: de ellas cuelgan unas cadenas. */
export function Soporte({ x, escala }: { x: number; escala: number }) {
  const id = useIdentificador();
  const w = LAMPARA.ancho * escala;
  return (
    <View style={{ position: 'absolute', left: x - w / 2, top: 0, pointerEvents: 'none' }}>
      <Svg width={w} height={34 * escala} viewBox={`${-LAMPARA.ancho / 2} 0 ${LAMPARA.ancho} 34`}>
        <Defs>{metal(`${id}o`, ORO)}</Defs>
        <Path d={FLORON} fill={`url(#${id}o)`} />
        <Rect x={-2} y={6} width={4} height={10} fill={`url(#${id}o)`} />
        <Path d="M-17.5 20.6C-17.5 18.4 -16.6 17.6 -14.6 17.4L-4.4 15.6H4.4L14.6 17.4C16.6 17.6 17.5 18.4 17.5 20.6C17.5 22.2 16.6 22.8 15.2 22.8C13.8 22.8 13 22.2 12.6 21.2L4 20.4H-4L-12.6 21.2C-13 22.2 -13.8 22.8 -15.2 22.8C-16.6 22.8 -17.5 22.2 -17.5 20.6Z" fill={`url(#${id}o)`} />
        <Path d="M-14.6 18.1L-4.4 16.4H4.4L14.6 18.1" fill="none" stroke="#fff0c4" strokeWidth={0.8} strokeOpacity={0.75} />
        {[-15.2, 15.2].map((a) => (
          <Ellipse key={a} cx={a} cy={25.6} rx={2.5} ry={3.1} fill="none" stroke={`url(#${id}o)`} strokeWidth={1.7} />
        ))}
      </Svg>
    </View>
  );
}

/** Proyector de museo: soporte de latón, cuerpo negro torneado con aletas, aro dorado y lente encendida. */
export function Lampara({ x, escala, gira = 0 }: { x: number; escala: number; /** Grados que se inclina hacia un lado. */ gira?: number }) {
  const id = useIdentificador();
  // Inclinado ocupa más sitio a los lados.
  const caja = gira ? LAMPARA.ancho * 1.7 : LAMPARA.ancho;
  const w = caja * escala;
  return (
    <View style={{ position: 'absolute', left: x - w / 2, top: 0 }}>
      <Svg width={w} height={LAMPARA.alto * escala} viewBox={`${-caja / 2} 0 ${caja} ${LAMPARA.alto}`}>
        <Defs>
          {metal(`${id}n`, ['#04060a', '#1b222d', '#5c6675', '#2a323e', '#10151d', '#04060a'])}
          {metal(`${id}o`, ORO)}
          <RadialGradient id={`${id}l`} cx="50%" cy="42%" r="60%">
            <Stop offset="0" stopColor="#ffffff" />
            <Stop offset="0.45" stopColor="#fff1cc" />
            <Stop offset="1" stopColor="#ffc665" />
          </RadialGradient>
        </Defs>
        {/* Florón del techo y tija */}
        <Path d={FLORON} fill={`url(#${id}o)`} />
        <Rect x={-1.8} y={6} width={3.6} height={9} fill={`url(#${id}o)`} />
        <G transform={`rotate(${gira} 0 15)`}>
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
        </G>
      </Svg>
    </View>
  );
}

/** Con el móvil en horizontal, el tamaño de los focos del inicio y de la tabla del bar: el mismo en todas las paradas. */
export const focoTumbado = (altoPared: number) => Math.max(0.5, Math.min(0.76, altoPared / 515));
/** Tamaño del proyector. Con poca altura se encoge, para no tocar el marco. */
export const escalaFoco = (centroY: number, altoObra: number) => Math.max(0.5, Math.min(1.12, (centroY - altoObra / 2 - 6) / LAMPARA.alto));

/** Foco del techo y la luz que deja en la pared y en el suelo, siempre por detrás de la obra. */
export function Foco({ x, alto, centroY, anchoObra, altoObra, sueloY, escala = escalaFoco(centroY, altoObra), capa = sinCapa }: Props) {
  const rx = Math.min(anchoObra * 1.02, 650);
  const suelo = sueloY === undefined ? 0 : alto - sueloY;
  const lente = LAMPARA.lente * escala;
  // Todo se coloca dentro de una caja que va de donde empieza la luz a donde acaba.
  const arriba = Math.min(0, Math.floor(centroY - altoObra * 1.01));
  const izquierda = Math.round(x - rx);
  const ancho = Math.round(rx * 2);
  const fondo = Math.ceil(sueloY === undefined ? centroY + altoObra * 0.89 : Math.max(sueloY + suelo * 0.82, centroY + altoObra * 0.89));
  const mancha = (dibujo: number, cy: number, mx: number, my: number) => ({ dibujo, x: rx - mx, y: cy - my - arriba, ancho: mx * 2, alto: my * 2 });
  const manchas = [
    mancha(require('@/assets/ambiente/luz-halo.png'), centroY - altoObra * 0.06, rx, altoObra * 0.95),
    mancha(require('@/assets/ambiente/luz-cono.png'), (lente + centroY) / 2, Math.min(anchoObra * 0.72, 420), (centroY - lente) / 2),
    mancha(require('@/assets/ambiente/luz-lente.png'), lente + 2, 38 * escala, 20 * escala),
    ...(sueloY === undefined ? [] : [mancha(require('@/assets/ambiente/luz-suelo.png'), sueloY + suelo * 0.42, rx * 0.95, suelo * 0.4)]),
  ];
  return (
    <View style={estilos.todo}>
      {capa(
        <Luz ancho={ancho} alto={fondo - arriba} manchas={manchas} />,
        { position: 'absolute', left: izquierda, top: arriba, width: ancho, height: fondo - arriba },
        'luz',
      )}
      <Lampara x={x} escala={escala} />
    </View>
  );
}

/** Carril del techo del que cuelgan los focos. */
export const Carril = () => <View style={estilos.carril} />;

const estilos = StyleSheet.create({
  todo: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  carril: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 3,
    backgroundColor: color.nogalOscuro,
    borderBottomWidth: 1,
    borderBottomColor: color.bronce,
  },
});
