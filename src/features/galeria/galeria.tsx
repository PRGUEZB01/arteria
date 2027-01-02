import { type Href, Link, useRouter } from 'expo-router';
import { type ReactNode, useDeferredValue, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedRef, useScrollViewOffset } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { encontrarObras, sugerir } from '@/data/catalogo';
import { filtrosDe, idDeLista } from '@/data/salas';
import { BotonContemplar } from '@/features/contemplar/boton-contemplar';
import { Boton } from '@/ui/boton';
import { Buscador } from '@/ui/buscador';
import { Desplegable } from '@/ui/desplegable';
import { useHueco } from '@/ui/hueco';
import { Pared } from '@/ui/pared';
import { color, letra } from '@/ui/tema';

import { cambiarBusqueda, limpiarBusqueda, useBusqueda } from './filtros';
import { Muro } from './muro';
import { Selectores } from './selectores';
import { Sugerencias } from './sugerencias';

const cuantas = (n: number) => (n === 1 ? '1 obra' : `${n} obras`);

function Accion({ texto, alPulsar }: { texto: string; alPulsar: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={alPulsar}>
      <Text style={estilos.enlace}>{texto}</Text>
    </Pressable>
  );
}

interface Props {
  /** «explorar» para toda la colección, o el identificador de una sala, un museo, un movimiento o un siglo. */
  id: string;
  titulo: string;
  detalle?: string;
  izquierda?: ReactNode;
}

