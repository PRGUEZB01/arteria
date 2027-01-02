import { StyleSheet, Text, View } from 'react-native';

import { Placa } from './placa';
import { color, letra, TOPE_LETRA } from './tema';

interface Props {
  titulo: string;
  detalle: string;
  ancho: number;
  /** Con la letra menor y sin límite de líneas, para el ordenador. */
  pequena?: boolean;
  sinLeer?: boolean;
  /** Líneas que puede ocupar el título, y otras tantas el autor con la fecha. */
  lineas?: number;
}

/** Ficha breve enmarcada que acompaña a cada obra: qué es, de quién y la entrada a la ficha completa. */
export function Cartela({ titulo, detalle, ancho, pequena, sinLeer, lineas = pequena ? 4 : 2 }: Props) {
  const k = Math.max(1, ancho / 180);
  // Con sitio para más líneas, los textos largos se leen enteros con la letra algo menor.
  const justa = !pequena && lineas > 2 && titulo.length + detalle.length > 54;
  return (
    <Placa style={{ width: ancho }}>
      <View style={estilos.datos}>
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilos.titulo, pequena && { fontSize: 17 * k, lineHeight: 19 * k }, justa && { fontSize: 17, lineHeight: 19 }]} numberOfLines={lineas}>
          {titulo}
        </Text>
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilos.detalle, pequena && { fontSize: 13 * k, lineHeight: 17 * k }, justa && { fontSize: 14, lineHeight: 17 }]} numberOfLines={pequena ? 3 : lineas}>
          {detalle}
        </Text>
      </View>
      {!sinLeer && (
        <View style={estilos.leer}>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilos.leerTexto, pequena && { fontSize: 13 * k, lineHeight: 17 * k }]}>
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
