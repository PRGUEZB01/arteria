import { type Href, Link, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { artistaPorId, caraDe, deSuTiempo, obraPorId, obrasDeArtista, relacionesDe, tambienDe } from '@/data/catalogo';
import type { Artista, Relacion, TipoRelacion } from '@/data/tipos';
import { ObrasEnFila } from '@/features/ficha/obras-en-fila';
import { ficha } from '@/features/ficha/partes';
import { Pagina, personalEstilos } from '@/features/personal/pagina';
import { Arbol } from '@/features/relaciones/arbol';
import { Boton } from '@/ui/boton';
import { BotonRedondo } from '@/ui/boton-redondo';
import { Cuadro } from '@/ui/cuadro';
import { IconoCerrar } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

const TIPO: Record<TipoRelacion, string> = {
  maestro: 'Maestro de',
  influencia: 'Influyó en',
  contemporaneo: 'Del tiempo de',
  discipulo: 'Discípulo o colaborador de',
  influyo: 'Recibió la influencia de',
};
const arbolDe = (id: string): Href => ({ pathname: '/relaciones/[id]', params: { id } });

/** Lo que une a dos artistas, con las salidas para seguir tirando del hilo. */
function Lazo({ relacion, de, alCerrar }: { relacion: Relacion; de: Artista; alCerrar: () => void }) {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const otros = relacion.artista ? [] : tambienDe(relacion.nombre, de.id);
  const retrato = relacion.obra ? obraPorId(relacion.obra) : undefined;
  return (
    <Animated.View key={relacion.nombre} entering={FadeInDown.duration(240)} style={[estilos.lazo, { paddingBottom: bottom + 16 }]}>
      <View style={estilos.lazoDentro}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
            <Text style={estilos.lazoTipo}>
              {TIPO[relacion.tipo]} {de.nombre}
            </Text>
            <Text style={estilos.lazoNombre}>{relacion.nombre}</Text>
            <Text style={estilos.lazoTexto}>{relacion.texto}</Text>
          </View>
          <BotonRedondo etiqueta="Cerrar" alPulsar={alCerrar}>
            <IconoCerrar tinta={color.oroClaro} medida={20} />
          </BotonRedondo>
        </View>
        {(relacion.artista || retrato || otros.length > 0) && (
          <View style={personalEstilos.botones}>
            {relacion.artista && (
              <>
                <Boton texto="Ver sus relaciones" principal alPulsar={() => router.push(arbolDe(relacion.artista!))} />
                <Boton texto="Su ficha" alPulsar={() => router.push({ pathname: '/artista/[id]', params: { id: relacion.artista! } })} />
              </>
            )}
            {retrato && (
              <Boton texto="Ver su retrato" alPulsar={() => router.push({ pathname: '/obra/[id]', params: { id: retrato.id } })} />
            )}
            {otros.map((a) => (
              <Boton key={a.id} texto={`También con ${a.nombre}`} alPulsar={() => router.push(arbolDe(a.id))} />
            ))}
          </View>
        )}
      </View>
    </Animated.View>
  );
}

/** Relaciones documentadas de un artista. Se va de uno a otro tocando su retrato. */
export default function Relaciones() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [elegida, setElegida] = useState<Relacion | null>(null);
  const artista = artistaPorId(id);
  if (!artista) return <Redirect href="/artistas" />;
  const cercanos = deSuTiempo(id).slice(0, 10);
  const irAFicha = () => router.push({ pathname: '/artista/[id]', params: { id } });
  return (
    <View style={{ flex: 1 }}>
      <Pagina titulo="Relaciones" volverA="/artistas">
        {({ contenido }) => (
          <View style={{ gap: 34, paddingBottom: elegida ? 170 : 0 }}>
            <View style={{ alignItems: 'center' }}>
              <Text style={estilos.pista}>Toca un nombre para saber qué los une</Text>
              <Arbol
                artista={artista}
                relaciones={relacionesDe(id)}
                ancho={Math.min(contenido, 760)}
                elegida={elegida}
                alElegir={(r) => setElegida(r === elegida ? null : r)}
                alCentro={irAFicha}
              />
              <Text style={estilos.leyenda}>
                Línea continua: trato de taller o de clases. A rayas: influencia. A puntos: vivieron en el mismo tiempo.
              </Text>
            </View>

            <View>
              <Text style={personalEstilos.subtitulo} accessibilityRole="header">
                Sus obras
              </Text>
              <ObrasEnFila obras={obrasDeArtista(id)} />
            </View>

            {cercanos.length > 0 && (
              <View>
                <Text style={personalEstilos.subtitulo} accessibilityRole="header">
                  Otros artistas de su época
                </Text>
                <Text style={personalEstilos.cuenta}>Vivieron en los mismos años. No consta que tuvieran relación.</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.cercanos}>
                  {cercanos.map((a) => (
                    <Link key={a.id} href={arbolDe(a.id)} asChild>
                      <Pressable accessibilityLabel={`Relaciones de ${a.nombre}`} style={estilos.cercano}>
                        <View style={{ height: 96, justifyContent: 'flex-end' }}>
                          <Cuadro pieza={caraDe(a)} ancho={92} alto={96} grosor={8} />
                        </View>
                        <Text style={estilos.cercanoNombre} numberOfLines={2}>
                          {a.nombre}
                        </Text>
                      </Pressable>
                    </Link>
                  ))}
                </ScrollView>
              </View>
            )}

            <View>
              <Text style={personalEstilos.nota}>Cada relación sale de las fuentes que se citan en la ficha de {artista.nombre}.</Text>
              <Link href={{ pathname: '/artista/[id]', params: { id } }} style={[ficha.fuente, { alignSelf: 'flex-start' }]}>
                Ver la ficha y sus fuentes
              </Link>
            </View>
          </View>
        )}
      </Pagina>
      {elegida && <Lazo relacion={elegida} de={artista} alCerrar={() => setElegida(null)} />}
    </View>
  );
}

const estilos = StyleSheet.create({
  pista: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, color: color.marfil, textAlign: 'center', marginBottom: 14 },
  leyenda: {
    maxWidth: 420,
    fontFamily: letra.texto,
    fontSize: 14,
    lineHeight: 20,
    color: color.beige,
    textAlign: 'center',
    marginTop: 10,
  },
  cercanos: { gap: 14, paddingTop: 14 },
  cercano: { width: 96, alignItems: 'center' },
  cercanoNombre: { fontFamily: letra.texto, fontSize: 14, lineHeight: 17, color: color.marfil, textAlign: 'center', marginTop: 7 },
  lazo: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 16,
    paddingHorizontal: 18,
    backgroundColor: '#0f1c30',
    borderTopWidth: 2,
    borderTopColor: color.oro,
    boxShadow: '0px -14px 34px rgba(3, 8, 16, 0.6)',
  },
  lazoDentro: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: 14 },
  lazoTipo: { fontFamily: letra.texto, fontSize: 14, lineHeight: 19, color: color.beige },
  lazoNombre: { fontFamily: letra.titulo, fontSize: 25, lineHeight: 28, color: color.oroClaro },
  lazoTexto: { fontFamily: letra.texto, fontSize: 16, lineHeight: 23, color: color.marfil, marginTop: 3 },
});
