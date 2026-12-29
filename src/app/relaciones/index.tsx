import { useFocusEffect } from 'expo-router';
import { useCallback, useDeferredValue, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ARTISTAS_POR_MOVIMIENTO, buscarArtistas } from '@/data/catalogo';
import { Pagina } from '@/features/personal/pagina';
import { ElegirArtista, type GrupoArtistas } from '@/features/relaciones/elegir-artista';
import { Boton } from '@/ui/boton';
import { Buscador } from '@/ui/buscador';
import { Filtro } from '@/ui/filtro';
import { color, letra } from '@/ui/tema';

/** Primero se elige el artista; al tocarlo se abre su árbol de relaciones. */
export default function ElegirRelaciones() {
  const [texto, setTexto] = useState('');
  const [movimiento, setMovimiento] = useState('');
  // Al volver para elegir a otro, la lista está entera otra vez.
  useFocusEffect(useCallback(() => () => setTexto(''), []));
  // La lista espera un instante a que se termine de escribir, para que el teclado no se atasque.
  const buscado = useDeferredValue(texto).trim();
  const hallados = buscado ? buscarArtistas(buscado) : undefined;
  const grupos: GrupoArtistas[] = hallados
    ? [{ id: 'hallados', artistas: hallados.artistas }]
    : ARTISTAS_POR_MOVIMIENTO.filter((m) => !movimiento || m.id === movimiento);
  const filtros = [{ id: '', nombre: 'Todos' }, ...ARTISTAS_POR_MOVIMIENTO].map((m) => (
    <Filtro key={m.id} texto={m.nombre} activo={m.id === movimiento} alPulsar={() => setMovimiento(m.id)} />
  ));
  return (
    <Pagina
      titulo="Relaciones entre artistas"
      volverA="/explorar"
      cabecera={(contenido) => (
        <>
          <Text style={estilos.pista}>Elige un artista para ver de quién aprendió y a quién influyó</Text>
          <Buscador valor={texto} alEscribir={setTexto} pista="Buscar un artista" />
          {/* Al buscar se mira en todos los movimientos, así que los filtros sobran. */}
          {!buscado &&
            (contenido >= 900 ? (
              <View style={estilos.filtros}>{filtros}</View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={estilos.deslizar} contentContainerStyle={estilos.enLinea}>
                {filtros}
              </ScrollView>
            ))}
          {hallados?.parecidos && hallados.artistas.length > 0 && (
            <Text style={estilos.nota}>No hay nadie con «{buscado}». Esto es lo más parecido.</Text>
          )}
        </>
      )}>
      {(hueco) =>
        hallados?.artistas.length === 0 ? (
          <View style={estilos.vacio}>
            <Text style={estilos.vacioTexto}>No hay ningún artista así en la colección</Text>
            <Boton texto="Ver todos" principal alPulsar={() => setTexto('')} />
          </View>
        ) : (
          <View style={hallados && { paddingTop: 18 }}>
            <ElegirArtista grupos={grupos} contenido={hueco.contenido} scroll={hueco.scroll} arriba={hueco.arriba} vista={hueco.alto} />
          </View>
        )
      }
    </Pagina>
  );
}

const estilos = StyleSheet.create({
  pista: { fontFamily: letra.texto, fontSize: 17, lineHeight: 24, color: color.bruma, marginTop: 8, textAlign: 'center' },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 24, marginTop: 12 },
  // Llega hasta los bordes de la pantalla, para que se vea que hay más a los lados.
  deslizar: { marginHorizontal: -20, marginTop: 12 },
  enLinea: { paddingHorizontal: 20, gap: 22 },
  nota: { fontFamily: letra.texto, fontSize: 17, lineHeight: 24, color: color.cal, marginTop: 14, textAlign: 'center' },
  vacio: { alignItems: 'center', gap: 18, paddingTop: 30 },
  vacioTexto: { fontFamily: letra.titulo, fontSize: 28, lineHeight: 32, letterSpacing: -0.6, color: color.cal, textAlign: 'center' },
});
