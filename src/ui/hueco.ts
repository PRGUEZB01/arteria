import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/**
 * Medidas de una pantalla. Cuando otra la tapa, el navegador dice que mide cero: ese aviso se ignora, porque hacerle
 * caso vaciaba la pantalla y al volver había que montarla otra vez, desde el principio.
 */
export function useHueco() {
  const [hueco, setHueco] = useState({ ancho: 0, alto: 0 });
  const medir = (e: LayoutChangeEvent) => {
    const { width: ancho, height: alto } = e.nativeEvent.layout;
    if (ancho && alto) setHueco((h) => (h.ancho === ancho && h.alto === alto ? h : { ancho, alto }));
  };
  return [hueco, medir] as const;
}
