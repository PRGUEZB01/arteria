import { type Href, Link, useFocusEffect, useRouter } from 'expo-router';
import { type ReactNode, useCallback, useDeferredValue, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedRef, useScrollViewOffset } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { encontrarObras, listaArtistas, sugerir } from '@/data/catalogo';
import { filtrosDe, idDeLista } from '@/data/salas';
import { BotonContemplar } from '@/features/contemplar/boton-contemplar';
import { recoger } from '@/features/contemplar/memoria';
import { Boton } from '@/ui/boton';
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
  const [hueco, setHueco] = useState({ ancho: 0, alto: 0 });
  const [cabecera, setCabecera] = useState(240);
  const [escribiendo, setEscribiendo] = useState(false);
  const [conMenciones, setConMenciones] = useState(false);
  const { texto, filtros } = useBusqueda(id);
  // La lista espera un instante a que se termine de escribir, para que el teclado no se atasque.
  const buscado = useDeferredValue(texto);

  // La galería no continúa el recorrido del modo «solo la obra»: lo olvida al volver.
  useFocusEffect(
    useCallback(() => {
      recoger();
    }, []),
  );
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
  const contenido = Math.min(hueco.ancho, 1240) - 28;
  const escribir = (t: string) => {
    cambiarBusqueda(id, { texto: t });
    setConMenciones(false);
  };

  return (
    <View style={estilos.pagina} onLayout={(e) => setHueco({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}>
      <Pared style={StyleSheet.absoluteFill} />
      {hueco.ancho > 0 && (
        <Animated.ScrollView
          ref={lista}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: margen.top + 8, paddingBottom: margen.bottom + 110, paddingHorizontal: 14 }}>
          <View style={{ width: contenido, alignSelf: 'center' }}>
            <View onLayout={(e) => setCabecera(e.nativeEvent.layout.height + margen.top + 8)}>
              <View style={estilos.barra}>
                <View style={estilos.lado}>{izquierda}</View>
                <View style={{ flex: 1 }}>
                  <Text style={estilos.titulo} accessibilityRole="header">
                    {titulo}
                  </Text>
                  {detalle && <Text style={estilos.detalle}>{detalle}</Text>}
                </View>
                <View style={estilos.lado}>{obras.length > 0 && <BotonContemplar obra={obras[0].id} sala={recorrido} />}</View>
              </View>

              {!pocas && (
                <View style={[estilos.caja, escribiendo && { borderColor: color.oroClaro }]}>
                  <IconoExplorar tinta={color.beige} medida={20} />
                  <TextInput
                    value={texto}
                    onChangeText={escribir}
                    onFocus={() => setEscribiendo(true)}
                    onBlur={() => setEscribiendo(false)}
                    placeholder={todo ? 'Obra, artista, museo, época…' : 'Buscar aquí'}
                    placeholderTextColor={color.beige}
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
                      <IconoCerrar tinta={color.beige} medida={18} />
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
  barra: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  lado: { width: 44 },
  titulo: { fontFamily: letra.titulo, fontSize: 30, lineHeight: 34, color: color.oroClaro, textAlign: 'center' },
  detalle: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.beige, textAlign: 'center' },
  caja: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    marginTop: 10,
    paddingLeft: 14,
    backgroundColor: 'rgba(9, 15, 26, 0.86)',
    borderWidth: 1,
    borderColor: color.oroOscuro,
  },
  entrada: { flex: 1, height: 44, minWidth: 0, fontFamily: letra.texto, fontSize: 16, color: color.marfil },
  borrar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  resumen: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 18, marginTop: 4, marginBottom: 6 },
  enlace: {
    fontFamily: letra.textoFuerte,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 12,
    color: color.oroClaro,
    textDecorationLine: 'underline',
  },
  cuenta: { flexGrow: 1, fontFamily: letra.texto, fontSize: 15, lineHeight: 20, paddingVertical: 12, color: color.beige },
  nota: { fontFamily: letra.texto, fontSize: 15, lineHeight: 21, color: color.marfil, marginBottom: 14 },
  vacio: { alignItems: 'center', gap: 16, paddingTop: 50 },
  vacioTexto: { fontFamily: letra.titulo, fontSize: 24, lineHeight: 28, color: color.marfil, textAlign: 'center' },
});
