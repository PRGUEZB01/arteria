import { Link, useRouter } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { aniosDe, buscarArtistas, caraDe, type FiltrosArtista, filtrarArtistas, queEs } from '@/data/catalogo';
import { FiltrosDeArtista } from '@/features/artista/filtros-artista';
import { Boton } from '@/ui/boton';
import { BotonRedondo } from '@/ui/boton-redondo';
import { Buscador } from '@/ui/buscador';
import { Cuadro } from '@/ui/cuadro';
import { IconoAnterior } from '@/ui/iconos';
import { Pared } from '@/ui/pared';
import { color, letra } from '@/ui/tema';

/** Todos los artistas con obra en la app, del más antiguo al más reciente. */
export default function Artistas() {
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const [ancho, setAncho] = useState(0);
  const [texto, setTexto] = useState('');
  const [filtros, setFiltros] = useState<FiltrosArtista>({});
  const buscado = useDeferredValue(texto).trim();
  const contenido = Math.min(ancho, 1080) - 40;
  const columnas = ancho >= 900 ? 5 : ancho >= 600 ? 4 : 2;
  const w = Math.floor((contenido - 20 * (columnas - 1)) / columnas);
  const hallados = buscado ? buscarArtistas(buscado) : undefined;
  const lista = filtrarArtistas(filtros).filter((a) => !hallados || hallados.artistas.includes(a));
  const filtrando = Boolean(buscado) || Object.values(filtros).some(Boolean);
  const limpiar = () => {
    setTexto('');
    setFiltros({});
  };
  return (
    <View style={estilos.pagina} onLayout={(e) => e.nativeEvent.layout.width && setAncho(e.nativeEvent.layout.width)}>
      <Pared style={StyleSheet.absoluteFill} />
      {ancho > 0 && (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: margen.top + 8, paddingBottom: margen.bottom + 48, alignItems: 'center' }}>
          <View style={{ width: contenido }}>
            <View style={estilos.volver}>
              <BotonRedondo etiqueta="Volver" alPulsar={() => (router.canGoBack() ? router.back() : router.replace('/explorar'))}>
                <IconoAnterior tinta={color.cal} />
              </BotonRedondo>
            </View>
            <Text style={estilos.titulo} accessibilityRole="header">
              Artistas
            </Text>
            <Link href="/relaciones" style={estilos.relaciones}>
              Relaciones entre artistas
            </Link>
            <Buscador valor={texto} alEscribir={setTexto} pista="Buscar un artista" />
            <FiltrosDeArtista filtros={filtros} alElegir={setFiltros} />
            {filtrando && lista.length > 0 && (
              <View style={estilos.resultado}>
                <Text style={estilos.cuenta} accessibilityLiveRegion="polite">
                  {hallados?.parecidos ? 'Lo más parecido: ' : ''}
                  {lista.length === 1 ? '1 artista' : `${lista.length} artistas`}
                </Text>
                <Boton compacto texto="Ver todos" alPulsar={limpiar} />
              </View>
            )}
            {lista.length === 0 && (
              <View style={estilos.vacio}>
                <Text style={estilos.vacioTexto}>No hay ningún artista así en la colección</Text>
                <Boton principal texto="Ver todos" alPulsar={limpiar} />
              </View>
            )}
            <View style={[estilos.rejilla, filtrando && { marginTop: 18 }]}>
              {lista.map((a, i) => (
                <Animated.View key={a.id} entering={FadeInUp.duration(400).delay(Math.min(i, 8) * 50)} style={{ width: w }}>
                  <Link href={{ pathname: '/artista/[id]', params: { id: a.id } }} asChild>
                    <Pressable style={estilos.tarjeta}>
                      <View style={{ height: Math.round(w * 1.12), justifyContent: 'flex-end' }}>
                        <Cuadro pieza={caraDe(a)} ancho={w} alto={Math.round(w * 1.12)} grosor={11} />
                      </View>
                      <Text style={estilos.nombre}>{a.nombre}</Text>
                      <Text style={estilos.anios}>{aniosDe(a)}</Text>
                      <Text style={estilos.pie} numberOfLines={3}>
                        {queEs(a).corto}
                      </Text>
                    </Pressable>
                  </Link>
                </Animated.View>
              ))}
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
    color: color.cal,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  resultado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', columnGap: 20, marginTop: 12 },
  cuenta: { fontFamily: letra.texto, fontSize: 16, lineHeight: 21, color: color.bruma, textAlign: 'center' },
  vacio: { alignItems: 'center', gap: 18, paddingTop: 40 },
  vacioTexto: { fontFamily: letra.titulo, fontSize: 28, lineHeight: 32, letterSpacing: -0.6, color: color.cal, textAlign: 'center' },
  rejilla: { marginTop: 26, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20, rowGap: 28 },
  tarjeta: { alignItems: 'center' },
  nombre: { fontFamily: letra.titulo, fontSize: 21, lineHeight: 23, letterSpacing: -0.4, color: color.cal, marginTop: 12, textAlign: 'center' },
  anios: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.bruma, marginTop: 2, textAlign: 'center' },
  pie: { alignSelf: 'stretch', fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.bruma, textAlign: 'center' },
});
