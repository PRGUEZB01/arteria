import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { recorridoCompleto } from '@/data/catalogo';
import { pantallaCompleta } from '@/features/contemplar/memoria';

import { useAmbiental } from './ambiental';
import { IconoCerrar, IconoColeccion, IconoContemplar, IconoExplorar, IconoFavoritos, IconoInicio } from './iconos';
import { color, letra } from './tema';

const ICONOS = { index: IconoInicio, explorar: IconoExplorar, favoritos: IconoFavoritos, coleccion: IconoColeccion };
const RUTAS = { index: '/', explorar: '/explorar', favoritos: '/favoritos', coleccion: '/coleccion' } as const;
const NOMBRES = { index: 'Inicio', explorar: 'Explorar', favoritos: 'Favoritos', coleccion: 'Mi colección' };
type Clave = keyof typeof ICONOS;
const MUELLE = { damping: 17, stiffness: 170, mass: 0.8 };
const ALTO = 318;

function Opcion({
  m,
  i,
  clave,
  activa,
  alPulsar,
}: {
  m: SharedValue<number>;
  i: number;
  clave: Clave;
  activa: boolean;
  alPulsar: () => void;
}) {
  const Icono = ICONOS[clave];
  // Cada cuadrito sube un poco después que el anterior.
  const estilo = useAnimatedStyle(() => {
    const t = interpolate(m.get(), [i * 0.12, 0.62 + i * 0.12], [0, 1], Extrapolation.CLAMP);
    return { opacity: t, transform: [{ perspective: 600 }, { translateY: (1 - t) * 90 }, { rotateX: `${(1 - t) * -60}deg` }] };
  });
  return (
    <Animated.View style={[estilos.opcion, estilo]}>
      <Pressable accessibilityRole="button" accessibilityState={{ selected: activa }} onPress={alPulsar} style={estilos.pulsable}>
        <View style={[estilos.cuadro, activa && estilos.cuadroActivo]}>
          <Icono tinta={activa ? color.tinta : color.oroClaro} medida={30} />
        </View>
        <Text style={[estilos.nombre, activa && { color: color.oroClaro }]}>{NOMBRES[clave]}</Text>
      </Pressable>
    </Animated.View>
  );
}

/** Sustituye a la barra inferior: un medallón que despliega el menú al tocarlo o arrastrarlo hacia arriba. */
export function MenuMedallon({ state }: BottomTabBarProps) {
  const [abierto, setAbierto] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const m = useSharedValue(0);
  const inicio = useSharedValue(0);
  const late = useAmbiental('medallon');
  const brilla = useAmbiental('brillo');

  const mover = (si: boolean) => {
    setAbierto(si);
    m.set(withSpring(si ? 1 : 0, MUELLE));
  };
  const arrastre = usePanGesture({
    minDistance: 6,
    onActivate: () => {
      'worklet';
      inicio.set(m.get());
    },
    onUpdate: (e) => {
      'worklet';
      m.set(Math.min(1.06, Math.max(0, inicio.get() - e.translationY / ALTO)));
    },
    onDeactivate: (e) => {
      'worklet';
      const si = e.velocityY < -300 || (e.velocityY < 300 && m.get() > 0.45);
      m.set(withSpring(si ? 1 : 0, MUELLE));
      scheduleOnRN(setAbierto, si);
    },
  });

  const velo = useAnimatedStyle(() => ({ opacity: Math.min(1, m.get()) }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - m.get()) * (ALTO + bottom + 40) }] }));
  const boton = useAnimatedStyle(() => ({ transform: [{ translateY: -m.get() * (ALTO - 62) }] }));
  const brillo = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, m.get()) }));

  return (
    <View style={estilos.todo}>
      <Animated.View style={[estilos.velo, velo, { pointerEvents: abierto ? 'auto' : 'none' }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => mover(false)} aria-hidden tabIndex={-1} />
      </Animated.View>
      <Animated.View
        style={[estilos.panel, { height: ALTO + bottom + 40, bottom: -40, pointerEvents: abierto ? 'auto' : 'none' }, panel]}
        aria-hidden={!abierto}>
        <View style={[estilos.arco, { left: width / 2 - 900 }]} />
        <View style={estilos.opciones}>
          {state.routes.map((r, i) =>
            r.name in ICONOS ? (
              <Opcion
                key={r.key}
                m={m}
                i={i}
                clave={r.name as Clave}
                activa={state.index === i}
                alPulsar={() => {
                  mover(false);
                  if (state.index !== i) router.navigate(RUTAS[r.name as Clave]);
                }}
              />
            ) : null,
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            mover(false);
            pantallaCompleta(true);
            router.push({ pathname: '/contemplar/[obra]', params: { obra: recorridoCompleto()[0].id, sala: 'todas' } });
          }}
          style={estilos.solo}>
          <IconoContemplar tinta={color.oroClaro} medida={22} />
          <Text style={estilos.soloTexto}>Ver solo las obras</Text>
        </Pressable>
      </Animated.View>
      <GestureDetector gesture={arrastre}>
        <Animated.View style={[estilos.medallon, { bottom: bottom + 14 }, boton]}>
          <Animated.View style={[estilos.brillo, brillo]}>
            <Animated.View style={[estilos.resplandor, brilla]} />
          </Animated.View>
          <Animated.View style={late}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={abierto ? 'Cerrar el menú' : 'Abrir el menú'}
              onPress={() => mover(!abierto)}
              style={estilos.cara}>
              {abierto ? <IconoCerrar tinta={color.tinta} /> : <Text style={estilos.inicial}>A</Text>}
            </Pressable>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const estilos = StyleSheet.create({
  todo: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none', overflow: 'hidden' },
  velo: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(3, 7, 14, 0.72)' },
  panel: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
  arco: {
    position: 'absolute',
    top: 34,
    width: 1800,
    height: 1800,
    borderRadius: 900,
    backgroundColor: color.nogal,
    borderWidth: 3,
    borderColor: color.oro,
  },
  opciones: { flexDirection: 'row', justifyContent: 'center', gap: 4, paddingTop: 118, paddingHorizontal: 8 },
  opcion: { flex: 1, maxWidth: 130 },
  pulsable: { alignItems: 'center', gap: 8 },
  cuadro: {
    width: 66,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#101d31',
    borderWidth: 5,
    borderColor: color.oro,
    boxShadow: '0px 8px 16px rgba(0, 0, 0, 0.5)',
  },
  cuadroActivo: { backgroundColor: color.oroClaro },
  nombre: { fontFamily: letra.textoFuerte, fontSize: 14, color: color.beige, textAlign: 'center' },
  solo: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 10,
    height: 46,
    marginTop: 22,
    paddingHorizontal: 20,
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: color.oro,
  },
  soloTexto: { fontFamily: letra.textoFuerte, fontSize: 16, color: color.oroClaro },
  medallon: { position: 'absolute', alignSelf: 'center', width: 58, height: 58 },
  cara: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.oro,
    borderWidth: 3,
    borderColor: color.oroClaro,
    boxShadow: '0px 6px 16px rgba(0, 0, 0, 0.6), inset 0px 0px 0px 2px #80602a',
  },
  brillo: {
    position: 'absolute',
    left: -12,
    top: -12,
    width: 82,
    height: 82,
  },
  resplandor: {
    flex: 1,
    opacity: 0.5,
    borderRadius: 41,
    backgroundColor: 'rgba(255, 210, 122, 0.4)',
    boxShadow: '0px 0px 26px rgba(255, 210, 122, 0.7)',
  },
  inicial: { fontFamily: letra.titulo, fontSize: 34, lineHeight: 38, color: color.tinta },
});
