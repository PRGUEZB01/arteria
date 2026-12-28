import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useIdentificador } from './identificador';
import { Repetida } from './repetida';

/** Pared azul con dibujo adamascado. */
export function Pared({ style, children }: { style?: ViewStyle; children?: ReactNode }) {
  const id = useIdentificador();
  return (
    <View style={[estilos.pared, style]}>
      <Repetida fuente={require('@/assets/ambiente/pared.webp')} ancho={160} alto={240} style={StyleSheet.absoluteFill} />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#050b16" stopOpacity={0.62} />
            <Stop offset="0.5" stopColor="#050b16" stopOpacity={0.34} />
            <Stop offset="1" stopColor="#050b16" stopOpacity={0.6} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  pared: { backgroundColor: '#14263f', overflow: 'hidden' },
});
