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

import type { Hito } from '@/data/tipos';
import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoAnterior, IconoSiguiente } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

const PASO = 214;
// La web no entiende snapToInterval: el encaje se pide con CSS.
const web = (estilo: object) => (Platform.OS === 'web' ? (estilo as ViewStyle) : null);

function Momento({ hito, i, x }: { hito: Hito; i: number; x: SharedValue<number> }) {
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
    <View style={[estilos.momento, web({ scrollSnapAlign: 'start' })]}>
      <Animated.View style={cuerpo}>
        <Text style={[estilos.anio, hito.destacado && { color: color.oroClaro }]}>
          {hito.aprox && <Text style={estilos.hacia}>hacia </Text>}
          {hito.anio}
        </Text>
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
export function LineaDeVida({ hitos }: { hitos: Hito[] }) {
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
  const recorrido = useAnimatedStyle(() => ({ width: Math.max(0, x.get()) + 8 }));
  const ir = (i: number) => lista.current?.scrollTo({ x: i * PASO, animated: true });

  return (
    <View style={estilos.todo} onLayout={(e) => e.nativeEvent.layout.width && setAncho(e.nativeEvent.layout.width)}>
      <View style={estilos.cabecera}>
        <Text style={estilos.titulo} accessibilityRole="header">
          Cronología
        </Text>
        <BotonRedondo etiqueta="Momento anterior" alPulsar={() => ir(actual - 1)} desactivado={actual <= 0}>
          <IconoAnterior tinta={color.oroClaro} />
        </BotonRedondo>
        <BotonRedondo etiqueta="Momento siguiente" alPulsar={() => ir(actual + 1)} desactivado={actual >= hitos.length - 1}>
          <IconoSiguiente tinta={color.oroClaro} />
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
        contentContainerStyle={{ paddingRight: Math.max(0, ancho - PASO) }}>
        <View style={[estilos.linea, { width: PASO * (hitos.length - 1) + 8 }]} />
        <Animated.View style={[estilos.linea, estilos.lineaVivida, recorrido]} />
        {hitos.map((h, i) => (
          <Momento key={`${h.anio}-${i}`} hito={h} i={i} x={x} />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  todo: { marginTop: 34 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  titulo: { flex: 1, fontFamily: letra.titulo, fontSize: 26, lineHeight: 30, color: color.oroClaro },
  momento: { width: PASO, paddingRight: 20, paddingLeft: 4 },
  anio: { height: 40, fontFamily: letra.titulo, fontSize: 34, lineHeight: 40, color: color.beige },
  hacia: { fontFamily: letra.texto, fontSize: 15 },
  linea: { position: 'absolute', left: 8, top: 52, height: 2, backgroundColor: '#2b3c56' },
  lineaVivida: { left: 0, backgroundColor: color.oro },
  punto: {
    width: 11,
    height: 11,
    borderRadius: 6,
    marginTop: 7,
    marginBottom: 14,
    backgroundColor: color.oroOscuro,
    borderWidth: 2,
    borderColor: '#0f1c30',
  },
  puntoDestacado: { backgroundColor: color.oroClaro, boxShadow: '0px 0px 10px rgba(255, 210, 122, 0.8)' },
  texto: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, color: color.marfil },
  enlace: {
    fontFamily: letra.textoFuerte,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 10,
    color: color.oroClaro,
    textDecorationLine: 'underline',
  },
});
