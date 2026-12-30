import { useRouter } from 'expo-router';
import { Pressable, useWindowDimensions } from 'react-native';

import type { EnSuelo } from '@/features/sala/sala';
import { DIBUJO, Letrero } from '@/ui/letrero';

import { pedirBar } from './dibujos';

/** El letrero de pie del inicio que lleva al bar. Hace pareja con el altavoz, al otro lado de la sala. */
export function LetreroBar({ x, pie, alto, activa }: EnSuelo) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const altura = alto * 1.28;
  const k = altura / DIBUJO.altura;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Entrar al bar"
      // Los de las paradas de al lado no cuentan: solo se toca el que se tiene delante.
      aria-hidden={!activa}
      tabIndex={activa ? 0 : -1}
      disabled={!activa}
      onPressIn={() => pedirBar({ ancho: width, alto: height })}
      onPress={() => router.push('/bar')}
      hitSlop={6}
      style={({ pressed }) => [{ position: 'absolute', left: x - DIBUJO.eje * k, top: pie - DIBUJO.pie * k, width: DIBUJO.eje * 2 * k, height: DIBUJO.pie * k }, pressed && { opacity: 0.85 }]}>
      <Letrero nombre="Bar" cuerpo={64} x={DIBUJO.eje * k} pie={DIBUJO.pie * k} altura={altura} />
    </Pressable>
  );
}
