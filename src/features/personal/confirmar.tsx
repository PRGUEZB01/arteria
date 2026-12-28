import { StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/ui/boton';
import { color, letra } from '@/ui/tema';

interface Props {
  texto: string;
  boton: string;
  alAceptar: () => void;
  alCancelar: () => void;
}

/** Pregunta antes de borrar algo que no se puede recuperar. */
export function Confirmar({ texto, boton, alAceptar, alCancelar }: Props) {
  return (
    <View style={estilos.caja} accessibilityLiveRegion="polite">
      <Text style={estilos.texto}>{texto}</Text>
      <View style={estilos.botones}>
        <Boton texto={boton} principal alPulsar={alAceptar} />
        <Boton texto="Cancelar" alPulsar={alCancelar} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { gap: 14, paddingVertical: 6 },
  texto: { fontFamily: letra.texto, fontSize: 18, lineHeight: 26, color: color.cal, textAlign: 'center' },
  botones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 24 },
});
