import { View, type ViewStyle } from 'react-native';

import { Textura } from './textura';

export interface Mancha {
  dibujo: number;
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

export interface LuzProps {
  ancho: number;
  alto: number;
  manchas: Mancha[];
}

/** Las luces de un foco, una encima de otra. */
export const Luz = ({ ancho, alto, manchas }: LuzProps) => (
  <View style={{ width: ancho, height: alto }}>
    {manchas.map((m) => (
      <View key={m.dibujo} style={{ position: 'absolute', left: m.x, top: m.y, width: m.ancho, height: m.alto } as ViewStyle}>
        <Textura fuente={m.dibujo} />
      </View>
    ))}
  </View>
);
