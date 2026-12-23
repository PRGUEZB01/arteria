import { useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedRef,
  useAnimatedStyle,
  useReducedMotion,
  useScrollViewOffset,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoAnterior } from '@/ui/iconos';
import { Pared } from '@/ui/pared';
import { RECORTE } from '@/ui/recorrido';
import { color, letra } from '@/ui/tema';

interface Props {
  titulo: string;
  escenario: (hueco: { ancho: number; alto: number; techo: number }) => ReactNode;
  /** Uno o dos botones redondos. */
  derecha?: ReactNode;
  children: ReactNode;
}

/** Ficha con una pieza iluminada arriba y una hoja que sube por encima al deslizar. En pantallas anchas van lado a lado. */
export function HojaFicha({ titulo, escenario, derecha, children }: Props) {
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const [hueco, setHueco] = useState({ ancho: 0, alto: 0 });
  const lista = useAnimatedRef<Animated.ScrollView>();
  const scroll = useScrollViewOffset(lista);
  const quieto = useReducedMotion();
  const { ancho, alto } = hueco;
  const lateral = ancho >= 860 || (ancho > alto && ancho >= 640);
  const escena = lateral ? alto : Math.round(alto * 0.7);

  // La pieza se queda atrás y se oscurece mientras la hoja sube por encima.
  const fondo = useAnimatedStyle(() => {
    if (quieto || lateral || !escena) return {};
    const y = scroll.get();
    return {
      opacity: interpolate(y, [0, escena], [1, 0.25], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(y, [0, escena], [0, escena * 0.45], Extrapolation.CLAMP) },
        { scale: interpolate(y, [-160, 0, escena], [1.12, 1, 0.9], Extrapolation.CLAMP) },
      ],
    };
  });
  // Cuando la hoja llega arriba, el título se queda fijo entre los botones.
  const barra = useAnimatedStyle(() => {
    const desde = lateral ? 90 : escena + 10;
    return { opacity: interpolate(scroll.get(), [desde - 30, desde + 10], [0, 1], Extrapolation.CLAMP) };
  });

  const anchoEscena = lateral ? Math.round(ancho * 0.54) : ancho;
  const pieza = ancho > 0 && escenario({ ancho: anchoEscena, alto: escena, techo: margen.top });

  return (
    <View style={estilos.pagina} onLayout={(e) => setHueco({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}>
      <Pared style={StyleSheet.absoluteFill} />
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {lateral && pieza}
        <Animated.ScrollView
          ref={lista}
          scrollEventThrottle={16}
          contentContainerStyle={RECORTE}
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={lateral}>
          {!lateral && <Animated.View style={fondo}>{pieza}</Animated.View>}
          <View style={[estilos.hoja, { minHeight: alto, paddingBottom: margen.bottom + 48 }, lateral && { paddingTop: margen.top + 72 }]}>
            {!lateral && <View style={estilos.tirador} />}
            <View style={estilos.columna}>{children}</View>
          </View>
        </Animated.ScrollView>
      </View>
      <Animated.View
        style={[estilos.barra, { height: margen.top + 58, left: lateral ? anchoEscena : 0, paddingLeft: lateral ? 20 : 66 }, barra]}
        aria-hidden>
        <Text style={[estilos.barraTitulo, lateral && { textAlign: 'left' }]} numberOfLines={1}>
          {titulo}
        </Text>
      </Animated.View>
      <View style={[estilos.cabecera, { top: margen.top + 7 }]}>
        <BotonRedondo etiqueta="Volver" alPulsar={() => (router.canGoBack() ? router.back() : router.replace('/explorar'))}>
          <IconoAnterior tinta={color.oroClaro} />
        </BotonRedondo>
        {derecha}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: color.noche, overflow: 'hidden' },
  cabecera: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between', pointerEvents: 'box-none' },
  barra: {
    position: 'absolute',
    top: 0,
    right: 0,
    justifyContent: 'flex-end',
    paddingRight: 122,
    paddingBottom: 13,
    backgroundColor: '#0f1c30',
    borderBottomWidth: 1,
    borderBottomColor: color.oroOscuro,
    pointerEvents: 'none',
  },
  barraTitulo: { fontFamily: letra.titulo, fontSize: 21, lineHeight: 30, color: color.oroClaro, textAlign: 'center' },
  hoja: {
    backgroundColor: '#0f1c30',
    borderTopWidth: 2,
    borderTopColor: color.oro,
    paddingHorizontal: 20,
    boxShadow: '0px -20px 40px rgba(3, 8, 16, 0.6)',
  },
  columna: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  tirador: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: color.oroOscuro,
    marginTop: 12,
    marginBottom: 16,
  },
});
