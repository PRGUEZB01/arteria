import { StyleSheet, Text, View } from 'react-native';

import { color, letra, TOPE_LETRA } from './tema';

/** Tarjeta de museo que acompaña a cada pintura. */
export function Cartela({ titulo, detalle, ancho }: { titulo: string; detalle: string; ancho: number }) {
  return (
    <View style={[estilos.tarjeta, { maxWidth: ancho }]}>
      <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.titulo} numberOfLines={2}>
        {titulo}
      </Text>
      <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.detalle}>
        {detalle}
      </Text>
      <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.leer}>
        Leer la ficha
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: color.marfil,
    paddingHorizontal: 11,
    paddingVertical: 7,
    boxShadow: '0px 3px 6px rgba(3, 8, 16, 0.55)',
  },
  titulo: { fontFamily: letra.titulo, fontSize: 17, lineHeight: 19, color: color.tinta },
  leer: { fontFamily: letra.textoFuerte, fontSize: 13, lineHeight: 18, color: '#7c4a16' },
  detalle: { fontFamily: letra.texto, fontSize: 13, lineHeight: 17, color: '#5a4a35' },
});
