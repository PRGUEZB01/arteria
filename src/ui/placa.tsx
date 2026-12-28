import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { moldura } from './molduras';
import { color } from './tema';

/** Cartela enmarcada: el mismo oro de los cuadros, en una moldura fina y lisa, para lo que se cuenta de una obra. */
export function Placa({ children, style, dentro }: { children: ReactNode; style?: StyleProp<ViewStyle>; dentro?: StyleProp<ViewStyle> }) {
  const talla = moldura('filete', 8);
  if (talla)
    return (
      <View style={[estilos.sombra, talla, style]}>
        <View style={[estilos.fondo, dentro]}>{children}</View>
      </View>
    );
  return (
    <View style={[estilos.canto, estilos.sombra, style]}>
      <View style={estilos.moldura}>
        <View style={estilos.filete}>
          <View style={[estilos.fondo, dentro]}>{children}</View>
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  sombra: { boxShadow: '0px 8px 14px rgba(3, 8, 16, 0.55), 0px 2px 4px rgba(3, 8, 16, 0.5)' },
  canto: { borderWidth: 1, borderColor: color.bronce },
  moldura: {
    borderWidth: 4,
    borderTopColor: '#f7e6b6',
    borderLeftColor: '#d2ab62',
    borderRightColor: '#b08a45',
    borderBottomColor: '#8c6a30',
  },
  filete: { borderWidth: 1, borderColor: color.bronce, backgroundColor: color.oro, padding: 1 },
  fondo: { alignItems: 'center', backgroundColor: color.hoja },
});
