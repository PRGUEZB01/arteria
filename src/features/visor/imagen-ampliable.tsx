import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDecay, withTiming } from 'react-native-reanimated';

import { BotonRedondo } from '@/ui/boton-redondo';
import { Arco } from '@/ui/foto';
import { IconoMas, IconoMenos } from '@/ui/iconos';
import { color } from '@/ui/tema';

import { encajada, llevada, type PropsAmpliable } from './movimiento';

/**
 * La foto ampliable en la app instalada. Sigue las mismas reglas que en el navegador (`imagen-ampliable.web.tsx`): solo cambia de tamaño
 * con dos dedos o con los botones, y al soltarla se queda donde está.
 */
export function ImagenAmpliable({ fuente, miniatura, proporcion, descripcion, arco }: PropsAmpliable) {
  const [hueco, setHueco] = useState({ ancho: 0, alto: 0 });
  const sinMovimiento = useReducedMotion();
  const escala = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const ultimo = useSharedValue(0);

  const ancho = Math.min(hueco.ancho, hueco.alto * proporcion);
  const alto = proporcion ? ancho / proporcion : 0;

  const medidas = { ancho, alto, hueco };
  const foco = useSharedValue({ x: 0, y: 0 });

  /** Amplía `veces` y lleva a (ax, ay) lo que estaba en (dx, dy), medidos desde el centro. */
  const llevar = (veces: number, dx: number, dy: number, ax: number, ay: number, suave: boolean) => {
    'worklet';
    const v = llevada({ escala: escala.get(), x: x.get(), y: y.get() }, medidas, veces, dx, dy, ax, ay);
    const anima = suave && !sinMovimiento;
    escala.set(anima ? withTiming(v.escala, { duration: 240 }) : v.escala);
    x.set(anima ? withTiming(v.x, { duration: 240 }) : v.x);
    y.set(anima ? withTiming(v.y, { duration: 240 }) : v.y);
  };

  // Con un solo dedo: el que queda después de un pellizco no cuenta hasta que se levanta.
  const arrastre = usePanGesture({
    minDistance: 4,
    maxPointers: 1,
    onBegin: () => {
      'worklet';
      // Un dedo en la foto detiene lo que aún se deslizara.
      x.set(x.get());
      y.set(y.get());
    },
    onUpdate: (e) => {
      'worklet';
      llevar(1, 0, 0, e.changeX, e.changeY, false);
      ultimo.set(Date.now());
    },
    onDeactivate: (e) => {
      'worklet';
      // Solo sigue deslizándose si se suelta en marcha; si antes se ha parado, se queda donde está.
      if (sinMovimiento || Date.now() - ultimo.get() > 50) return;
      const tope = encajada({ escala: escala.get(), x: 1e6, y: 1e6 }, medidas);
      x.set(withDecay({ velocity: e.velocityX, deceleration: 0.994, clamp: [-tope.x, tope.x] }));
      y.set(withDecay({ velocity: e.velocityY, deceleration: 0.994, clamp: [-tope.y, tope.y] }));
    },
  });
  const pellizco = usePinchGesture({
    onActivate: (e) => {
      'worklet';
      foco.set({ x: e.focalX - hueco.ancho / 2, y: e.focalY - hueco.alto / 2 });
    },
    onUpdate: (e) => {
      'worklet';
      const [antes, ahora] = [foco.get(), { x: e.focalX - hueco.ancho / 2, y: e.focalY - hueco.alto / 2 }];
      llevar(e.scaleChange, antes.x, antes.y, ahora.x, ahora.y, false);
      foco.set(ahora);
    },
  });
  // Dos toques quietos acercan la foto entera. Ampliada, no la reducen nunca: dos arrastres seguidos se confundían con ellos.
  const dobleToque = useTapGesture({
    numberOfTaps: 2,
    maxDistance: 12,
    onActivate: (e) => {
      'worklet';
      if (escala.get() > 1.02) return;
      const [px, py] = [e.x - hueco.ancho / 2, e.y - hueco.alto / 2];
      llevar(2.6, px, py, px, py, true);
    },
  });
  const gestos = useSimultaneousGestures(arrastre, pellizco, dobleToque);

  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: escala.get() }],
  }));

  return (
    <View style={estilos.zona}>
      <GestureDetector gesture={gestos}>
        <Animated.View
          collapsable={false}
          style={estilos.caja}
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
        <BotonRedondo sobreFoto etiqueta="Ampliar" alPulsar={() => llevar(1.7, 0, 0, 0, 0, true)}>
          <IconoMas tinta={color.cal} />
        </BotonRedondo>
        <BotonRedondo sobreFoto etiqueta="Reducir" alPulsar={() => llevar(1 / 1.7, 0, 0, 0, 0, true)}>
          <IconoMenos tinta={color.cal} />
        </BotonRedondo>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  zona: { flex: 1 },
  foto: { pointerEvents: 'none' },
  caja: {
    flex: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#070d18',
  },
  botones: { position: 'absolute', right: 10, bottom: 10, gap: 8 },
});
