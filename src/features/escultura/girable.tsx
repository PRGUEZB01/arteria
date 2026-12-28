import { useState } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';

import { Escultura } from './escultura';
import type { Modelo } from './modelos';

/** Escultura en grande para girarla con el dedo, acercarla y volver al frente con doble toque. */
export function EsculturaGirable({ modelo, descripcion }: { modelo: Modelo; descripcion: string }) {
  const [hueco, setHueco] = useState({ ancho: 0, alto: 0 });
  return (
    <View style={estilos.zona} onLayout={(e) => setHueco({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}>
      {/* El lienzo llena la zona: así se gira desde cualquier punto y al ampliar no se corta. */}
      {hueco.alto > 0 && <Escultura modelo={modelo} ancho={hueco.ancho} alto={hueco.alto} interactiva descripcion={descripcion} />}
    </View>
  );
}

const estilos = StyleSheet.create({
  zona: {
    flex: 1,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: '#0b1526',
    ...(Platform.OS === 'web' ? ({ backgroundImage: 'radial-gradient(circle at 50% 40%, #35597f 0%, #182e4b 45%, #0a1322 100%)' } as ViewStyle) : null),
  },
});
