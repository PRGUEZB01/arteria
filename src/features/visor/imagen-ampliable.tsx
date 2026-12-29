import { Image } from 'expo-image';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDecay, withTiming } from 'react-native-reanimated';

import { BotonRedondo } from '@/ui/boton-redondo';
import { Arco } from '@/ui/foto';
import { IconoMas, IconoMenos } from '@/ui/iconos';
import { color } from '@/ui/tema';

const MAXIMO = 6;

const limitar = (v: number, tope: number) => {
  'worklet';
  return Math.min(tope, Math.max(-tope, v));
};

interface Props {
  fuente: number;
  miniatura: number;
  proporcion: number;
  descripcion: string;
  /** Si la tabla acaba en arco: ver `Obra.arco`. */
  arco?: number[];
}

/**
 * Foto que se amplía con dos dedos, doble toque, rueda del ratón o botones. Ampliada, se recorre arrastrándola con el dedo o con el
 * ratón, sin pasar de sus bordes. Entera, se queda quieta en su sitio.
 */
export function ImagenAmpliable({ fuente, miniatura, proporcion, descripcion, arco }: Props) {
  const caja = useRef<ComponentRef<typeof View>>(null);
  const [hueco, setHueco] = useState({ ancho: 0, alto: 0 });
  const sinMovimiento = useReducedMotion();
  const escala = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const ultimo = useSharedValue(0);

  const ancho = Math.min(hueco.ancho, hueco.alto * proporcion);
  const alto = proporcion ? ancho / proporcion : 0;

  /** Cambia la ampliación dejando quieto el punto (fx, fy), medido desde el centro. */
  const ampliar = (nueva: number, fx: number, fy: number, suave: boolean) => {
    'worklet';
    const antes = escala.get();
    const s = Math.min(MAXIMO, Math.max(1, nueva));
    const topeX = Math.max(0, (ancho * s - hueco.ancho) / 2);
    const topeY = Math.max(0, (alto * s - hueco.alto) / 2);
    const nx = limitar(fx - ((fx - x.get()) * s) / antes, topeX);
    const ny = limitar(fy - ((fy - y.get()) * s) / antes, topeY);
    const anima = suave && !sinMovimiento;
    escala.set(anima ? withTiming(s, { duration: 240 }) : s);
    x.set(anima ? withTiming(nx, { duration: 240 }) : nx);
    y.set(anima ? withTiming(ny, { duration: 240 }) : ny);
  };

  const arrastre = usePanGesture({
    minDistance: 4,
    onBegin: () => {
      'worklet';
      // Un dedo en la foto detiene lo que aún se deslizara.
      x.set(x.get());
      y.set(y.get());
    },
    onUpdate: (e) => {
      'worklet';
      const s = escala.get();
      x.set(limitar(x.get() + e.changeX, Math.max(0, (ancho * s - hueco.ancho) / 2)));
      y.set(limitar(y.get() + e.changeY, Math.max(0, (alto * s - hueco.alto) / 2)));
      ultimo.set(Date.now());
    },
    onDeactivate: (e) => {
      'worklet';
      // Solo sigue deslizándose si se suelta en marcha; si antes se ha parado, se queda donde está.
      if (sinMovimiento || Date.now() - ultimo.get() > 70) return;
      const s = escala.get();
      const topeX = Math.max(0, (ancho * s - hueco.ancho) / 2);
      const topeY = Math.max(0, (alto * s - hueco.alto) / 2);
      x.set(withDecay({ velocity: e.velocityX, deceleration: 0.994, clamp: [-topeX, topeX] }));
      y.set(withDecay({ velocity: e.velocityY, deceleration: 0.994, clamp: [-topeY, topeY] }));
    },
  });
  const pellizco = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      ampliar(escala.get() * e.scaleChange, e.focalX - hueco.ancho / 2, e.focalY - hueco.alto / 2, false);
    },
  });
  const dobleToque = useTapGesture({
    numberOfTaps: 2,
    onActivate: (e) => {
      'worklet';
      ampliar(escala.get() > 1.05 ? 1 : 2.6, e.x - hueco.ancho / 2, e.y - hueco.alto / 2, true);
    },
  });
  const gestos = useSimultaneousGestures(arrastre, pellizco, dobleToque);

  // La rueda del ratón solo existe en el navegador.
  const conRueda = useRef(ampliar);
  useEffect(() => {
    conRueda.current = ampliar;
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const nodo = caja.current as unknown as HTMLElement | null;
    const rueda = (e: WheelEvent) => {
      e.preventDefault();
      const r = nodo!.getBoundingClientRect();
      conRueda.current(escala.get() * Math.exp(-e.deltaY * 0.0016), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, false);
    };
    nodo?.addEventListener('wheel', rueda, { passive: false });
    return () => nodo?.removeEventListener('wheel', rueda);
  }, [escala]);

  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: escala.get() }],
  }));

  // Con el ratón, la mano avisa de que la foto se puede mover.
  const mano = useAnimatedStyle(() => (Platform.OS === 'web' ? { cursor: escala.get() > 1.01 ? 'grab' : 'auto' } : {}) as ViewStyle);

  return (
    <View style={estilos.zona}>
      <GestureDetector gesture={gestos}>
        <Animated.View
          ref={caja}
          collapsable={false}
          style={[estilos.caja, mano]}
          onLayout={(e) => setHueco({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}
        >
          <Animated.View style={[estilos.foto, { width: ancho, height: alto }, estilo]}>
            <Image
              source={fuente}
              placeholder={miniatura}
              placeholderContentFit="contain"
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              allowDownscaling={false}
              accessibilityLabel={descripcion}
            />
            {arco && ancho > 0 && <Arco medidas={arco} ancho={ancho} alto={alto} />}
          </Animated.View>
        </Animated.View>
      </GestureDetector>
      <View style={estilos.botones}>
        <BotonRedondo sobreFoto etiqueta="Ampliar" alPulsar={() => ampliar(escala.get() * 1.7, 0, 0, true)}>
          <IconoMas tinta={color.cal} />
        </BotonRedondo>
        <BotonRedondo sobreFoto etiqueta="Reducir" alPulsar={() => ampliar(escala.get() / 1.7, 0, 0, true)}>
          <IconoMenos tinta={color.cal} />
        </BotonRedondo>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  zona: { flex: 1 },
  // Los gestos los recibe la caja; así el navegador no intenta arrastrar la foto.
  foto: { pointerEvents: 'none' },
  caja: {
    flex: 1,
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? ({ touchAction: 'none', overscrollBehavior: 'contain' } as ViewStyle) : null),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#070d18',
  },
  botones: { position: 'absolute', right: 10, bottom: 10, gap: 8 },
});
