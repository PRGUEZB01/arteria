import { useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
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
import { useHueco } from '@/ui/hueco';
import { IconoAnterior } from '@/ui/iconos';
import { Pared } from '@/ui/pared';
import { RECORTE } from '@/ui/recorrido';
import { color, letra } from '@/ui/tema';
import { Textura } from '@/ui/textura';

interface Props {
  titulo: string;
  escenario: (hueco: { ancho: number; alto: number; techo: number }) => ReactNode;
  /** Uno o dos botones redondos. */
  derecha?: ReactNode;
  /** Qué parte del alto ocupa la pieza en el móvil. */
  parte?: number;
  children: ReactNode;
}

/** Ficha con una pieza iluminada arriba y una hoja que sube por encima al deslizar. En pantallas anchas van lado a lado. */
export function HojaFicha({ titulo, escenario, derecha, parte = 0.7, children }: Props) {
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const [hueco, medir] = useHueco();
  const lista = useAnimatedRef<Animated.ScrollView>();
  const scroll = useScrollViewOffset(lista);
  const quieto = useReducedMotion();
  const { ancho, alto } = hueco;
  const lateral = ancho >= 860 || (ancho > alto && ancho >= 640);
  const escena = lateral ? alto : Math.round(alto * parte);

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
  // Al subir la hoja, primero se cierra el fondo tras los botones y después, ya sin el título grande debajo, sale el pequeño.
  const llega = lateral ? 78 : escena - 52;
  const barra = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [llega - 14, llega], [0, 1], Extrapolation.CLAMP) }));
  const rotulo = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [llega + 44, llega + 64], [0, 1], Extrapolation.CLAMP) }));

  const anchoEscena = lateral ? Math.round(ancho * 0.54) : ancho;
  const pieza = ancho > 0 && escenario({ ancho: anchoEscena, alto: escena, techo: margen.top });

  return (
    <View style={estilos.pagina} onLayout={medir}>
      <Pared style={StyleSheet.absoluteFill} />
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {lateral && (
          <View>
            {pieza}
            <View style={estilos.fundidoLado}>
              <Textura fuente={require('@/assets/ambiente/fundido-lado.png')} />
            </View>
          </View>
        )}
        <Animated.ScrollView
          ref={lista}
          scrollEventThrottle={16}
          contentContainerStyle={RECORTE}
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={lateral}>
          {!lateral && <Animated.View style={fondo}>{pieza}</Animated.View>}
          {!lateral && (
            <View style={estilos.fundido}>
              <Textura fuente={require('@/assets/ambiente/fundido.png')} />
            </View>
          )}
          <View style={[estilos.hoja, { minHeight: alto, paddingBottom: margen.bottom + 48 }, lateral && estilos.hojaLateral, lateral && { paddingTop: margen.top + 84 }]}>
            <View style={estilos.columna}>{children}</View>
          </View>
        </Animated.ScrollView>
      </View>
      <Animated.View
        style={[estilos.barra, { height: margen.top + 58, left: lateral ? anchoEscena : 0 }, lateral && { paddingLeft: 16, paddingRight: derecha ? 104 : 16 }, barra]}
        aria-hidden>
        <Animated.Text style={[estilos.barraTitulo, rotulo]} numberOfLines={1}>
          {titulo}
        </Animated.Text>
      </Animated.View>
      <View style={[estilos.cabecera, { top: margen.top + 7 }]}>
        <BotonRedondo etiqueta="Volver" alPulsar={() => (router.canGoBack() ? router.back() : router.replace('/explorar'))}>
          <IconoAnterior tinta={color.cal} />
        </BotonRedondo>
        {derecha}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: color.noche, overflow: 'hidden' },
  cabecera: { position: 'absolute', left: 6, right: 6, flexDirection: 'row', justifyContent: 'space-between', pointerEvents: 'box-none' },
  barra: {
    position: 'absolute',
    top: 0,
    right: 0,
    justifyContent: 'flex-end',
    paddingHorizontal: 104,
    paddingBottom: 15,
    backgroundColor: color.hoja,
    pointerEvents: 'none',
  },
  barraTitulo: { fontFamily: letra.titulo, fontSize: 20, lineHeight: 26, letterSpacing: -0.3, color: color.cal, textAlign: 'center' },
  // La pared se va oscureciendo hasta el texto: así no hay ninguna línea entre la obra y lo que se cuenta de ella.
  fundido: { height: 90, marginTop: -90, pointerEvents: 'none' },
  fundidoLado: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 120, pointerEvents: 'none' },
  hoja: { backgroundColor: color.hoja, paddingHorizontal: 22, paddingTop: 6 },
  hojaLateral: { paddingHorizontal: 32 },
  columna: { width: '100%', maxWidth: 640, alignSelf: 'center' },
});
