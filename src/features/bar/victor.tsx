import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Textura } from '@/ui/textura';

import DIBUJO from './dibujo.json';
import { PIEZAS } from './dibujos';

export type Gesto = 'escucha' | 'habla' | 'rie';

type Pieza = keyof typeof PIEZAS;

/** El recuadro que ocupa entero. */
const CAJA = (() => {
  const t = Object.values(DIBUJO.victor) as number[][];
  const [x0, y0] = [0, 1].map((i) => Math.min(...t.map((p) => p[i])));
  const [x1, y1] = [0, 1].map((i) => Math.max(...t.map((p) => p[i] + p[i + 2])));
  return { x: x0, y: y0, ancho: x1 - x0, alto: y1 - y0 };
})();
/** El cuello, alrededor del que se inclina la cabeza, y el hombro del brazo que seca. */
const CUELLO = { x: 1400, y: 1010 };
const HOMBRO = { x: 1556, y: 1050 };

const sinFin = (animationName: object, animationDuration: number, animationTimingFunction = 'ease-in-out', animationDirection = 'normal') =>
  ({ animationName, animationDuration, animationTimingFunction, animationDirection, animationIterationCount: 'infinite' }) as object;
/** Encendido o apagado a golpes, como los dibujos de una película. `tramos`: de qué parte a qué parte del ciclo se ve. */
function golpes(tramos: [number, number][], ciclo: number) {
  const pasos: Record<string, object> = {};
  const poner = (p: number, opacity: number) => (pasos[`${+p.toFixed(2)}%`] = { opacity });
  poner(0, tramos.some(([a]) => a === 0) ? 1 : 0);
  for (const [a, b] of tramos) {
    if (a > 0) {
      poner(a - 0.02, 0);
      poner(a, 1);
    }
    poner(b - 0.02, 1);
    poner(b, 0);
  }
  if (!pasos['100%']) poner(100, tramos.some(([a]) => a === 0) ? 1 : 0);
  return sinFin(pasos, ciclo, 'linear');
}
/** Qué boca toca en cada momento mientras habla. Dura un número raro de tiempo para que no se note que se repite. */
const DICE = [1, 2, 1, 0, 2, 1, 2, 0, 1, 0, 2, 2, 1, 0];
const boca = (n: number) => golpes(DICE.flatMap((b, i): [number, number][] => (b === n ? [[(i / DICE.length) * 100, ((i + 1) / DICE.length) * 100]] : [])), 1330);

const gira = (g: number, dy: number) => ({ transform: [{ translateY: dy }, { rotateZ: `${g}deg` }] });
const MOVER = {
  respira: sinFin({ from: { transform: [{ translateY: 0 }] }, to: { transform: [{ translateY: -2 }] } }, 2300, 'ease-in-out', 'alternate'),
  ladea: sinFin({ '0%': gira(-0.9, 0), '45%': gira(0.7, -1), '70%': gira(1.1, -1), '100%': gira(-0.9, 0) }, 7400),
  asiente: sinFin({ '0%': gira(-0.8, 0), '22%': gira(0.9, 1.6), '46%': gira(-1.5, -0.6), '71%': gira(1.4, 1.2), '100%': gira(-0.8, 0) }, 2900),
  seca: sinFin({ '0%': gira(-0.35, 0), '50%': gira(0.75, 0), '100%': gira(-0.35, 0) }, 1500),
  cejas: sinFin({ '0%': { transform: [{ translateY: 0 }] }, '30%': { transform: [{ translateY: 0 }] }, '42%': { transform: [{ translateY: -2.6 }] }, '58%': { transform: [{ translateY: -2.2 }] }, '70%': { transform: [{ translateY: 0 }] }, '100%': { transform: [{ translateY: 0 }] } }, 3700),
  mira: golpes([[0, 46], [48.6, 95.4], [98, 100]], 6100),
  parpadea: golpes([[46, 48.6], [95.4, 98]], 6100),
  boca0: boca(0),
  boca1: boca(1),
  boca2: boca(2),
};
const VER = { opacity: 1 };
const NADA = { opacity: 0 };

/** Don Víctor, detrás de la barra: respira, parpadea, seca una taza y mueve la boca cuando habla. */
export function Victor({ k, gesto }: { k: number; gesto: Gesto }) {
  const quieto = useReducedMotion();
  const habla = gesto !== 'escucha';
  const mueve = (m: keyof typeof MOVER) => (quieto ? null : MOVER[m]);
  const pieza = (n: Pieza, estilo?: object | null) => {
    const [x, y, w, h] = DIBUJO.victor[n];
    return (
      <Animated.View key={n} style={[estilos.pieza, { left: (x - CAJA.x) * k, top: (y - CAJA.y) * k, width: w * k, height: h * k }, estilo]}>
        <Textura fuente={PIEZAS[n]} />
      </Animated.View>
    );
  };
  const eje = { transformOrigin: [(CUELLO.x - CAJA.x) * k, (CUELLO.y - CAJA.y) * k, 0] } as ViewStyle;
  const [bx, by] = DIBUJO.victor['brazo-pano'];
  const hombro = { transformOrigin: [(HOMBRO.x - bx) * k, (HOMBRO.y - by) * k, 0] } as ViewStyle;
  return (
    <View style={{ width: CAJA.ancho * k, height: CAJA.alto * k, pointerEvents: 'none' }}>
      <Animated.View style={[StyleSheet.absoluteFill, mueve('respira')]}>
        {pieza('cuerpo')}
        {pieza('taza-dentro')}
        {pieza('brazo-pano', [hombro, mueve('seca')])}
        {pieza('brazo-taza')}
        <Animated.View style={[StyleSheet.absoluteFill, eje, mueve(habla ? 'asiente' : 'ladea')]}>
          {pieza('cabeza')}
          {pieza('boca-0', habla ? (mueve('boca0') ?? NADA) : VER)}
          {pieza('boca-1', habla ? (mueve('boca1') ?? VER) : NADA)}
          {pieza('boca-2', habla ? (mueve('boca2') ?? NADA) : NADA)}
          {pieza('ojos-abiertos', gesto === 'rie' ? NADA : mueve('mira'))}
          {pieza('ojos-cerrados', gesto === 'rie' ? VER : (mueve('parpadea') ?? NADA))}
          {pieza('gafas')}
          {pieza('cejas', habla ? mueve('cejas') : null)}
        </Animated.View>
      </Animated.View>
    </View>
  );
}
Victor.caja = CAJA;

const estilos = StyleSheet.create({ pieza: { position: 'absolute' } });
