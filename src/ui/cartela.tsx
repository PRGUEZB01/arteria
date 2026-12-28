import { StyleSheet, Text, View } from 'react-native';

import { Placa } from './placa';
import { color, letra, TOPE_LETRA } from './tema';

/** Ficha breve enmarcada que acompaña a cada obra: qué es, de quién y la entrada a la ficha completa. */
export function Cartela({ titulo, detalle, ancho, sinLeer }: { titulo: string; detalle: string; ancho: number; sinLeer?: boolean }) {
  return (
    <Placa style={{ width: ancho }}>
      <View style={estilos.datos}>
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.titulo} numberOfLines={2}>
          {titulo}
        </Text>
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.detalle} numberOfLines={2}>
          {detalle}
        </Text>
      </View>
      {!sinLeer && (
        <View style={estilos.leer}>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.leerTexto}>
            Leer ficha
          </Text>
        </View>
      )}
    </Placa>
  );
}

const estilos = StyleSheet.create({
  datos: { alignSelf: 'stretch', paddingHorizontal: 10, paddingTop: 7, paddingBottom: 7 },
  titulo: { fontFamily: letra.titulo, fontSize: 19, lineHeight: 21, letterSpacing: -0.3, color: color.cal, textAlign: 'center' },
  detalle: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: '#cdd7e4', marginTop: 2, textAlign: 'center' },
  leer: { alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: color.oro, paddingVertical: 4 },
  leerTexto: { fontFamily: letra.textoFuerte, fontSize: 15, lineHeight: 20, color: color.luz, textAlign: 'center' },
});
