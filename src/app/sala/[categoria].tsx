import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { datosDeSala, filtrosDe } from '@/data/salas';
import { BotonSonido } from '@/features/musica/boton-sonido';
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
  const { width, height } = useWindowDimensions();
  const ordenador = useOrdenador();
  // Las obras se fijan al entrar: si quitas una de favoritos mientras paseas, la sala no se descoloca.
  const [datos] = useState(() => {
    const d = datosDeSala(categoria);
    return d && { ...d, estancias: d.obras.map((obra) => ({ id: obra.id, obra })) };
  });
  if (!datos?.estancias.length) return <Redirect href="/" />;
  // Los nombres largos van con la letra menor y, si hace falta, en dos líneas, para que se lean enteros en el móvil.
  const cabe = (letras: number) => datos.nombre.length * letras <= width - 196;
  const nombre = cabe(11.4) ? null : cabe(9.6) ? estilos.mediano : estilos.menor;
  return (
    <View style={{ flex: 1 }}>
      <Sala estancias={datos.estancias} sala={categoria} nombre={datos.nombre} />
      <View style={[estilos.cabecera, { top: top + (height < 480 ? -5 : 7) }]}>
        <View style={estilos.juntos}>
          <BotonRedondo etiqueta="Volver" alPulsar={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            <IconoAnterior tinta={color.cal} />
          </BotonRedondo>
          <BotonSonido />
        </View>
        {/* En el ordenador lo dice el letrero de pie; aquí queda solo para los lectores de pantalla. */}
        <Text style={[estilos.titulo, nombre, ordenador && { opacity: 0 }]} accessibilityRole="header" numberOfLines={nombre === estilos.menor ? 2 : 1}>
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
  juntos: { flexDirection: 'row' },
  titulo: { position: 'absolute', left: 92, right: 46, fontFamily: letra.titulo, fontSize: 24, lineHeight: 28, letterSpacing: -0.5, color: color.cal, textAlign: 'center' },
  mediano: { fontSize: 20, lineHeight: 24, letterSpacing: -0.4 },
  menor: { fontSize: 17, lineHeight: 18, letterSpacing: -0.2 },
});
