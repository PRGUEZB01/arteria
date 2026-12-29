import { animateValue } from 'motion-dom';
import type { ComponentRef } from 'react';
import type Animated from 'react-native-reanimated';

/**
 * Lleva la lista hasta `x` como quien vuelve la cabeza: arranca con suavidad, coge velocidad y se asienta con un poco de inercia.
 * Es un muelle de Motion (la biblioteca libre; Motion+ es de pago). Si se pulsa otra vez a mitad de camino, sigue desde donde
 * va y con la velocidad que lleva.
 */
let enCurso: { caja: HTMLElement; parar: () => void; velocidad: () => number } | null = null;

export function deslizar(lista: ComponentRef<typeof Animated.ScrollView> | null, x: number) {
  const caja = (lista as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
  if (!caja) return;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return caja.scrollTo({ left: x, behavior: 'instant' });
  const velocity = enCurso?.caja === caja ? enCurso.velocidad() : 0;
  enCurso?.parar();
  // Mientras tanto la lista no busca dónde pararse: si no, daría saltos de obra en obra.
  caja.style.scrollSnapType = 'none';
  const soltar = () => {
    caja.style.scrollSnapType = 'x mandatory';
    caja.removeEventListener('touchstart', parar);
    enCurso = null;
  };
  const muelle = animateValue({
    keyframes: [caja.scrollLeft, x],
    type: 'spring',
    stiffness: 58,
    damping: 12,
    mass: 1,
    velocity,
    restDelta: 0.4,
    restSpeed: 4,
    onUpdate: (v: number) => (caja.scrollLeft = v),
    onComplete: () => {
      caja.scrollLeft = x;
      soltar();
    },
  });
  const parar = () => {
    muelle.stop();
    soltar();
  };
  caja.addEventListener('touchstart', parar, { passive: true });
  enCurso = { caja, parar, velocidad: () => muelle.getGeneratorVelocity() };
}
