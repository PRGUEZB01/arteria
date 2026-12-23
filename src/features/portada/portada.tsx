import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { artistasDestacados, caraDe, CATEGORIAS, listaArtistas, obraPorId, piezaDeObra } from '@/data/catalogo';
import { Cuadro } from '@/ui/cuadro';
import { color, letra, TOPE_LETRA } from '@/ui/tema';

interface Hueco {
  ancho: number;
  alto: number;
}

const GROSOR = 11;

/** Entrada de la casa: el nombre y las cuatro salas. */
export function Portada({ ancho, alto }: Hueco) {
  const apaisado = ancho > alto;
  const columnas = apaisado ? 4 : 2;
  const w = Math.min((ancho - 76) / columnas - 14, apaisado ? 210 : 190);
  const altoUtil = alto - (apaisado ? 170 : 330);
  const h = Math.max(70, Math.min(w * 1.1, altoUtil / (4 / columnas) - 54));
  return (
    <View style={estilos.centro}>
      <Animated.View entering={FadeIn.duration(900)} style={{ alignItems: 'center', marginBottom: apaisado ? 10 : 20 }}>
        <Text
          maxFontSizeMultiplier={TOPE_LETRA}
          style={[estilos.nombre, { fontSize: Math.min(62, ancho * 0.145) }]}
          accessibilityRole="header">
          ARTÉRIA
        </Text>
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.lema}>
          Una colección privada de arte
        </Text>
      </Animated.View>
      <View style={[estilos.rejilla, { maxWidth: (w + 14) * columnas }]}>
        {CATEGORIAS.map((c, i) => {
          const obra = obraPorId(c.portada);
          return (
            <Animated.View key={c.id} entering={FadeInDown.delay(200 + i * 110).duration(600)} style={{ width: w }}>
              <Link href={{ pathname: '/sala/[categoria]', params: { categoria: c.id } }} asChild>
                <Pressable style={estilos.puerta}>
                  {obra && (
                    <View style={{ height: h, justifyContent: 'flex-end' }}>
                      <Cuadro pieza={{ ...piezaDeObra(obra), escultura: false }} ancho={w} alto={h} grosor={GROSOR} />
                    </View>
                  )}
                  <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.categoria}>
                    {c.nombre}
                  </Text>
                  {!apaisado || alto > 480 ? (
                    <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.texto}>
                      {c.texto}
                    </Text>
                  ) : null}
                </Pressable>
              </Link>
            </Animated.View>
          );
        })}
      </View>
      <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.pista}>
        Desliza para entrar
      </Text>
    </View>
  );
}

/** Última parada: artistas destacados. Cada uno abre su ficha. */
export function Artistas({ ancho, alto }: Hueco) {
  const lista = artistasDestacados();
  const columnas = ancho > alto ? 6 : 3;
  // En horizontal, con poca altura, los cuadros se encogen para que quepa todo.
  const w = Math.min((ancho - 72) / columnas - 12, 150, ancho > alto ? (alto - 265) / 1.25 : 150);
  return (
    <View style={estilos.centro}>
      <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.titulo} accessibilityRole="header">
        Artistas destacados
      </Text>
      <View style={[estilos.rejilla, { maxWidth: (w + 14) * columnas, rowGap: 22 }]}>
        {lista.map((artista) => (
          <Link key={artista.id} href={{ pathname: '/artista/[id]', params: { id: artista.id } }} asChild>
            <Pressable accessibilityLabel={`Ficha de ${artista.nombre}`} style={StyleSheet.flatten([estilos.puerta, { width: w }])}>
              <View style={{ height: w * 1.25, justifyContent: 'flex-end' }}>
                <Cuadro pieza={caraDe(artista)} ancho={w} alto={w * 1.25} grosor={GROSOR} />
              </View>
              <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.artista}>
                {artista.nombre}
              </Text>
            </Pressable>
          </Link>
        ))}
      </View>
      <Link href="/artistas" style={estilos.todos}>
        Ver los {listaArtistas().length} artistas
      </Link>
      <Link href={{ pathname: '/relaciones/[id]', params: { id: 'velazquez' } }} style={[estilos.todos, { marginTop: 0 }]}>
        Cómo se relacionan
      </Link>
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 96 },
  nombre: { fontFamily: letra.titulo, letterSpacing: 8, paddingLeft: 8, color: color.oroClaro },
  lema: { fontFamily: letra.texto, fontSize: 16, color: color.marfil },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 14 },
  puerta: { alignItems: 'center' },
  categoria: { fontFamily: letra.titulo, fontSize: 21, lineHeight: 23, color: color.oroClaro, marginTop: 7, textAlign: 'center' },
  texto: { fontFamily: letra.texto, fontSize: 13, lineHeight: 17, color: color.marfil, textAlign: 'center' },
  pista: { fontFamily: letra.texto, fontSize: 14, color: color.beige, marginTop: 14 },
  titulo: { fontFamily: letra.titulo, fontSize: 34, lineHeight: 38, color: color.oroClaro, marginBottom: 22, textAlign: 'center' },
  todos: {
    fontFamily: letra.textoFuerte,
    fontSize: 16,
    lineHeight: 22,
    paddingVertical: 12,
    marginTop: 12,
    color: color.oroClaro,
    textDecorationLine: 'underline',
  },
  artista: { fontFamily: letra.titulo, fontSize: 18, lineHeight: 20, color: color.marfil, textAlign: 'center', marginTop: 8 },
});
