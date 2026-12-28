import { Pressable, StyleSheet, Text } from 'react-native';

import { color, letra } from './tema';

/** Opción de una fila: la elegida se subraya con luz. */
export function Filtro({ texto, activo, alPulsar }: { texto: string; activo: boolean; alPulsar: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}
      onPress={alPulsar}
      style={[estilos.filtro, activo && estilos.activo]}>
      <Text style={[estilos.texto, activo && estilos.textoActivo]}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  filtro: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activo: { borderBottomColor: color.luz },
  texto: { fontFamily: letra.texto, fontSize: 17, lineHeight: 22, color: color.bruma, textAlign: 'center' },
  textoActivo: { fontFamily: letra.textoFuerte, color: color.cal, textAlign: 'center' },
});
