import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { aniosDe, caraDe } from '@/data/catalogo';
import type { Artista } from '@/data/tipos';
import { useCerca } from '@/ui/cerca';
import { Cuadro } from '@/ui/cuadro';
import { color, letra, TOPE_LETRA } from '@/ui/tema';

export interface GrupoArtistas {
  id: string;
  /** Sin nombre no lleva título: es lo que se ha encontrado al buscar. */
  nombre?: string;
  artistas: Artista[];
}

interface Props {
  grupos: GrupoArtistas[];
  contenido: number;
  scroll: SharedValue<number>;
  /** Distancia desde el principio de la página hasta la lista. */
  arriba: number;
  vista: number;
}

const HUECO = 14;
const TITULO = 74;
/** Dos líneas de nombre, una de años y el aire hasta la fila siguiente. */
const PIE = 86;

function Retrato({ artista, ancho, alto }: { artista: Artista; ancho: number; alto: number }) {
  return (
    <View style={{ width: ancho, height: alto + PIE }}>
      <Link href={{ pathname: '/relaciones/[id]', params: { id: artista.id } }} asChild>
        <Pressable accessibilityLabel={`${artista.nombre}, ${aniosDe(artista)}. Ver sus relaciones`} style={estilos.artista}>
          <View style={{ height: alto, justifyContent: 'flex-end' }}>
            <Cuadro pieza={caraDe(artista)} ancho={ancho} alto={alto} grosor={8} />
          </View>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.nombre}>
            {artista.nombre}
          </Text>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.anios}>
            {aniosDe(artista)}
          </Text>
        </Pressable>
      </Link>
    </View>
  );
}

/** Los artistas colgados en filas, reunidos por movimiento. Al tocar uno se abre su árbol de relaciones. */
export function ElegirArtista({ grupos, contenido, scroll, arriba, vista }: Props) {
  const cerca = useCerca(scroll, arriba, vista);
  const columnas = contenido >= 900 ? 7 : contenido >= 560 ? 5 : 3;
  const ancho = Math.floor((contenido - HUECO * (columnas - 1)) / columnas);
  const alto = Math.round(ancho * 1.16);
  let y = 0;
  return (
    <>
      {grupos.map((g) => {
        const filas = Array.from({ length: Math.ceil(g.artistas.length / columnas) }, (_, i) => g.artistas.slice(i * columnas, (i + 1) * columnas));
        const desde = y + (g.nombre ? TITULO : 0);
        y = desde + filas.length * (alto + PIE);
        return (
          <View key={g.id}>
            {g.nombre && (
              <View style={estilos.titulo}>
                <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.movimiento} accessibilityRole="header">
                  {g.nombre}
                </Text>
              </View>
            )}
            {filas.map((fila, i) => (
              // Lejos de la vista solo se guarda el sitio de la fila.
              <View key={fila[0].id} style={[estilos.fila, { height: alto + PIE }]}>
                {cerca(desde + i * (alto + PIE), alto + PIE) &&
                  fila.map((a) => <Retrato key={a.id} artista={a} ancho={ancho} alto={alto} />)}
              </View>
            ))}
          </View>
        );
      })}
    </>
  );
}

const estilos = StyleSheet.create({
  titulo: { height: TITULO, justifyContent: 'center' },
  movimiento: { fontFamily: letra.titulo, fontSize: 25, lineHeight: 29, letterSpacing: -0.5, color: color.cal, textAlign: 'center' },
  fila: { flexDirection: 'row', justifyContent: 'center', gap: HUECO },
  artista: { alignItems: 'center' },
  nombre: { fontFamily: letra.textoFuerte, fontSize: 15, lineHeight: 18, color: color.cal, marginTop: 9, textAlign: 'center' },
  anios: { fontFamily: letra.texto, fontSize: 14, lineHeight: 18, color: color.bruma, marginTop: 1, textAlign: 'center' },
});
