import { Image } from 'expo-image';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { scheduleOnRN } from 'react-native-worklets';

import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoMas, IconoMenos } from '@/ui/iconos';
import { color } from '@/ui/tema';

const MAXIMO = 6;

const limitar = (v: number, tope: number) => {
  'worklet';
  return Math.min(tope, Math.max(-tope, v));
};

interface Props {
  /** Se llama al arrastrar la foto hacia abajo sin ampliar. */
  alCerrar: () => void;
  fuente: number;
  miniatura: number;
  proporcion: number;
  descripcion: string;
}

/** Imagen que se amplía con dos dedos, doble toque, rueda del ratón o botones. */
export function ImagenAmpliable({ alCerrar, fuente, miniatura, proporcion, descripcion }: Props) {
  const caja = useRef<ComponentRef<typeof View>>(null);
  const [hueco, setHueco] = useState({ ancho: 0, alto: 0 });
  const sinMovimiento = useReducedMotion();
  const escala = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);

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

  const pellizco = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      ampliar(escala.get() * e.scaleChange, e.focalX - hueco.ancho / 2, e.focalY - hueco.alto / 2, false);
    },
  });
  const arrastre = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      const s = escala.get();
      if (s < 1.02) {
        y.set(Math.max(0, e.translationY) * 0.7);
        return;
      }
      x.set(limitar(x.get() + e.changeX, Math.max(0, (ancho * s - hueco.ancho) / 2)));
      y.set(limitar(y.get() + e.changeY, Math.max(0, (alto * s - hueco.alto) / 2)));
    },
    onDeactivate: (e) => {
      'worklet';
      if (escala.get() >= 1.02) return;
      if (e.translationY > 110 || e.velocityY > 900) scheduleOnRN(alCerrar);
      else y.set(withTiming(0, { duration: 200 }));
    },
  });
  const dobleToque = useTapGesture({
    numberOfTaps: 2,
    onActivate: (e) => {
      'worklet';
      ampliar(escala.get() > 1.05 ? 1 : 2.6, e.x - hueco.ancho / 2, e.y - hueco.alto / 2, true);
    },
  });
  const gestos = useSimultaneousGestures(pellizco, arrastre, dobleToque);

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
      conRueda.current(
        escala.get() * Math.exp(-e.deltaY * 0.0016),
        e.clientX - r.left - r.width / 2,
        e.clientY - r.top - r.height / 2,
        false,
      );
    };
    nodo?.addEventListener('wheel', rueda, { passive: false });
    return () => nodo?.removeEventListener('wheel', rueda);
  }, [escala]);

  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: escala.get() }],
  }));

  return (
    <View style={estilos.zona}>
      <GestureDetector gesture={gestos}>
        <View
          ref={caja}
          collapsable={false}
          style={estilos.caja}
          onLayout={(e) => setHueco({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}>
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
          </Animated.View>
        </View>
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
  caja: { flex: 1, overflow: 'hidden', cursor: 'auto', alignItems: 'center', justifyContent: 'center', backgroundColor: '#070d18' },
  botones: { position: 'absolute', right: 10, bottom: 10, gap: 8 },
});
