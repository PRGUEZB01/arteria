import { StyleSheet, Text, View } from 'react-native';

import { Placa } from './placa';
import { color, letra, TOPE_LETRA } from './tema';

interface Props {
  titulo: string;
  detalle: string;
  ancho: number;
  /** Con la letra mayor, para el ordenador. */
  grande?: boolean;
  sinLeer?: boolean;
}

/** Ficha breve enmarcada que acompaña a cada obra: qué es, de quién y la entrada a la ficha completa. */
export function Cartela({ titulo, detalle, ancho, grande, sinLeer }: Props) {
  return (
    <Placa style={{ width: ancho }}>
      <View style={[estilos.datos, grande && estilos.datosGrande]}>
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilos.titulo, grande && estilos.tituloGrande]} numberOfLines={grande ? 4 : 2}>
          {titulo}
        </Text>
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilos.detalle, grande && estilos.detalleGrande]} numberOfLines={grande ? 3 : 2}>
          {detalle}
        </Text>
      </View>
      {!sinLeer && (
        <View style={[estilos.leer, grande && { paddingVertical: 9 }]}>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilos.leerTexto, grande && { fontSize: 17, lineHeight: 22 }]}>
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
  datosGrande: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 17 },
  tituloGrande: { fontSize: 26, lineHeight: 29, letterSpacing: -0.5 },
  detalleGrande: { fontSize: 17, lineHeight: 23, marginTop: 7 },
  leer: { alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: color.oro, paddingVertical: 4 },
  leerTexto: { fontFamily: letra.textoFuerte, fontSize: 15, lineHeight: 20, color: color.luz, textAlign: 'center' },
});
