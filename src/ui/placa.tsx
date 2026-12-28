import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { color } from './tema';

/**
 * Cartela enmarcada: la misma moldura dorada de los cuadros, más fina, para lo que se cuenta de una obra. Los cuatro lados
 * reciben la luz de arriba, así que cada uno tiene su tono y se juntan a inglete.
 */
export function Placa({ children, style, dentro }: { children: ReactNode; style?: StyleProp<ViewStyle>; dentro?: StyleProp<ViewStyle> }) {
  return (
    <View style={[estilos.canto, style]}>
      <View style={estilos.moldura}>
        <View style={estilos.filete}>
          <View style={[estilos.fondo, dentro]}>{children}</View>
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  canto: { borderWidth: 1, borderColor: color.bronce, boxShadow: '0px 8px 14px rgba(3, 8, 16, 0.55), 0px 2px 4px rgba(3, 8, 16, 0.5)' },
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
