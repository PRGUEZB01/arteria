import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { memo, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  FadeIn,
  interpolate,
  type SharedValue,
  useAnimatedRef,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { piezaDeObra, recorridoCompleto } from '@/data/catalogo';
import { datosDeSala } from '@/data/salas';
import type { ObraCompleta } from '@/data/tipos';
import { pantallaCompleta, recordar } from '@/features/contemplar/memoria';
import { Foto } from '@/ui/foto';
import { useHueco } from '@/ui/hueco';
import { Marco } from '@/ui/marco';
import { Capa, Recorrido } from '@/ui/recorrido';
import { letra } from '@/ui/tema';

const ObraSola = memo(function ObraSola({
  obra,
  i,
  x,
  vista,
  alto,
}: {
  obra: ObraCompleta;
  i: number;
  x: SharedValue<number>;
  vista: number;
  alto: number;
}) {
  const escultura = obra.categoria === 'esculturas';
  const g = escultura ? 0 : Math.round(Math.min(40, Math.max(20, Math.min(vista, alto) * 0.062)));
  const p = obra.derechos.ancho / obra.derechos.alto;
  const w = Math.round(Math.min(vista * 0.92 - g * 2, (alto * 0.88 - g * 2) * p));
  const h = Math.round(w / p);
  const pieza = piezaDeObra(obra);
  const foto = <Foto pieza={pieza} ancho={w} alto={h} grande />;
  return (
    <View style={[estilos.pagina, { width: vista, height: alto }]}>
      {/* La luz de cada obra se enciende al llegar y se apaga al salir. */}
      <Capa
        x={x}
        mueve="encender"
        segun="parada"
        calcular={(v) => {
          'worklet';
          const d = Math.abs(v / vista - i);
          return {
            opacity: interpolate(d, [0, 0.25, 0.7], [1, 0.8, 0], Extrapolation.CLAMP),
            transform: [{ scale: interpolate(d, [0, 1], [1, 0.9], Extrapolation.CLAMP) }],
          };
        }}
        style={estilos.luz}>
        {escultura ? (
          <View style={[estilos.borde, { width: w, height: h }]}>{foto}</View>
        ) : (
          <Marco ancho={w} alto={h} grosor={g} modelo={pieza.marco}>
            {foto}
          </Marco>
        )}
      </Capa>
    </View>
  );
});

/** Oscuridad total: solo el marco y la obra. Se desliza para pasar y se toca para salir. */
export default function Contemplar() {
  const { obra: desde, sala } = useLocalSearchParams<{ obra: string; sala?: string }>();
  const router = useRouter();
  const [obras] = useState(() => {
    const elegidas = datosDeSala(sala ?? 'todas')?.obras;
    return elegidas?.length ? elegidas : recorridoCompleto();
  });
  const inicio = Math.max(
    0,
    obras.findIndex((o) => o.id === desde),
  );
  const [hueco, medir] = useHueco();
  const [actual, setActual] = useState(inicio);
  const lista = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(0);
  const aviso = useSharedValue(0);
  const quieto = useReducedMotion();
  const { ancho: vista, alto } = hueco;

  const salir = () => {
    recordar(sala ?? 'todas', obras[actual].id);
    pantallaCompleta(false);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const ir = (i: number) => lista.current?.scrollTo({ x: Math.max(0, Math.min(obras.length - 1, i)) * vista, animated: !quieto });

  // Al entrar o girar el móvil se coloca en la obra actual.
  const ultimaRueda = useRef(0);
  const fija = useRef(actual);
  useEffect(() => {
    if (!vista) return;
    x.set(fija.current * vista);
    const t = requestAnimationFrame(() => lista.current?.scrollTo({ x: fija.current * vista, animated: false }));
    return () => cancelAnimationFrame(t);
  }, [vista, x, lista]);

  useEffect(() => {
    aviso.set(withDelay(700, withSequence(withTiming(1, { duration: 500 }), withDelay(2200, withTiming(0, { duration: 900 })))));
  }, [aviso]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') salir();
      if (e.key === 'ArrowRight') ir(actual + 1);
      if (e.key === 'ArrowLeft') ir(actual - 1);
    };
    // La rueda del ratón pasa de obra en obra, una cada vez.
    const rueda = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 12 || Math.abs(e.deltaX) > Math.abs(e.deltaY) || Date.now() - ultimaRueda.current < 650) return;
      ultimaRueda.current = Date.now();
      ir(actual + Math.sign(e.deltaY));
    };
    window.addEventListener('keydown', tecla);
    window.addEventListener('wheel', rueda, { passive: true });
    return () => {
      window.removeEventListener('keydown', tecla);
      window.removeEventListener('wheel', rueda);
    };
  });

  const textoAviso = useAnimatedStyle(() => ({ opacity: aviso.get() }));

  return (
    <Animated.View
      entering={FadeIn.duration(500)}
      style={estilos.negro}
      onLayout={medir}>
      <StatusBar hidden />
      {vista > 0 && (
        <Recorrido
          lista={lista}
          x={x}
          total={obras.length}
          vista={vista}
          alto={alto}
          actual={fija}
          alCambiar={setActual}
          style={StyleSheet.absoluteFill}>
          {(i) => (
            <Pressable
              onPress={salir}
              accessibilityRole="button"
              accessibilityLabel={`${obras[i].titulo}, de ${obras[i].artista.nombre}. Toca para salir`}
              style={StyleSheet.absoluteFill}>
              {/* Solo se cargan las obras cercanas, para no llenar la memoria del móvil. */}
              {Math.abs(i - actual) <= 2 && <ObraSola obra={obras[i]} i={i} x={x} vista={vista} alto={alto} />}
            </Pressable>
          )}
        </Recorrido>
      )}
      <Animated.View style={[estilos.aviso, textoAviso]}>
        <Text style={estilos.texto}>Desliza para pasar. Toca para salir.</Text>
      </Animated.View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  negro: { flex: 1, backgroundColor: '#000' },
  pagina: { alignItems: 'center', justifyContent: 'center' },
  luz: { boxShadow: '0px 0px 26px rgba(255, 223, 159, 0.16)' },
  borde: { borderWidth: 1, borderColor: '#4d3714' },
  aviso: { position: 'absolute', left: 0, right: 0, bottom: 8, alignItems: 'center', pointerEvents: 'none' },
  texto: {
    fontFamily: letra.texto,
    fontSize: 16,
    color: '#f4f3ef',
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    textAlign: 'center',
  },
});
