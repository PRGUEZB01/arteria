import { Link } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { edadEn } from '@/data/edad';
import type { Artista, Hito } from '@/data/tipos';
import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoAnterior, IconoSiguiente } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

const PASO = 214;
// La web no entiende snapToInterval: el encaje se pide con CSS.
const web = (estilo: object) => (Platform.OS === 'web' ? (estilo as ViewStyle) : null);

function Momento({ hito, edad, i, x }: { hito: Hito; edad: string | null; i: number; x: SharedValue<number> }) {
  const quieto = useReducedMotion();
  const cuerpo = useAnimatedStyle(() => {
    const d = Math.abs(x.get() / PASO - i);
    return {
      opacity: interpolate(d, [0, 1, 2], [1, 0.72, 0.5], Extrapolation.CLAMP),
      transform: [{ translateY: quieto ? 0 : interpolate(d, [0, 1], [0, 8], Extrapolation.CLAMP) }],
    };
  });
  const punto = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(Math.abs(x.get() / PASO - i), [0, 0.8], [1.6, 1], Extrapolation.CLAMP) }],
  }));
  return (
    <View style={[estilos.momento, web({ scrollSnapAlign: 'center' })]}>
      <Animated.View style={cuerpo}>
        <Text style={[estilos.anio, hito.destacado && { color: color.luz }]}>
          {hito.aprox && <Text style={estilos.hacia}>hacia </Text>}
          {hito.anio}
        </Text>
        <Text style={estilos.edad}>{edad}</Text>
      </Animated.View>
      <Animated.View style={[estilos.punto, hito.destacado && estilos.puntoDestacado, punto]} />
      <Animated.View style={cuerpo}>
        <Text style={estilos.texto}>{hito.texto}</Text>
        {hito.obra && (
          <Link href={{ pathname: '/obra/[id]', params: { id: hito.obra } }} style={estilos.enlace}>
            Ver la obra
          </Link>
        )}
      </Animated.View>
    </View>
  );
}

/** Cronología que se recorre de lado: la línea se dora a medida que avanza la vida. */
export function LineaDeVida({ hitos, artista }: { hitos: Hito[]; artista: Artista }) {
  const [ancho, setAncho] = useState(0);
  const [actual, setActual] = useState(0);
  const lista = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(0);
  const alDesplazar = useAnimatedScrollHandler((e) => {
    x.set(e.contentOffset.x);
  });
  useAnimatedReaction(
    () => Math.round(x.get() / PASO),
    (i, antes) => {
      if (i !== antes) scheduleOnRN(setActual, i);
    },
  );
  const recorrido = useAnimatedStyle(() => ({ width: Math.max(0, x.get()) }));
  // Hueco a los lados para que el primer y el último momento también lleguen al centro.
  const margen = Math.max(0, (ancho - PASO) / 2);
  const ir = (i: number) => lista.current?.scrollTo({ x: i * PASO, animated: true });

  return (
    <View style={estilos.todo} onLayout={(e) => e.nativeEvent.layout.width && setAncho(e.nativeEvent.layout.width)}>
      <View style={estilos.cabecera}>
        <BotonRedondo etiqueta="Momento anterior" alPulsar={() => ir(actual - 1)} desactivado={actual <= 0}>
          <IconoAnterior tinta={color.cal} />
        </BotonRedondo>
        <Text style={estilos.titulo} accessibilityRole="header">
          Cronología
        </Text>
        <BotonRedondo etiqueta="Momento siguiente" alPulsar={() => ir(actual + 1)} desactivado={actual >= hitos.length - 1}>
          <IconoSiguiente tinta={color.cal} />
        </BotonRedondo>
      </View>
      <Animated.ScrollView
        ref={lista}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={web({ scrollSnapType: 'x mandatory' })}
        snapToInterval={PASO}
        decelerationRate="fast"
        onScroll={alDesplazar}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: margen }}>
        <View style={[estilos.linea, { left: margen + PASO / 2, width: PASO * (hitos.length - 1) }]} />
        <Animated.View style={[estilos.linea, estilos.lineaVivida, { left: margen + PASO / 2 }, recorrido]} />
        {hitos.map((h, i) => (
          <Momento key={`${h.anio}-${i}`} hito={h} edad={edadEn(artista, h)} i={i} x={x} />
        ))}
      </Animated.ScrollView>
      <Text style={estilos.nota}>La edad es la que cumplía ese año.</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  todo: { marginTop: 34 },
  cabecera: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  titulo: { flex: 1, fontFamily: letra.titulo, fontSize: 25, lineHeight: 29, letterSpacing: -0.5, color: color.cal, textAlign: 'center' },
  momento: { width: PASO, alignItems: 'center', paddingHorizontal: 12 },
  anio: { height: 40, fontFamily: letra.titulo, fontSize: 32, lineHeight: 40, letterSpacing: -0.8, color: color.cal, textAlign: 'center' },
  edad: { height: 24, fontFamily: letra.texto, fontSize: 17, lineHeight: 22, color: color.oroClaro, textAlign: 'center' },
  nota: { fontFamily: letra.texto, fontSize: 15, lineHeight: 21, color: color.bruma, marginTop: 14, textAlign: 'center' },
  hacia: { fontFamily: letra.texto, fontSize: 15, textAlign: 'center' },
  linea: { position: 'absolute', top: 76, height: 2, backgroundColor: color.linea },
  lineaVivida: { backgroundColor: color.cal },
  punto: {
    width: 11,
    height: 11,
    borderRadius: 6,
    marginTop: 7,
    marginBottom: 14,
    backgroundColor: color.bruma,
    borderWidth: 2,
    borderColor: color.hoja,
  },
  puntoDestacado: { backgroundColor: color.luz },
  texto: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, color: color.cal, textAlign: 'center' },
  enlace: {
    fontFamily: letra.textoFuerte,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 10,
    color: color.cal,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
});
