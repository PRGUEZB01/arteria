import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useAmbiental } from '@/ui/ambiental';
import { useIdentificador } from '@/ui/identificador';
import { color } from '@/ui/tema';

import { useMusica } from './reproductor';

const ANCHO = 44;
const ALTO = 66;
/** Centro y radio del cono grande, dentro del dibujo. */
const CONO = { x: 22, y: 40, r: 13 };

function Cono({ id }: { id: string }) {
  return (
    <Svg width={CONO.r * 2} height={CONO.r * 2} viewBox="0 0 26 26">
      <Defs>
        <RadialGradient id={id} cx="42%" cy="36%" r="70%">
          <Stop offset="0" stopColor="#57493a" />
          <Stop offset="0.55" stopColor="#251d16" />
          <Stop offset="1" stopColor="#0d0a08" />
        </RadialGradient>
      </Defs>
      <Circle cx={13} cy={13} r={12} fill={`url(#${id})`} stroke={color.oro} strokeWidth={1.5} />
      <Circle cx={13} cy={13} r={8} fill="none" stroke="#6d5a3f" strokeWidth={0.8} />
      <Circle cx={13} cy={13} r={3.8} fill={color.oro} />
      <Circle cx={12} cy={12} r={1.5} fill={color.oroClaro} />
    </Svg>
  );
}

/** Altavoz de madera apoyado en el suelo de la sala. Al tocarlo se elige la música. */
export function Altavoz({ alto, altoSuelo, abajo, ancha }: { alto: number; altoSuelo: number; abajo: number; ancha: boolean }) {
  const router = useRouter();
  const suena = useMusica((m) => m.suena);
  const cono = useAmbiental('cono');
  const nota = useAmbiental('nota');
  const id = useIdentificador();
  // En pantallas bajas no cabe entre el suelo y los botones: se pone al lado.
  const baja = alto < 480;
  const sitio = baja ? { left: 74, bottom: abajo + 14 } : { left: ancha ? 34 : 18, bottom: Math.max(abajo + 74, altoSuelo - ALTO + 4) };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={suena ? 'Música: está sonando. Abrir' : 'Poner música'}
      onPress={() => router.push('/musica')}
      hitSlop={6}
      style={({ pressed }) => [estilos.altavoz, sitio, pressed && { opacity: 0.8 }]}>
      <Svg width={ANCHO + 16} height={ALTO + 8} viewBox={`-8 0 ${ANCHO + 16} ${ALTO + 8}`} style={estilos.dibujo}>
        <Defs>
          <LinearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#9a6a3d" />
            <Stop offset="0.45" stopColor="#6a4224" />
            <Stop offset="1" stopColor="#3a2112" />
          </LinearGradient>
        </Defs>
        <Ellipse cx={22} cy={66} rx={28} ry={5} fill="#000" opacity={0.42} />
        <Rect x={2} y={1} width={40} height={62} rx={3} fill={`url(#${id}m)`} />
        <Path d="M2.8 62V4Q2.8 1.8 5 1.8H41" fill="none" stroke="#d0a067" strokeWidth={0.8} opacity={0.8} />
        <Rect x={5.5} y={4.5} width={33} height={55} rx={2} fill="#17110c" stroke={color.oroOscuro} strokeWidth={0.8} />
        <Circle cx={22} cy={15} r={6} fill="#0d0a08" stroke={color.oro} strokeWidth={1.2} />
        <Circle cx={22} cy={15} r={2.4} fill={color.oro} />
        <Path d="M6 63V66M38 63V66" stroke={color.oroOscuro} strokeWidth={4} />
      </Svg>
      <Animated.View style={[estilos.cono, suena && cono]}>
        <Cono id={`${id}c`} />
      </Animated.View>
      {suena && (
        <Animated.View style={[estilos.nota, nota]}>
          <Svg width={16} height={18} viewBox="0 0 16 18">
            <Ellipse cx={4.6} cy={14} rx={3.6} ry={2.8} fill={color.oroClaro} />
            <Path d="M7.6 14V2.5Q9 5.5 13 6.5" fill="none" stroke={color.oroClaro} strokeWidth={1.6} strokeLinecap="round" />
          </Svg>
        </Animated.View>
      )}
      <View style={[estilos.piloto, suena && estilos.encendido]} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  altavoz: { position: 'absolute', width: ANCHO, height: ALTO },
  dibujo: { position: 'absolute', left: -8, top: 0 },
  cono: { position: 'absolute', left: CONO.x - CONO.r, top: CONO.y - CONO.r },
  nota: { position: 'absolute', left: 30, top: -12 },
  piloto: { position: 'absolute', left: 31, top: 7, width: 4, height: 4, borderRadius: 2, backgroundColor: '#5c4a2c' },
  encendido: { backgroundColor: color.luz, boxShadow: '0px 0px 6px 2px rgba(255, 223, 159, 0.8)' },
});
