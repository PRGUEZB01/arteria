import { useState } from 'react';
import { type SharedValue, useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** Cada cuánto desplazamiento se revisa qué está cerca. */
const PASO = 300;

/**
 * En una página larga, dice si algo está a menos de una pantalla de lo que se ve, para montar solo eso.
 * `arriba` es la distancia desde el principio de la página hasta la lista.
 */
export function useCerca(scroll: SharedValue<number>, arriba: number, vista: number) {
  const [tramo, setTramo] = useState(0);
  useAnimatedReaction(
    () => Math.floor(scroll.get() / PASO),
    (n, antes) => {
      if (n !== antes) scheduleOnRN(setTramo, n);
    },
  );
  const desde = tramo * PASO - arriba;
  return (y: number, alto: number) => y + alto > desde - vista && y < desde + PASO + vista * 2;
}
