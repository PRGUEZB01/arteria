import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Extrapolation, interpolate, type SharedValue, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { recorridoCompleto } from '@/data/catalogo';
import { pantallaCompleta } from '@/features/contemplar/memoria';

import { IconoCerrar, IconoContemplar } from './iconos';
import { esTumbado } from './ordenador';
import { color, letra } from './tema';

const RUTAS = { index: '/', explorar: '/explorar', favoritos: '/favoritos', coleccion: '/coleccion' } as const;
const NOMBRES = { index: 'Inicio', explorar: 'Explorar', favoritos: 'Favoritos', coleccion: 'Mi colección', estilos: 'Movimientos', bar: 'Bar' };
type Clave = keyof typeof RUTAS;
const MUELLE = { damping: 17, stiffness: 170, mass: 0.8 };
/** Alto del panel: una palabra por línea en el móvil y todas en una fila cuando hay ancho. Con el móvil en horizontal, lo justo para el texto. */
const ALTO = 532;
const ALTO_EN_FILA = 250;
const ALTO_TUMBADO = 158;
/** Cuántas opciones hay, y lo que tarda cada una en salir. */
const OPCIONES = 6;
const TRAS = 0.076;

function Opcion({
  m,
  i,
  clave,
  activa,
  enFila,
  alPulsar,
}: {
  m: SharedValue<number>;
  i: number;
  clave: keyof typeof NOMBRES;
  activa: boolean;
  enFila: boolean;
  alPulsar: () => void;
}) {
  // Cada palabra sube un poco después que la anterior, y la última llega cuando el panel está arriba del todo.
  const { width: ancho } = useWindowDimensions();
  const estilo = useAnimatedStyle(() => {
    const t = interpolate(m.get(), [i * TRAS, 1 - (OPCIONES - 1 - i) * TRAS], [0, 1], Extrapolation.CLAMP);
    return { opacity: t, transform: [{ translateY: (1 - t) * 48 }] };
  });
  return (
    <Animated.View style={estilo}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: activa }}
        onPress={alPulsar}
        style={({ pressed }) => [estilos.pulsable, pressed && { opacity: 0.55 }]}
      >
        <Text style={[estilos.nombre, enFila && { fontSize: Math.min(32, Math.max(18, ancho / 31)) }, activa && { color: color.luz }]}>{NOMBRES[clave]}</Text>
      </Pressable>
    </Animated.View>
  );
}

/** Sustituye a la barra inferior: un medallón que despliega el menú al tocarlo o arrastrarlo hacia arriba. */
export function MenuMedallon({ state }: BottomTabBarProps) {
  const [abierto, setAbierto] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const enFila = width >= 700 || width > height;
  // Con el móvil en horizontal, más pequeño y en la esquina: en el centro tapaba la sala.
  const tumbado = esTumbado(width, height);
  const alto = tumbado ? ALTO_TUMBADO : enFila ? ALTO_EN_FILA : ALTO;
  const m = useSharedValue(0);
  const inicio = useSharedValue(0);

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
      m.set(Math.min(1.06, Math.max(0, inicio.get() - e.translationY / alto)));
    },
    onDeactivate: (e) => {
      'worklet';
      const si = e.velocityY < -300 || (e.velocityY < 300 && m.get() > 0.45);
      m.set(withSpring(si ? 1 : 0, MUELLE));
      scheduleOnRN(setAbierto, si);
    },
  });

  const velo = useAnimatedStyle(() => ({ opacity: Math.min(1, m.get()) }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - m.get()) * (alto + bottom + 40) }] }));

  return (
    <View style={estilos.todo}>
      <Animated.View style={[estilos.velo, velo, { pointerEvents: abierto ? 'auto' : 'none' }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => mover(false)} aria-hidden tabIndex={-1} />
      </Animated.View>
      <Animated.View
        style={[estilos.panel, { height: alto + bottom + 40, bottom: -40, pointerEvents: abierto ? 'auto' : 'none' }, tumbado && estilos.panelTumbado, panel]}
        aria-hidden={!abierto}
      >
        <View style={[estilos.opciones, enFila && estilos.enFila, enFila && width < 860 && { columnGap: 22 }]}>
          {state.routes.map((r, i) =>
            r.name in RUTAS ? (
              <Opcion
                key={r.key}
                m={m}
                i={i}
                clave={r.name as Clave}
                activa={state.index === i}
                enFila={enFila}
                alPulsar={() => {
                  mover(false);
                  if (state.index !== i) router.navigate(RUTAS[r.name as Clave]);
                }}
              />
            ) : null,
          )}
          {/* Ni los movimientos ni el bar son pestañas: se entra y se vuelve, como en una sala. */}
          {(['estilos', 'bar'] as const).map((clave, i) => (
            <Opcion
              key={clave}
              m={m}
              i={4 + i}
              clave={clave}
              activa={false}
              enFila={enFila}
              alPulsar={() => {
                mover(false);
                router.push(`/${clave}`);
              }}
            />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            mover(false);
            pantallaCompleta(true);
            router.push({ pathname: '/contemplar/[obra]', params: { obra: recorridoCompleto()[0].id, sala: 'todas' } });
          }}
          style={({ pressed }) => [estilos.solo, pressed && { opacity: 0.55 }]}
        >
          <IconoContemplar tinta={color.bruma} medida={22} />
          <Text style={estilos.soloTexto}>Ver solo las obras</Text>
        </Pressable>
      </Animated.View>
      <GestureDetector gesture={arrastre}>
        <Animated.View style={[estilos.medallon, { bottom: bottom + 14 }, tumbado && estilos.medallonTumbado]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={abierto ? 'Cerrar el menú' : 'Abrir el menú'}
            onPress={() => mover(!abierto)}
            style={estilos.cara}
          >
            {abierto ? <IconoCerrar tinta={color.tinta} /> : <Text style={estilos.inicial}>A</Text>}
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const estilos = StyleSheet.create({
  todo: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none', overflow: 'hidden' },
  velo: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(3, 7, 14, 0.72)' },
  panel: { position: 'absolute', left: 0, right: 0, backgroundColor: color.hoja },
  /** Con un filo de latón, como el de las cartelas. */
  panelTumbado: { borderTopWidth: 2, borderTopColor: color.oro },
  opciones: { paddingTop: 26, paddingHorizontal: 24 },
  enFila: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 40 },
  pulsable: { minHeight: 58, alignItems: 'center', justifyContent: 'center' },
  nombre: { fontFamily: letra.titulo, fontSize: 42, lineHeight: 48, letterSpacing: -1.2, color: color.cal, textAlign: 'center' },
  solo: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 10, minHeight: 48, marginTop: 6, marginHorizontal: 24 },
  soloTexto: { fontFamily: letra.textoFuerte, fontSize: 17, lineHeight: 22, color: color.bruma, textAlign: 'center' },
  medallon: { position: 'absolute', alignSelf: 'center', width: 58, height: 58 },
  medallonTumbado: { alignSelf: undefined, right: 5, bottom: 1, transform: [{ scale: 0.74 }] },
  // Un pomo de latón: lo único dorado que se toca.
  cara: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.oro,
    boxShadow: '0px 6px 16px rgba(0, 0, 0, 0.55)',
  },
  inicial: { fontFamily: letra.textoFuerte, fontSize: 28, lineHeight: 33, color: color.tinta, textAlign: 'center' },
});
