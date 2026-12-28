import { Image, type ImageStyle, type StyleProp } from 'react-native';

export interface TexturaProps {
  fuente: number;
  style?: StyleProp<ImageStyle>;
}

/** Dibujo pequeño que se estira para hacer de luz o de sombra. */
export const Textura = ({ fuente, style }: TexturaProps) => (
  <Image source={fuente} resizeMode="stretch" style={[{ width: '100%', height: '100%' }, style]} accessible={false} />
);
