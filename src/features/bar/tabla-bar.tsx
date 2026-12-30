import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { DelFoco } from '@/features/sala/sala';
import { Textura } from '@/ui/textura';

import { despertar } from './ambiente';
import { pedirBar } from './dibujos';

/** Medidas de `scripts/bar/tabla.py`, en puntos del dibujo de `Lampara`. `arriba`: la altura de los tornillos de los que cuelga. */
const DIBUJO = { ancho: 100, alto: 76, arriba: 24, tabla: { izquierda: 10, arriba: 32, ancho: 80, alto: 32 } };

/** La tabla de madera que cuelga del foco del inicio, con el nombre grabado. Lleva al bar. */
export function TablaBar({ x, escala: k, activa }: DelFoco) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const { tabla } = DIBUJO;
  return (
    <View style={[estilos.sitio, { left: x - (DIBUJO.ancho * k) / 2, top: DIBUJO.arriba * k, width: DIBUJO.ancho * k, height: DIBUJO.alto * k }]}>
      <View style={estilos.dibujo}>
        <Textura fuente={require('@/assets/ambiente/tabla-bar.webp')} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Entrar al bar"
        // Las de las paradas de al lado no cuentan: solo se toca la que se tiene delante.
        aria-hidden={!activa}
        tabIndex={activa ? 0 : -1}
        disabled={!activa}
        onPressIn={() => pedirBar({ ancho: width, alto: height })}
        onPress={() => {
          despertar();
          router.push('/bar');
        }}
        hitSlop={8}
        style={{ position: 'absolute', left: tabla.izquierda * k, top: tabla.arriba * k, width: tabla.ancho * k, height: tabla.alto * k }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  sitio: { position: 'absolute', pointerEvents: 'box-none' },
  dibujo: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
});