/** Obras en columnas, con buscador y filtros. */
export function Galeria({ id, titulo, detalle, izquierda }: Props) {
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const lista = useAnimatedRef<Animated.ScrollView>();
  const scroll = useScrollViewOffset(lista);
  const [hueco, medir] = useHueco();
  const [cabecera, setCabecera] = useState(240);
  const [conMenciones, setConMenciones] = useState(false);
  const { texto, filtros } = useBusqueda(id);
  // La lista espera un instante a que se termine de escribir, para que el teclado no se atasque.
  const buscado = useDeferredValue(texto);

  const todo = id === 'explorar';
  // Explorar recuerda la búsqueda mientras la app esté abierta. Las demás galerías empiezan limpias.
  useEffect(() => (todo ? undefined : () => limpiarBusqueda(id)), [id, todo]);

  const fijos = filtrosDe(id);
  const { obras: directas, mencionan, parecidos } = encontrarObras(buscado, { ...filtros, ...fijos });
  // En un museo con dos o tres obras no hace falta buscar ni filtrar.
  const pocas = !todo && encontrarObras('', fijos).obras.length < 8;
  const soloMenciones = !directas.length && mencionan.length > 0;
  const obras = conMenciones || soloMenciones ? [...directas, ...mencionan] : directas;
  const buscando = Boolean(texto.trim());
  const puestos = Object.values(filtros).filter(Boolean).length;
  const filtrando = puestos > 0;
  const recorrido = buscando || filtrando ? idDeLista(obras) : todo ? 'todas' : id;
  const contenido = Math.min(hueco.ancho, 1240) - 40;
  const escribir = (t: string) => {
    cambiarBusqueda(id, { texto: t });
    setConMenciones(false);
  };

  return (
    <View style={estilos.pagina} onLayout={medir}>
      <Pared style={StyleSheet.absoluteFill} />
      {hueco.ancho > 0 && (
        <Animated.ScrollView
          ref={lista}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: margen.top + 8, paddingBottom: margen.bottom + 110, paddingHorizontal: 20 }}>
          <View style={{ width: contenido, alignSelf: 'center' }}>
            <View onLayout={(e) => setCabecera(e.nativeEvent.layout.height + margen.top + 8)}>
              <View style={estilos.barra}>
                {izquierda ? <View style={estilos.volver}>{izquierda}</View> : <View />}
                {obras.length > 0 && <BotonContemplar obra={obras[0].id} sala={recorrido} />}
              </View>
              <Text style={estilos.titulo} accessibilityRole="header">
                {titulo}
              </Text>
              {detalle && <Text style={estilos.detalle}>{detalle}</Text>}

              {!pocas && (
                <Buscador valor={texto} alEscribir={escribir} pista={todo ? 'Obra, artista, museo, época…' : 'Buscar aquí'} />
              )}
              {todo && <Sugerencias lista={sugerir(buscado, parecidos)} />}
              {!pocas && (
                <Desplegable titulo={puestos ? `Filtros (${puestos})` : 'Filtros'}>
                  <Selectores galeria={id} filtros={filtros} fijos={fijos} contenido={contenido} />
                </Desplegable>
              )}

              <View style={estilos.resumen}>
                {/* En «Explorar», sin buscar nada, el número de obras no dice nada. */}
                {(!todo || buscando || filtrando) && (
                  <Text style={estilos.cuenta} accessibilityLiveRegion="polite">
                    {cuantas(obras.length)}
                  </Text>
                )}
                {filtrando && <Accion texto="Quitar filtros" alPulsar={() => cambiarBusqueda(id, { filtros: {} })} />}
                {todo && !buscando && !filtrando
                  ? (
                      [
                        ['Los artistas', '/artistas'],
                        ['Relaciones entre artistas', '/relaciones'],
                      ] as [string, Href][]
                    ).map(([t, href]) => (
                      <Link key={t} href={href} style={estilos.enlace}>
                        {t}
                      </Link>
                    ))
                  : obras.length > 0 && (
                      <Accion
                        texto="Recorrer en sala"
                        alPulsar={() => router.push({ pathname: '/sala/[categoria]', params: { categoria: recorrido } })}
                      />
                    )}
              </View>
              {parecidos && obras.length > 0 && (
                <Text style={estilos.nota}>No hay nada con «{buscado.trim()}». Esto es lo más parecido.</Text>
              )}
              {soloMenciones && <Text style={estilos.nota}>No está en ningún título, pero la ficha de estas obras lo menciona.</Text>}
            </View>
            {obras.length > 0 ? (
              <>
                <Muro obras={obras} contenido={contenido} scroll={scroll} arriba={cabecera} vista={hueco.alto} busqueda />
                {!soloMenciones && !conMenciones && mencionan.length > 0 && (
                  <Boton
                    texto={
                      mencionan.length === 1
                        ? 'Otra obra lo menciona en su ficha'
                        : `Otras ${mencionan.length} obras lo mencionan en su ficha`
                    }
                    alPulsar={() => setConMenciones(true)}
                  />
                )}
              </>
            ) : (
              <View style={estilos.vacio}>
                <Text style={estilos.vacioTexto}>No hay ninguna obra así en la colección</Text>
                <Boton texto="Empezar de nuevo" principal alPulsar={() => limpiarBusqueda(id)} />
              </View>
            )}
          </View>
        </Animated.ScrollView>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: color.noche },
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginRight: -10 },
  volver: { marginLeft: -12 },
  titulo: { fontFamily: letra.titulo, fontSize: 42, lineHeight: 44, letterSpacing: -1.2, color: color.cal, marginTop: 6, textAlign: 'center' },
  detalle: { fontFamily: letra.texto, fontSize: 17, lineHeight: 23, color: color.bruma, marginTop: 4, textAlign: 'center' },
  resumen: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 22, marginTop: 10, marginBottom: 10 },
  enlace: { fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 21, paddingVertical: 11, color: color.cal, textDecorationLine: 'underline', textAlign: 'center' },
  cuenta: { fontFamily: letra.texto, fontSize: 16, lineHeight: 21, paddingVertical: 11, color: color.bruma, textAlign: 'center' },
  nota: { fontFamily: letra.texto, fontSize: 17, lineHeight: 24, color: color.cal, marginBottom: 16, textAlign: 'center' },
  vacio: { alignItems: 'center', gap: 18, paddingTop: 30 },
  vacioTexto: { fontFamily: letra.titulo, fontSize: 28, lineHeight: 32, letterSpacing: -0.6, color: color.cal, textAlign: 'center' },
});
