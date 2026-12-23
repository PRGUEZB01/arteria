import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { crearAlmacen } from '@/data/almacen';

import { color, letra } from './tema';

interface Aviso {
  texto: string;
  accion?: { texto: string; alPulsar: () => void };
}

const almacen = crearAlmacen<Aviso | null>(null);
let reloj: ReturnType<typeof setTimeout>;

/** Mensaje breve que aparece abajo y se va solo. */
export function avisar(texto: string, accion?: Aviso['accion']) {
  clearTimeout(reloj);
  almacen.poner({ texto, accion });
  reloj = setTimeout(() => almacen.poner(null), accion ? 6000 : 3500);
}

/** Va una sola vez, por encima de todas las pantallas. */
export function Avisos() {
  const aviso = almacen.useDato((a) => a);
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[estilos.zona, { bottom: bottom + 92 }]} accessibilityLiveRegion="polite">
      {aviso && (
        <Animated.View entering={FadeInDown.duration(220)} exiting={FadeOutDown.duration(180)} style={estilos.aviso}>
          <Text style={estilos.texto}>{aviso.texto}</Text>
          {aviso.accion && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                almacen.poner(null);
                aviso.accion?.alPulsar();
              }}
              style={estilos.accion}>
              <Text style={estilos.accionTexto}>{aviso.accion.texto}</Text>
            </Pressable>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  zona: { position: 'absolute', left: 16, right: 16, alignItems: 'center', pointerEvents: 'box-none' },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 460,
    minHeight: 48,
    paddingLeft: 16,
    paddingRight: 16,
    backgroundColor: color.marfil,
    boxShadow: '0px 10px 26px rgba(0, 0, 0, 0.55)',
  },
  texto: { flexShrink: 1, fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.tinta, paddingVertical: 10 },
  accion: { minHeight: 48, justifyContent: 'center', paddingLeft: 18 },
  accionTexto: { fontFamily: letra.textoFuerte, fontSize: 15, color: '#7c4a16', textDecorationLine: 'underline' },
});
