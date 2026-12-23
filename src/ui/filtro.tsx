import { Pressable, StyleSheet, Text } from 'react-native';

import { color, letra } from './tema';

/** Opción de una fila de filtros. */
export function Filtro({ texto, activo, alPulsar }: { texto: string; activo: boolean; alPulsar: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}
      onPress={alPulsar}
      style={[estilos.filtro, activo && estilos.activo]}>
      <Text style={[estilos.texto, activo && { color: color.tinta }]}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  filtro: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: color.oroOscuro,
    backgroundColor: 'rgba(9, 15, 26, 0.7)',
  },
  activo: { backgroundColor: color.oro, borderColor: color.oroClaro },
  texto: { fontFamily: letra.textoFuerte, fontSize: 15, color: color.marfil },
});
