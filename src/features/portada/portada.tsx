import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CATEGORIAS, type DatosPuerta, MOVIMIENTOS_EN_SALA, obraPorId, obrasDe, piezaDeObra } from '@/data/catalogo';
import type { Pieza } from '@/data/tipos';
import { Cuadro } from '@/ui/cuadro';
import { Marco } from '@/ui/marco';
import { useOrdenador } from '@/ui/ordenador';
import { color, letra, TOPE_LETRA } from '@/ui/tema';

interface Hueco {
  ancho: number;
  alto: number;
}

const GROSOR = 13;

/** Las puertas de la casa llevan marco dorado, también la de esculturas. */
const dorada = (p: Pieza): Pieza => (p.marco === 'moderno' ? { ...p, marco: 'gallones' } : p);

/** Cuántas puertas van en cada fila: de una sola, grande, a las nueve de los movimientos. */
const porFila = (n: number, apaisado: boolean) => (apaisado ? (n > 5 ? Math.ceil(n / 2) : n) : n > 4 ? 3 : Math.min(n, 2));

/** Un grupo de salas, cada una con su puerta. Sin nombre ni lema, por deseo expreso. */
function Puertas({ ancho, alto, salas, conSiglos }: Hueco & { salas: DatosPuerta[]; conSiglos?: boolean }) {
  const apaisado = ancho > alto;
  const columnas = porFila(salas.length, apaisado);
  const sola = salas.length === 1;
  const w = Math.min((ancho - 76) / columnas - 14, sola ? 268 : apaisado ? 210 : 190);
  // Lo que ocupa el texto de cada puerta: las de los movimientos llevan nombres largos y su siglo.
  const pie = conSiglos ? (alto < 440 ? 114 : 108) : 62;
  // De pie, el grupo sube un poco para no pisar el suelo.
  const sube = conSiglos && !sola && !apaisado ? 36 : 0;
  const altoUtil = alto - (apaisado ? 158 : 328 - sube);
  const libre = sola ? alto * 0.46 - 40 : altoUtil / Math.ceil(salas.length / columnas) - pie;
  const h = Math.max(70, Math.min(w * 1.25, libre));
  return (
    <View style={[estilos.centro, { paddingBottom: 96 + sube * 1.3 }]}>
      <View style={[estilos.rejilla, { maxWidth: (w + 14) * columnas, rowGap: 22 }]}>
        {salas.map((c, i) => {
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
                  <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilos.categoria, w < 156 && { fontSize: 19 }, sola && estilos.sola, sola && { fontSize: Math.min(31, ancho * 0.075) }]}>
                    {c.nombre.replace('Siglo de Oro', 'Siglo\u00a0de\u00a0Oro')}
                  </Text>
                  {conSiglos && !sola && (
                    <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.texto}>
                      {c.texto}
                    </Text>
                  )}
                  <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.texto}>
                    {obrasDe(c.id).length} obras{sola && ` ${c.texto.replace('Siglos', 'de los siglos').replace('Siglo ', 'del siglo ')}`}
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

/** Entrada de la casa: las salas por movimientos. */
export function PortadaMovimientos(hueco: Hueco) {
  const ordenador = useOrdenador();
  return (
    <>
      <Puertas {...hueco} salas={MOVIMIENTOS_EN_SALA} conSiglos />
      {hueco.alto >= 440 && (
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.aviso}>
          {ordenador ? 'Pulsa la flecha para ver más salas' : 'Desliza para ver más salas'}
        </Text>
      )}
    </>
  );
}

/** Al lado, las cuatro primeras salas. */
export const Portada = (hueco: Hueco) => <Puertas {...hueco} salas={CATEGORIAS} />;

/** Al final: un marco iluminado y vacío para la sección que está por llegar. */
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
  sola: { fontSize: 31, lineHeight: 34, letterSpacing: -0.8, marginTop: 14, marginBottom: 2 },
  aviso: { position: 'absolute', left: 0, right: 0, bottom: 114, fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: '#cdd7e4', textAlign: 'center', pointerEvents: 'none' },
  texto: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: '#cdd7e4', textAlign: 'center' },
  lienzo: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 18, backgroundColor: color.hoja },
  seccion: { fontFamily: letra.titulo, fontSize: 38, lineHeight: 39, letterSpacing: -1, color: color.cal, textAlign: 'center' },
  pronto: { fontFamily: letra.texto, fontSize: 19, lineHeight: 26, color: color.bruma, textAlign: 'center' },
});
