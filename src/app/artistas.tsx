import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { aniosDe, caraDe, listaArtistas } from '@/data/catalogo';
import { BotonRedondo } from '@/ui/boton-redondo';
import { Cuadro } from '@/ui/cuadro';
import { IconoAnterior } from '@/ui/iconos';
import { Pared } from '@/ui/pared';
import { color, letra } from '@/ui/tema';

/** Todos los artistas con obra en la app, del más antiguo al más reciente. */
export default function Artistas() {
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const [ancho, setAncho] = useState(0);
  const contenido = Math.min(ancho, 1080) - 28;
  const columnas = ancho >= 900 ? 5 : ancho >= 600 ? 4 : 2;
  const w = Math.floor((contenido - 16 * (columnas - 1)) / columnas);
  return (
    <View style={estilos.pagina} onLayout={(e) => e.nativeEvent.layout.width && setAncho(e.nativeEvent.layout.width)}>
      <Pared style={StyleSheet.absoluteFill} />
      {ancho > 0 && (
        <ScrollView contentContainerStyle={{ paddingTop: margen.top + 8, paddingBottom: margen.bottom + 48, alignItems: 'center' }}>
          <View style={{ width: contenido }}>
            <View style={estilos.barra}>
              <BotonRedondo etiqueta="Volver" alPulsar={() => (router.canGoBack() ? router.back() : router.replace('/explorar'))}>
                <IconoAnterior tinta={color.oroClaro} />
              </BotonRedondo>
              <Text style={estilos.titulo} accessibilityRole="header">
                Artistas
              </Text>
              <View style={{ width: 44 }} />
            </View>
            <Link href={{ pathname: '/relaciones/[id]', params: { id: 'velazquez' } }} style={estilos.relaciones}>
              Ver cómo se relacionan entre ellos
            </Link>
            <View style={estilos.rejilla}>
              {listaArtistas().map((a, i) => {
                const cara = caraDe(a);
                return (
                  <Animated.View key={a.id} entering={FadeInUp.duration(500).delay(Math.min(i, 8) * 60)} style={{ width: w }}>
                    <Link href={{ pathname: '/artista/[id]', params: { id: a.id } }} asChild>
                      <Pressable style={estilos.tarjeta}>
                        <View style={{ height: Math.round(w * 1.12), justifyContent: 'flex-end' }}>
                          <Cuadro pieza={cara} ancho={w} alto={Math.round(w * 1.12)} grosor={11} />
                        </View>
                        <Text style={estilos.nombre}>{a.nombre}</Text>
                        <Text style={estilos.anios}>{aniosDe(a)}</Text>
                        <Text style={estilos.pie} numberOfLines={1}>
                          {!a.retrato ? `Obra: ${cara.titulo}` : a.retrato.nota ? 'Posible retrato suyo' : 'Su retrato'}
                        </Text>
                      </Pressable>
                    </Link>
                  </Animated.View>
                );
              })}
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: color.noche },
  barra: { flexDirection: 'row', alignItems: 'center', minHeight: 48, marginBottom: 6 },
  titulo: { flex: 1, fontFamily: letra.titulo, fontSize: 30, lineHeight: 34, color: color.oroClaro, textAlign: 'center' },
  relaciones: {
    alignSelf: 'center',
    fontFamily: letra.textoFuerte,
    fontSize: 16,
    lineHeight: 22,
    paddingVertical: 10,
    marginBottom: 14,
    color: color.oroClaro,
    textDecorationLine: 'underline',
  },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 26 },
  tarjeta: { alignItems: 'center' },
  nombre: { fontFamily: letra.titulo, fontSize: 21, lineHeight: 23, color: color.marfil, marginTop: 11, textAlign: 'center' },
  anios: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.oroClaro },
  pie: { fontFamily: letra.texto, fontSize: 14, lineHeight: 18, color: color.beige, textAlign: 'center' },
});
