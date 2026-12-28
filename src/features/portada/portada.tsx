import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CATEGORIAS, obraPorId, obrasDe, piezaDeObra } from '@/data/catalogo';
import type { Pieza } from '@/data/tipos';
import { Cuadro } from '@/ui/cuadro';
import { Marco } from '@/ui/marco';
import { color, letra, TOPE_LETRA } from '@/ui/tema';

interface Hueco {
  ancho: number;
  alto: number;
}

const GROSOR = 13;

/** Las cuatro puertas de la casa llevan marco dorado, también la de esculturas. */
const dorada = (p: Pieza): Pieza => (p.marco === 'moderno' ? { ...p, marco: 'gallones' } : p);

/** Entrada de la casa: las cuatro salas. Sin nombre ni lema, por deseo expreso. */
export function Portada({ ancho, alto }: Hueco) {
  const apaisado = ancho > alto;
  const columnas = apaisado ? 4 : 2;
  const w = Math.min((ancho - 76) / columnas - 14, apaisado ? 210 : 190);
  const altoUtil = alto - (apaisado ? 158 : 328);
  const h = Math.max(70, Math.min(w * 1.25, altoUtil / (4 / columnas) - 62));
  return (
    <View style={estilos.centro}>
      <View style={[estilos.rejilla, { maxWidth: (w + 14) * columnas, rowGap: 22 }]}>
        {CATEGORIAS.map((c, i) => {
          const obra = obraPorId(c.portada);
          return (
            <Animated.View key={c.id} entering={FadeInDown.delay(200 + i * 110).duration(600)} style={{ width: w }}>
              <Link href={{ pathname: '/sala/[categoria]', params: { categoria: c.id } }} asChild>
                <Pressable style={estilos.puerta}>
                  {obra && (
                    <View style={{ height: h, justifyContent: 'flex-end' }}>
                      <Cuadro pieza={dorada(piezaDeObra(obra))} ancho={w} alto={h} grosor={GROSOR} />
                    </View>
                  )}
                  <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilos.categoria, w < 156 && { fontSize: 19 }]}>
                    {c.nombre}
                  </Text>
                  <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.texto}>
                    {obrasDe(c.id).length} obras
                  </Text>
                </Pressable>
              </Link>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

/** Al lado de la entrada: un marco iluminado y vacío para la sección que está por llegar. */
export function SeccionMusica({ ancho, alto }: Hueco) {
  const w = Math.round(Math.min(ancho * 0.72, 460, alto * 0.8));
  const h = Math.round(w * (alto < 480 ? 0.5 : 0.78));
  return (
    <View style={estilos.centro}>
      <Marco ancho={w} alto={h} grosor={26} modelo="laurel">
        <View style={estilos.lienzo}>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.seccion} accessibilityRole="header">
            Sección de música
          </Text>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.pronto}>
            - próximamente -
          </Text>
        </View>
      </Marco>
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 96, pointerEvents: 'box-none' },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 14 },
  puerta: { alignItems: 'center' },
  categoria: { fontFamily: letra.titulo, fontSize: 23, lineHeight: 26, letterSpacing: -0.5, color: color.cal, marginTop: 10, textAlign: 'center' },
  texto: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: '#cdd7e4', textAlign: 'center' },
  lienzo: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 18, backgroundColor: color.hoja },
  seccion: { fontFamily: letra.titulo, fontSize: 38, lineHeight: 39, letterSpacing: -1, color: color.cal, textAlign: 'center' },
  pronto: { fontFamily: letra.texto, fontSize: 19, lineHeight: 26, color: color.bruma, textAlign: 'center' },
});
