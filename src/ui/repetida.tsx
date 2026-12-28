import { Asset } from 'expo-asset';
import { Image, Platform, type StyleProp, View, type ViewStyle } from 'react-native';

interface Props {
  fuente: number;
  /** Lo que mide el dibujo en pantalla. El archivo es dos o tres veces mayor: en la web no sirven los nombres `@2x`. */
  ancho: number;
  alto: number;
  style?: StyleProp<ViewStyle>;
}

/** Dibujo que se repite hasta llenar su hueco: el papel de la pared, el parqué, las molduras. */
export function Repetida({ fuente, ancho, alto, style }: Props) {
  if (Platform.OS === 'web')
    return <View style={[style, { backgroundImage: `url("${Asset.fromModule(fuente).uri}")`, backgroundSize: `${ancho}px ${alto}px` } as ViewStyle]} />;
  return (
    <View style={[style, { overflow: 'hidden' }]}>
      <Image source={fuente} resizeMode="repeat" style={{ width: '100%', height: '100%' }} accessible={false} />
    </View>
  );
}
