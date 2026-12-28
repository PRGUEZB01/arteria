import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { datosDeSala, filtrosDe } from '@/data/salas';
import { Sala } from '@/features/sala/sala';
import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoAnterior, IconoGaleria } from '@/ui/iconos';
import { useOrdenador } from '@/ui/ordenador';
import { color, letra } from '@/ui/tema';

/** Una sala para recorrer: las cuatro de la casa, un museo, una búsqueda, las favoritas o una sala propia. */
export default function SalaCategoria() {
  const { categoria } = useLocalSearchParams<{ categoria: string }>();
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const ordenador = useOrdenador();
  // Las obras se fijan al entrar: si quitas una de favoritos mientras paseas, la sala no se descoloca.
  const [datos] = useState(() => {
    const d = datosDeSala(categoria);
    return d && { ...d, estancias: d.obras.map((obra) => ({ id: obra.id, obra })) };
  });
  if (!datos?.estancias.length) return <Redirect href="/" />;
  return (
    <View style={{ flex: 1 }}>
      <Sala estancias={datos.estancias} sala={categoria} nombre={datos.nombre} />
      <View style={[estilos.cabecera, { top: top + (height < 480 ? -5 : 7) }]}>
        <BotonRedondo etiqueta="Volver" alPulsar={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <IconoAnterior tinta={color.cal} />
        </BotonRedondo>
        {/* En el ordenador lo dice la placa de la pared; aquí queda solo para los lectores de pantalla. */}
        <Text style={[estilos.titulo, ordenador && { opacity: 0 }]} accessibilityRole="header" numberOfLines={1}>
          {datos.nombre}
        </Text>
        {'sala' in filtrosDe(categoria) ? (
          <BotonRedondo etiqueta="Ver en galería" alPulsar={() => router.push({ pathname: '/galeria/[categoria]', params: { categoria } })}>
            <IconoGaleria tinta={color.cal} />
          </BotonRedondo>
        ) : (
          <View style={{ width: 0 }} />
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  cabecera: { position: 'absolute', left: 6, right: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'box-none' },
  titulo: { position: 'absolute', left: 92, right: 46, fontFamily: letra.titulo, fontSize: 24, lineHeight: 28, letterSpacing: -0.5, color: color.cal, textAlign: 'center' },
});
