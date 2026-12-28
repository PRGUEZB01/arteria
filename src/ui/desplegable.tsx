import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { IconoAnterior } from './iconos';
import { color, letra } from './tema';

/** Bloque que se abre y se cierra. Cerrado no monta su contenido, para que nada quede oculto pero pulsable. */
export function Desplegable({ titulo, inicial = false, children }: { titulo: string; inicial?: boolean; children: ReactNode }) {
  const [abierto, setAbierto] = useState(inicial);
  const [montado, setMontado] = useState(inicial);
  const alto = useSharedValue(0);
  const t = useSharedValue(inicial ? 1 : 0);

  const cambiar = () => {
    const si = !abierto;
    setAbierto(si);
    if (si) setMontado(true);
    t.set(
      withTiming(si ? 1 : 0, { duration: 320 }, (fin) => {
        'worklet';
        if (fin && !si) scheduleOnRN(setMontado, false);
      }),
    );
  };
  const caja = useAnimatedStyle(() => ({ height: alto.get() * t.get(), opacity: t.get() }));
  const flecha = useAnimatedStyle(() => ({ transform: [{ rotate: `${-90 + 180 * t.get()}deg` }] }));

  return (
    <View style={estilos.bloque}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: abierto }} onPress={cambiar} style={estilos.cabecera}>
        <Text style={estilos.titulo}>{titulo}</Text>
        <Animated.View style={[estilos.flecha, flecha]}>
          <IconoAnterior tinta={color.cal} medida={22} />
        </Animated.View>
      </Pressable>
      <Animated.View style={[estilos.caja, caja]}>
        {montado && (
          <View style={estilos.contenido} onLayout={(e) => alto.set(e.nativeEvent.layout.height)}>
            {children}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: { borderBottomWidth: 1, borderBottomColor: color.linea },
  cabecera: { justifyContent: 'center', minHeight: 58, paddingHorizontal: 34 },
  flecha: { position: 'absolute', right: 0 },
  titulo: { fontFamily: letra.titulo, fontSize: 22, lineHeight: 26, letterSpacing: -0.3, color: color.cal, textAlign: 'center' },
  caja: { overflow: 'hidden' },
  contenido: { position: 'absolute', left: 0, right: 0, top: 0, paddingBottom: 22, gap: 12 },
});
