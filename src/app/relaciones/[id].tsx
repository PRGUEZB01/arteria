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
        <View>
          <View style={{ paddingHorizontal: 44 }} accessibilityLiveRegion="polite">
            <Text style={estilos.lazoTipo}>
              {TIPO[relacion.tipo]} {de.nombre}
            </Text>
            <Text style={estilos.lazoNombre}>{relacion.nombre}</Text>
            <Text style={estilos.lazoTexto}>{relacion.texto}</Text>
          </View>
          <View style={estilos.cerrar}>
            <BotonRedondo etiqueta="Cerrar" alPulsar={alCerrar}>
              <IconoCerrar tinta={color.cal} medida={20} />
            </BotonRedondo>
          </View>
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
  if (!artista) return <Redirect href="/relaciones" />;
  const cercanos = deSuTiempo(id).slice(0, 10);
  const irAFicha = () => router.push({ pathname: '/artista/[id]', params: { id } });
  return (
    <View style={{ flex: 1 }}>
      <Pagina
        titulo="Relaciones"
        volverA="/relaciones"
        // Vuelve a la lista de artistas aunque se hayan visto varios árboles seguidos.
        derecha={
          <View style={{ paddingRight: 10 }}>
            <Boton texto="Elegir otro artista" alPulsar={() => router.dismissTo('/relaciones')} />
          </View>
        }>
        {({ contenido }) => (
          <View style={{ gap: 34, paddingBottom: elegida ? 170 : 0 }}>
            <View>
              <Text style={estilos.pista}>Toca un nombre para saber qué los une</Text>
              <View style={{ alignItems: 'center' }}>
              <Arbol
                artista={artista}
                relaciones={relacionesDe(id)}
                ancho={Math.min(contenido, 760)}
                elegida={elegida}
                alElegir={(r) => setElegida(r === elegida ? null : r)}
                alCentro={irAFicha}
              />
              </View>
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
              <Link href={{ pathname: '/artista/[id]', params: { id } }} style={[ficha.fuente, { alignSelf: 'center' }]}>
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
  pista: { fontFamily: letra.texto, fontSize: 17, lineHeight: 24, color: color.bruma, marginBottom: 18, textAlign: 'center' },
  leyenda: { maxWidth: 480, alignSelf: 'center', fontFamily: letra.texto, fontSize: 15, lineHeight: 21, color: color.bruma, marginTop: 14, textAlign: 'center' },
  cercanos: { flexGrow: 1, justifyContent: 'center', gap: 16, paddingTop: 14 },
  cercano: { width: 96, alignItems: 'center' },
  cercanoNombre: { fontFamily: letra.texto, fontSize: 15, lineHeight: 18, color: color.cal, marginTop: 8, textAlign: 'center' },
  lazo: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 18, paddingHorizontal: 20, backgroundColor: color.hoja },
  cerrar: { position: 'absolute', right: -8, top: -8 },
  lazoDentro: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: 10 },
  lazoTipo: { fontFamily: letra.texto, fontSize: 16, lineHeight: 21, color: color.bruma, textAlign: 'center' },
  lazoNombre: { fontFamily: letra.titulo, fontSize: 28, lineHeight: 31, letterSpacing: -0.6, color: color.cal, textAlign: 'center' },
  lazoTexto: { fontFamily: letra.texto, fontSize: 17, lineHeight: 25, color: color.cal, marginTop: 5, textAlign: 'center' },
});
