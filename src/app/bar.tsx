import { useRouter } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bar } from '@/features/bar/bar';
import { BotonSonidoBar } from '@/features/bar/boton-sonido-bar';
import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoAnterior } from '@/ui/iconos';
import { color } from '@/ui/tema';

/** El bar, donde don Víctor Quintanar cuenta historias. Se entra desde el inicio. */
export default function PantallaBar() {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <View style={{ flex: 1 }}>
      {/* El sitio lo dice el dibujo; el nombre queda para los lectores de pantalla. */}
      <Text style={estilos.titulo} accessibilityRole="header">
        Bar
      </Text>
      <Bar />
      <View style={[estilos.cabecera, { top: top + (height < 480 ? -5 : 7) }]}>
        <BotonRedondo etiqueta="Volver" alPulsar={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <IconoAnterior tinta={color.cal} />
        </BotonRedondo>
        <BotonSonidoBar />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  titulo: { position: 'absolute', opacity: 0, pointerEvents: 'none' },
  cabecera: { position: 'absolute', left: 6, flexDirection: 'row' },
});
