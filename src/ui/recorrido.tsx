import { type ReactNode, type RefObject, useEffect, useRef } from 'react';
import { Platform, type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, {
  type AnimatedRef,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Geometria } from './geometria';

/**
 * Deslizamiento de obra en obra.
 *
 * En la web, las capas que se mueven con el dedo las mueve el propio navegador (animaciones CSS ligadas al
 * desplazamiento). Así van fluidas aunque el móvil sea lento: hacerlo con JavaScript obligaba a repintar la sala
 * entera en cada fotograma. En la app instalada y en navegadores antiguos lo hace Reanimated, con los mismos valores.
 */
export const POR_CSS =
  Platform.OS === 'web' &&
  typeof CSS !== 'undefined' &&
  ['animation-timeline', 'view-timeline-name', 'timeline-scope'].every((p) => CSS.supports(p, '--a'));

// Estilos que React Native no conoce pero el navegador sí.
export const web = (estilo: Record<string, unknown>) => (Platform.OS === 'web' ? (estilo as ViewStyle) : null);

/**
 * Al deslizar se pasa de lado, sin girar ni acercarse. La pared, con sus obras y sus luces, es lo que mueve la lista: va
 * toda junta y no necesita nada más. Lo que está más cerca que ella pasa más deprisa, como al mirar por la ventana de un tren:
 * `--cerca` es a qué distancia está, comparada con la de la pared.
 */
const deLado = (d: number) => `transform:translateX(calc(${d}*(var(--vista) - var(--vista)/var(--cerca))))`;
/** El suelo y el techo se dibujan más pequeños y se agrandan: tumbados no se nota, y ocupan la mitad de memoria. */
export const AHORRO = 1.5;
/** El suelo y el techo van con la pared por su borde de lejos, y más deprisa cuanto más cerca. Su dibujo encaja consigo mismo en cada paso. */
const plano = (f: number, techo: boolean) =>
  `transform:perspective(var(--lejos)) ${techo ? 'translateY(calc(-1*var(--arriba))) rotateX(-90deg)' : 'translateY(var(--abajo)) rotateX(90deg)'} ` +
  `translateX(calc(${0.5 - f}*var(--vista))) scale(${AHORRO})`;
/** Dibujos del altavoz en `altavoz.webp`, de cuando entra por la derecha a cuando sale por la izquierda. */
const POSTURAS = 11;
/** En las paradas, 0 % es la obra entrando por la derecha, 50 % en su sitio y 100 % saliendo por la izquierda. */
const FOTOGRAMAS = {
  cerca: `0%{${deLado(-1)}}100%{${deLado(1)}}`,
  suelo: `0%{${plano(0, false)}}100%{${plano(1, false)}}`,
  techo: `0%{${plano(0, true)}}100%{${plano(1, true)}}`,
  encender:
    '0%{opacity:0;transform:scale(.9)}15%{opacity:0}37.5%{opacity:.8}50%{opacity:1;transform:scale(1)}62.5%{opacity:.8}85%{opacity:0}100%{opacity:0;transform:scale(.9)}',
  // Las velas de la obra que se mira: a medio camino de la siguiente ya no se ven.
  velas: '0%{opacity:0}28%{opacity:0}50%{opacity:1}72%{opacity:0}100%{opacity:0}',
  altavoz: Array.from({ length: POSTURAS }, (_, i) => {
    // Cada postura dura lo mismo, y la del medio cae justo con la obra en su sitio.
    const desde = Math.max(0, ((i - 0.5) / (POSTURAS - 1)) * 100);
    return `${desde.toFixed(2)}%{transform:translateX(${((-100 * i) / POSTURAS).toFixed(4)}%);animation-timing-function:step-end}`;
  }).join(''),
};
if (POR_CSS) {
  const hoja = document.createElement('style');
  hoja.textContent = Object.entries(FOTOGRAMAS)
    .map(([nombre, pasos]) => `@keyframes arteria-${nombre}{${pasos}}`)
    .join('');
  document.head.appendChild(hoja);
}

/** Va en el contenedor común de la lista y de las capas que se mueven con ella, con las medidas de la sala. */
export const ambito = ({ vista, lejos, arriba, abajo }: Geometria) =>
  web({ timelineScope: '--sala', ...Object.fromEntries(Object.entries({ vista, lejos, arriba, abajo }).map(([k, v]) => [`--${k}`, `${v}px`])) });

interface CapaProps {
  x: SharedValue<number>;
  mueve: keyof typeof FOTOGRAMAS;
  /** `parada`: según lo centrada que esté su obra. `sala`: según lo recorrido en total. */
  segun: 'parada' | 'sala';
  /** Cuántas veces se repite el movimiento a lo largo de la sala. */
  veces?: number;
  /** El mismo movimiento calculado a mano, para la app instalada. Tiene que ser un worklet. */
  calcular: (x: number) => ViewStyle;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/** Sin esto, el navegador repinta la sala entera cada vez que se mueve una capa. */
const PROPIA = web({ willChange: 'transform, opacity' });

function CapaCalculada({ x, calcular, style, children }: CapaProps) {
  const estilo = useAnimatedStyle(() => calcular(x.get()));
  return <Animated.View style={[style, PROPIA, estilo]}>{children}</Animated.View>;
}

/** Capa que se mueve al deslizar. */
export function Capa(props: CapaProps) {
  if (!POR_CSS) return <CapaCalculada {...props} />;
  const { mueve, segun, veces = 1, calcular, style, children } = props;
  // Con una sola parada no hay nada que deslizar, y el navegador dejaba las columnas en medio.
  if (!veces) return <View style={[style, calcular(0)]}>{children}</View>;
  const movimiento = web({
    animationName: `arteria-${mueve}`,
    animationTimeline: `--${segun}`,
    animationTimingFunction: 'linear',
    animationFillMode: 'both',
    animationIterationCount: veces,
  });
  // `calcular(0)` es la postura de partida: la única que hay si la sala tiene una sola obra y no se puede deslizar.
  return <View style={[style, calcular(0), movimiento]}>{children}</View>;
}

/**
 * En la web, un golpe rápido pasaba varias obras de una vez. Los navegadores no respetan `scroll-snap-stop` al deslizar
 * con el dedo, así que mientras se toca la pantalla solo la obra anterior y la siguiente son un sitio donde parar.
 */
function useUnaCadaVez(lista: AnimatedRef<Animated.ScrollView>, vista: number) {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const caja = (lista.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
    const huecos = [...(caja?.firstElementChild?.children ?? [])] as HTMLElement[];
    if (!caja || !huecos.length) return;
    let tocando = false;
    let espera: ReturnType<typeof setTimeout>;
    const permitir = (vale: (i: number) => boolean) =>
      huecos.forEach((h, i) => {
        const valor = vale(i) ? 'start' : 'none';
        if (h.style.scrollSnapAlign !== valor) h.style.scrollSnapAlign = valor;
      });
    const soltar = () => {
      clearTimeout(espera);
      if (!tocando) espera = setTimeout(() => permitir(() => true), 250);
    };
    const tocar = () => {
      tocando = true;
      clearTimeout(espera);
      const aqui = Math.round(caja.scrollLeft / vista);
      permitir((i) => Math.abs(i - aqui) <= 1);
    };
    const levantar = (e: TouchEvent) => {
      tocando = e.touches.length > 0;
      soltar();
    };
    const pasivo = { passive: true };
    caja.addEventListener('touchstart', tocar, pasivo);
    caja.addEventListener('touchend', levantar, pasivo);
    caja.addEventListener('touchcancel', levantar, pasivo);
    caja.addEventListener('scroll', soltar, pasivo);
    return () => {
      clearTimeout(espera);
      caja.removeEventListener('touchstart', tocar);
      caja.removeEventListener('touchend', levantar);
      caja.removeEventListener('touchcancel', levantar);
      caja.removeEventListener('scroll', soltar);
    };
  }, [lista, vista]);
}

/**
 * En la web, el propio navegador avisa cuando una obra pasa de media pantalla. Mirar dónde va la lista en cada movimiento
 * obligaba a recalcular el diseño de toda la sala mientras se deslizaba.
 */
function useAvisoDelNavegador(lista: AnimatedRef<Animated.ScrollView>, total: number, vista: number, avisar: (i: number) => void) {
  const ultimo = useRef(avisar);
  useEffect(() => {
    ultimo.current = avisar;
  });
  useEffect(() => {
    if (!POR_CSS) return;
    const caja = (lista.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
    const huecos = [...(caja?.firstElementChild?.children ?? [])];
    const vigia = new IntersectionObserver(
      (cambios) => {
        // Al girar el móvil, la lista se ensancha un instante antes que las obras y se ven dos a la vez: ese aviso no cuenta.
        if (!caja || Math.abs(caja.clientWidth - vista) > 1) return;
        cambios.forEach((c) => c.isIntersecting && c.intersectionRatio > 0.5 && ultimo.current(huecos.indexOf(c.target)));
      },
      { root: caja, threshold: [0.51] },
    );
    huecos.forEach((h) => vigia.observe(h));
    return () => vigia.disconnect();
  }, [lista, total, vista]);
}

interface RecorridoProps {
  lista: AnimatedRef<Animated.ScrollView>;
  x: SharedValue<number>;
  total: number;
  vista: number;
  alto: number;
  actual: RefObject<number>;
  /** Con otra pantalla encima, el navegador devuelve la lista al principio: esos avisos no cuentan. */
  tapado?: RefObject<boolean>;
  alCambiar: (i: number) => void;
  style?: StyleProp<ViewStyle>;
  children: (i: number) => ReactNode;
}

/** Lista que se para en cada obra: un gesto, por rápido que sea, pasa solo una. */
export function Recorrido({ lista, x, total, vista, alto, actual, tapado, alCambiar, style, children }: RecorridoProps) {
  useUnaCadaVez(lista, vista);
  const avisar = (i: number) => {
    if (tapado?.current || !(i >= 0 && i < total) || i === actual.current) return;
    actual.current = i;
    alCambiar(i);
  };
  const calculado = useAnimatedScrollHandler((e) => {
    x.set(e.contentOffset.x);
  });
  useAnimatedReaction(
    () => Math.round(x.get() / vista),
    (i, antes) => {
      if (antes !== null && i !== antes) scheduleOnRN(avisar, i);
    },
  );
  useAvisoDelNavegador(lista, total, vista, avisar);
  return (
    <Animated.ScrollView
      ref={lista}
      horizontal
      pagingEnabled={Platform.OS !== 'web'}
      showsHorizontalScrollIndicator={false}
      onScroll={POR_CSS ? undefined : calculado}
      scrollEventThrottle={16}
      contentContainerStyle={RECORTE}
      style={[style, LINEA]}>
      {Array.from({ length: total }, (_, i) => (
        // El hueco de cada obra es fijo: si se cambiara, el deslizamiento se cortaría.
        // Cada una por encima de la siguiente: la columna que las separa es de la primera.
        <View key={i} style={[{ width: vista, height: alto, zIndex: total - i }, PARADA]}>
          {children(i)}
        </View>
      ))}
    </Animated.ScrollView>
  );
}

/** La luz de los focos sobresale: sin este recorte alargaría la página o la sala, y las capas no cuadrarían al final. */
export const RECORTE = web({ overflow: 'clip' });
const LINEA = web({ scrollSnapType: 'x mandatory', scrollTimelineName: '--sala', scrollTimelineAxis: 'inline' });
const PARADA = web({
  scrollSnapAlign: 'start',
  viewTimelineName: '--parada',
  viewTimelineAxis: 'inline',
});
