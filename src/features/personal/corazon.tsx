import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { alternarFavorita, useFavorita } from '@/data/guardado';
import type { ObraCompleta } from '@/data/tipos';
import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoFavoritos } from '@/ui/iconos';
import { color } from '@/ui/tema';

/** Corazón que se rellena y da un latido al marcar la obra. */
export function Corazon({ obra, redondo }: { obra: ObraCompleta; redondo?: boolean }) {
  const marcada = useFavorita(obra.id);
  const quieto = useReducedMotion();
  const tamano = useSharedValue(1);
  const late = useAnimatedStyle(() => ({ transform: [{ scale: tamano.get() }] }));
  const etiqueta = `${marcada ? 'Quitar de favoritos' : 'Guardar en favoritos'}: ${obra.titulo}`;
  const pulsar = () => {
    if (!marcada && !quieto) tamano.set(withSequence(withTiming(1.4, { duration: 120 }), withSpring(1, { damping: 7, stiffness: 220 })));
    alternarFavorita(obra.id);
  };
  const icono = (
    <Animated.View style={late}>
      <IconoFavoritos tinta={marcada ? color.luz : redondo ? color.cal : color.bruma} medida={redondo ? 26 : 22} lleno={marcada} />
    </Animated.View>
  );
  if (redondo)
    return (
      <BotonRedondo etiqueta={etiqueta} activo={marcada} alPulsar={pulsar}>
        {icono}
      </BotonRedondo>
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ selected: marcada }}
      aria-pressed={marcada}
      onPress={pulsar}
      style={estilos.suelto}>
      {icono}
    </Pressable>
  );
}

const estilos = StyleSheet.create({ suelto: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' } });
