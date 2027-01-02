import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated';

import { piezaDeObra } from '@/data/catalogo';
import type { ObraCompleta } from '@/data/tipos';
import { Corazon } from '@/features/personal/corazon';
import { enCartela } from '@/features/sala/medidas';
import { useCerca } from '@/ui/cerca';
import { Foto } from '@/ui/foto';
import { Marco } from '@/ui/marco';
import { color, letra, mayuscula, TOPE_LETRA } from '@/ui/tema';

const GROSOR = 13;
/** Lo que ocupa el texto de debajo, y lo que añade el corazón cuando se enseña. */
const PIE = 104;
const CORAZON = 42;
const HUECO = 20;
/** Alto de un renglón del título. Los pocos títulos que no caben en dos llevan un tercero. */
const RENGLON = 20;
const esLargo = (o: ObraCompleta, ancho: number) => enCartela(o).length * 8.4 > ancho * 1.85;

interface Colgado {
  obra: ObraCompleta;
  y: number;
  alto: number;
}

/** Reparte las obras en columnas, siempre en la más corta. Cada una conserva su proporción. */
function repartir(obras: ObraCompleta[], columnas: number, ancho: number, pie: number) {
  const pilas: { alto: number; obras: Colgado[] }[] = Array.from({ length: columnas }, () => ({ alto: 0, obras: [] }));
  for (const obra of obras) {
    const pila = pilas.reduce((a, b) => (b.alto < a.alto ? b : a));
    const p = obra.derechos.ancho / obra.derechos.alto;
    const alto = Math.round((ancho - GROSOR * 2) / p) + GROSOR * 2;
    pila.obras.push({ obra, y: pila.alto, alto });
    pila.alto += alto + pie + (esLargo(obra, ancho) ? RENGLON : 0);
  }
  return pilas;
}

function Tarjeta({
  colgado,
  ancho,
  pie,
  corazon,
  busqueda,
  scroll,
  arriba,
  vista,
}: {
  colgado: Colgado;
  ancho: number;
  pie: number;
  corazon?: boolean;
  busqueda?: boolean;
  scroll: SharedValue<number>;
  arriba: number;
  vista: number;
}) {
  const { obra, y, alto } = colgado;
  const largo = esLargo(obra, ancho);
  const quieto = useReducedMotion();
  // Al asomar por abajo, el cuadro se levanta hasta quedar colgado en la pared.
  const estilo = useAnimatedStyle(() => {
    if (quieto) return {};
    const t = interpolate(y + arriba - scroll.get(), [vista * 0.66, vista * 1.02], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: 1 - t * 0.75,
      transform: [{ perspective: 800 }, { translateY: t * 70 }, { rotateX: `${t * -34}deg` }, { scale: 1 - t * 0.08 }],
    };
  });
  const pieza = piezaDeObra(obra);
  const [w, h] = [ancho - GROSOR * 2, alto - GROSOR * 2];
  return (
    <Animated.View style={[{ position: 'absolute', top: y, width: ancho, height: alto + pie + (largo ? RENGLON : 0) }, estilo]}>
      <Link href={{ pathname: '/obra/[id]', params: busqueda ? { id: obra.id, desde: 'busqueda' } : { id: obra.id } }} asChild>
        <Pressable>
          <Marco ancho={w} alto={h} grosor={GROSOR} modelo={pieza.marco}>
            <Foto pieza={pieza} ancho={w} alto={h} />
          </Marco>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.titulo} numberOfLines={largo ? 3 : 2}>
            {enCartela(obra)}
          </Text>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.artista} numberOfLines={1}>
            {obra.artista.nombre}
          </Text>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.fecha} numberOfLines={1}>
            {obra.fecha ? mayuscula(obra.fecha) : 'Fecha desconocida'}
          </Text>
        </Pressable>
      </Link>
      {corazon && (
        <View style={[estilos.corazon, { top: alto + pie + (largo ? RENGLON : 0) - 58 }]}>
          <Corazon obra={obra} />
        </View>
      )}
    </Animated.View>
  );
}

interface Props {
  obras: ObraCompleta[];
  contenido: number;
  scroll: SharedValue<number>;
  /** Distancia desde el principio de la página hasta el muro. */
  arriba: number;
  vista: number;
  /** Enseña el corazón debajo de cada obra. Solo en Favoritos, para poder quitarlas; en las demás está en la ficha. */
  corazon?: boolean;
  /** Son el resultado de buscar obras: su ficha propone otras parecidas al final. */
  busqueda?: boolean;
}

/** Obras colgadas en columnas, cada una entera y con su proporción. */
export function Muro({ obras, contenido, scroll, arriba, vista, corazon, busqueda }: Props) {
  const pie = PIE + (corazon ? CORAZON : 0);
  const cerca = useCerca(scroll, arriba, vista);
  const columnas = contenido >= 970 ? 4 : contenido >= 610 ? 3 : 2;
  const ancho = Math.floor((contenido - HUECO * (columnas - 1)) / columnas);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: HUECO }}>
      {/* Con menos obras que columnas, las que hay quedan en el centro. */}
      {repartir(obras, Math.max(1, Math.min(columnas, obras.length)), ancho, pie).map((pila, i) => (
        <View key={i} style={{ width: ancho, height: pila.alto }}>
          {pila.obras.filter((c) => cerca(c.y, c.alto + pie)).map((c) => (
            <Tarjeta key={c.obra.id} colgado={c} ancho={ancho} pie={pie} corazon={corazon} busqueda={busqueda} scroll={scroll} arriba={arriba} vista={vista} />
          ))}
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: letra.titulo, fontSize: 18, lineHeight: 20, letterSpacing: -0.3, color: color.cal, marginTop: 12, textAlign: 'center' },
  artista: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: color.bruma, marginTop: 3, textAlign: 'center' },
  fecha: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: color.bruma, textAlign: 'center' },
  corazon: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
