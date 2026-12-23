import type { ReactNode } from 'react';
import { Image, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useIdentificador } from './identificador';

/** Pared azul con dibujo adamascado. */
export function Pared({ style, children }: { style?: ViewStyle; children?: ReactNode }) {
  const id = useIdentificador();
  return (
    <View style={[estilos.pared, style]}>
      <Image source={require('@/assets/ambiente/pared.png')} resizeMode="repeat" style={estilos.textura} accessible={false} />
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

/** Suelo de tarima de nogal con su rodapié. */
export function Suelo({ alto, ancho }: { alto: number; ancho: number }) {
  return (
    <View style={{ height: alto, width: ancho, overflow: 'hidden', backgroundColor: '#3e2212' }}>
      <Image source={require('@/assets/ambiente/suelo.png')} resizeMode="repeat" style={estilos.textura} accessible={false} />
      <View style={estilos.sombra} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pared: { backgroundColor: '#14263f', overflow: 'hidden' },
  textura: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  sombra: { height: 9, backgroundColor: 'rgba(10, 5, 2, 0.45)' },
});
