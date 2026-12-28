import { StyleSheet, Text, View } from 'react-native';

import { color, letra, TOPE_LETRA } from './tema';

/** Texto de sala que acompaña a cada pintura, escrito en la propia pared. */
export function Cartela({ titulo, detalle, ancho }: { titulo: string; detalle: string; ancho: number }) {
  return (
    <View style={{ maxWidth: ancho }}>
      <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.titulo} numberOfLines={2}>
        {titulo}
      </Text>
      <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.detalle} numberOfLines={2}>
        {detalle}
      </Text>
      <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.leer}>
        Leer la ficha
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: letra.titulo, fontSize: 21, lineHeight: 23, letterSpacing: -0.3, color: color.cal },
  detalle: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: '#cdd7e4', marginTop: 3 },
  leer: { fontFamily: letra.textoFuerte, fontSize: 15, lineHeight: 20, color: color.cal, textDecorationLine: 'underline', marginTop: 6 },
});
