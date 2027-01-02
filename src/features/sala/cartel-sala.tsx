import { StyleSheet, Text, View } from 'react-native';

import { Placa } from '@/ui/placa';
import { color, letra, TOPE_LETRA } from '@/ui/tema';

/** Con el móvil en horizontal: el nombre de la sala, en su propia cartela, justo encima de la de la obra (modelo 1, elegido por Pablo el 2-1-2027). */
export function CartelSala({ nombre, ancho }: { nombre: string; ancho: number }) {
  return (
    <Placa style={[estilos.cartel, { width: ancho }]}>
      <View style={estilos.dentro}>
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.nombre} numberOfLines={2}>
          {nombre}
        </Text>
      </View>
    </Placa>
  );
}

const estilos = StyleSheet.create({
  cartel: { marginBottom: 7 },
  dentro: { paddingHorizontal: 8, paddingVertical: 3 },
  nombre: { fontFamily: letra.titulo, fontSize: 15.5, lineHeight: 17, letterSpacing: -0.2, color: color.luz, textAlign: 'center' },
});
