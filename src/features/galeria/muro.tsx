import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { piezaDeObra } from '@/data/catalogo';
import type { ObraCompleta } from '@/data/tipos';
import { Corazon } from '@/features/personal/corazon';
import { Foto } from '@/ui/foto';
import { Marco } from '@/ui/marco';
import { color, letra, mayuscula, TOPE_LETRA } from '@/ui/tema';

const GROSOR = 13;
const PEANA = 14;
const PIE = 146;
const HUECO = 20;
/** Cada cuánto desplazamiento se revisa qué tarjetas están cerca. */
const PASO = 300;

interface Colgado {
  obra: ObraCompleta;
  y: number;
  alto: number;
}

/** Reparte las obras en columnas, siempre en la más corta. Cada una conserva su proporción. */
function repartir(obras: ObraCompleta[], columnas: number, ancho: number) {
  const pilas: { alto: number; obras: Colgado[] }[] = Array.from({ length: columnas }, () => ({ alto: 0, obras: [] }));
  for (const obra of obras) {
    const pila = pilas.reduce((a, b) => (b.alto < a.alto ? b : a));
    const p = obra.derechos.ancho / obra.derechos.alto;
    // Las esculturas llevan borde fino y peana; los cuadros, marco.
    const alto =
      obra.categoria === 'esculturas' ? Math.round((ancho - 4) / p) + 2 + PEANA : Math.round((ancho - GROSOR * 2) / p) + GROSOR * 2;
    pila.obras.push({ obra, y: pila.alto, alto });
    pila.alto += alto + PIE;
  }
  return pilas;
}

function Tarjeta({
  colgado,
  ancho,
  scroll,
  arriba,
  vista,
}: {
  colgado: Colgado;
  ancho: number;
  scroll: SharedValue<number>;
  arriba: number;
  vista: number;
}) {
  const { obra, y, alto } = colgado;
  const escultura = obra.categoria === 'esculturas';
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
  const g = escultura ? 0 : GROSOR;
  const pieza = piezaDeObra(obra);
  const foto = <Foto pieza={pieza} ancho={ancho - g * 2} alto={alto - g * 2 - (escultura ? PEANA : 0)} />;
  return (
    <Animated.View style={[{ position: 'absolute', top: y, width: ancho, height: alto + PIE }, estilo]}>
      <Link href={{ pathname: '/obra/[id]', params: { id: obra.id } }} asChild>
        <Pressable>
          <View style={estilos.halo} />
          {escultura ? (
            <View>
              <View style={[estilos.vitrina, { width: ancho, height: alto - PEANA }]}>{foto}</View>
              <View style={estilos.peana} />
            </View>
          ) : (
            <Marco ancho={ancho - GROSOR * 2} alto={alto - GROSOR * 2} grosor={GROSOR} modelo={pieza.marco}>
              {foto}
            </Marco>
          )}
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.titulo} numberOfLines={2}>
            {obra.titulo}
          </Text>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.artista} numberOfLines={1}>
            {obra.artista.nombre}
          </Text>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.fecha} numberOfLines={1}>
            {obra.fecha ? mayuscula(obra.fecha) : 'Fecha desconocida'}
          </Text>
        </Pressable>
      </Link>
      <View style={[estilos.corazon, { top: alto + PIE - 58 }]}>
        <Corazon obra={obra} />
      </View>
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
}

/** Obras colgadas en columnas, cada una entera y con su proporción. */
export function Muro({ obras, contenido, scroll, arriba, vista }: Props) {
  const [tramo, setTramo] = useState(0);
  useAnimatedReaction(
    () => Math.floor(scroll.get() / PASO),
    (n, antes) => {
      if (n !== antes) scheduleOnRN(setTramo, n);
    },
  );
  /** Solo se montan las tarjetas a menos de una pantalla de distancia. */
  const cerca = ({ y, alto }: Colgado) => {
    const desde = tramo * PASO - arriba;
    return y + alto + PIE > desde - vista && y < desde + PASO + vista * 2;
  };
  const columnas = contenido >= 970 ? 4 : contenido >= 610 ? 3 : 2;
  const ancho = Math.floor((contenido - HUECO * (columnas - 1)) / columnas);
  return (
    <View style={{ flexDirection: 'row', gap: HUECO }}>
      {repartir(obras, columnas, ancho).map((pila, i) => (
        <View key={i} style={{ width: ancho, height: pila.alto }}>
          {pila.obras.filter(cerca).map((c) => (
            <Tarjeta key={c.obra.id} colgado={c} ancho={ancho} scroll={scroll} arriba={arriba} vista={vista} />
          ))}
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  halo: { position: 'absolute', left: 6, right: 6, top: 6, height: 90, boxShadow: '0px 0px 46px 12px rgba(255, 223, 159, 0.34)' },
  vitrina: { borderWidth: 2, borderBottomWidth: 0, borderColor: color.oroOscuro, backgroundColor: '#0c1220' },
  peana: {
    height: PEANA,
    marginHorizontal: -3,
    backgroundColor: '#7a4e2d',
    borderTopWidth: 3,
    borderTopColor: color.oro,
    borderBottomWidth: 4,
    borderBottomColor: '#341d10',
  },
  titulo: { fontFamily: letra.titulo, fontSize: 18, lineHeight: 20, letterSpacing: -0.3, color: color.cal, marginTop: 12, textAlign: 'center' },
  artista: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: color.bruma, marginTop: 3, textAlign: 'center' },
  fecha: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: color.bruma, textAlign: 'center' },
  corazon: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
