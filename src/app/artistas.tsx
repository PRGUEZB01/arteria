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
  const contenido = Math.min(ancho, 1080) - 40;
  const columnas = ancho >= 900 ? 5 : ancho >= 600 ? 4 : 2;
  const w = Math.floor((contenido - 20 * (columnas - 1)) / columnas);
  return (
    <View style={estilos.pagina} onLayout={(e) => e.nativeEvent.layout.width && setAncho(e.nativeEvent.layout.width)}>
      <Pared style={StyleSheet.absoluteFill} />
      {ancho > 0 && (
        <ScrollView contentContainerStyle={{ paddingTop: margen.top + 8, paddingBottom: margen.bottom + 48, alignItems: 'center' }}>
          <View style={{ width: contenido }}>
            <View style={estilos.volver}>
              <BotonRedondo etiqueta="Volver" alPulsar={() => (router.canGoBack() ? router.back() : router.replace('/explorar'))}>
                <IconoAnterior tinta={color.cal} />
              </BotonRedondo>
            </View>
            <Text style={estilos.titulo} accessibilityRole="header">
              Artistas
            </Text>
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
  volver: { marginLeft: -12 },
  titulo: { fontFamily: letra.titulo, fontSize: 42, lineHeight: 44, letterSpacing: -1.2, color: color.cal, marginTop: 6, textAlign: 'center' },
  relaciones: {
    alignSelf: 'center',
    fontFamily: letra.textoFuerte,
    fontSize: 16,
    lineHeight: 21,
    paddingVertical: 11,
    marginBottom: 14,
    color: color.cal,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20, rowGap: 28 },
  tarjeta: { alignItems: 'center' },
  nombre: { fontFamily: letra.titulo, fontSize: 21, lineHeight: 23, letterSpacing: -0.4, color: color.cal, marginTop: 12, textAlign: 'center' },
  anios: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.bruma, marginTop: 2, textAlign: 'center' },
  pie: { alignSelf: 'stretch', fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.bruma, textAlign: 'center' },
});
