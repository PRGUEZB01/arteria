import { type Href, Link, useRouter } from 'expo-router';
import { type ReactNode, useDeferredValue, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedRef, useScrollViewOffset } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { encontrarObras, listaArtistas, sugerir } from '@/data/catalogo';
import { filtrosDe, idDeLista } from '@/data/salas';
import { BotonContemplar } from '@/features/contemplar/boton-contemplar';
import { Boton } from '@/ui/boton';
import { useHueco } from '@/ui/hueco';
import { SIN_BORDE } from '@/ui/entrada';
import { IconoCerrar, IconoExplorar } from '@/ui/iconos';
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
  const [escribiendo, setEscribiendo] = useState(false);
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
  const filtrando = Object.values(filtros).some(Boolean);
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
                <View style={[estilos.caja, escribiendo && { borderBottomColor: color.cal }]}>
                  <View style={estilos.lupa}>
                    <IconoExplorar tinta={color.bruma} medida={20} />
                  </View>
                  <TextInput
                    value={texto}
                    onChangeText={escribir}
                    onFocus={() => setEscribiendo(true)}
                    onBlur={() => setEscribiendo(false)}
                    placeholder={todo ? 'Obra, artista, museo, época…' : 'Buscar aquí'}
                    placeholderTextColor={color.bruma}
                    accessibilityLabel="Buscar"
                    autoCorrect={false}
                    returnKeyType="search"
                    style={[estilos.entrada, SIN_BORDE]}
                  />
                  {texto !== '' && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Borrar lo escrito"
                      onPress={() => escribir('')}
                      style={estilos.borrar}>
                      <IconoCerrar tinta={color.bruma} medida={18} />
                    </Pressable>
                  )}
                </View>
              )}
              {todo && <Sugerencias lista={sugerir(buscado, parecidos)} />}
              {!pocas && <Selectores galeria={id} filtros={filtros} fijos={fijos} contenido={contenido} />}

              <View style={estilos.resumen}>
                <Text style={estilos.cuenta} accessibilityLiveRegion="polite">
                  {cuantas(obras.length)}
                </Text>
                {filtrando && <Accion texto="Quitar filtros" alPulsar={() => cambiarBusqueda(id, { filtros: {} })} />}
                {todo && !buscando && !filtrando
                  ? (
                      [
                        [`Los ${listaArtistas().length} artistas`, '/artistas'],
                        ['Relaciones', { pathname: '/relaciones/[id]', params: { id: 'velazquez' } }],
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
                <Muro obras={obras} contenido={contenido} scroll={scroll} arriba={cabecera} vista={hueco.alto} />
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
  caja: { justifyContent: 'center', minHeight: 54, marginTop: 14, borderBottomWidth: 2, borderBottomColor: color.bruma },
  lupa: { position: 'absolute', left: 0 },
  entrada: { height: 50, paddingHorizontal: 44, minWidth: 0, fontFamily: letra.titulo, fontSize: 21, letterSpacing: -0.3, color: color.cal, textAlign: 'center' },
  borrar: { position: 'absolute', right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  resumen: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 22, marginTop: 10, marginBottom: 10 },
  enlace: { fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 21, paddingVertical: 11, color: color.cal, textDecorationLine: 'underline', textAlign: 'center' },
  cuenta: { fontFamily: letra.texto, fontSize: 16, lineHeight: 21, paddingVertical: 11, color: color.bruma, textAlign: 'center' },
  nota: { fontFamily: letra.texto, fontSize: 17, lineHeight: 24, color: color.cal, marginBottom: 16, textAlign: 'center' },
  vacio: { alignItems: 'center', gap: 18, paddingTop: 30 },
  vacioTexto: { fontFamily: letra.titulo, fontSize: 28, lineHeight: 32, letterSpacing: -0.6, color: color.cal, textAlign: 'center' },
});
