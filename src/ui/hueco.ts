import { useState } from 'react';
import { Dimensions, type LayoutChangeEvent } from 'react-native';

/**
 * Medidas de una pantalla. Cuando otra la tapa, el navegador dice que mide cero: ese aviso se ignora, porque hacerle
 * caso vaciaba la pantalla y al volver había que montarla otra vez, desde el principio.
 * Con `deEntrada` se da por hecho que ocupa toda la ventana: así se monta de una vez, sin un instante en blanco mientras se mide.
 */
export function useHueco(deEntrada?: boolean) {
  const [hueco, setHueco] = useState(() => {
    const { width: ancho, height: alto } = Dimensions.get('window');
    return deEntrada ? { ancho, alto } : { ancho: 0, alto: 0 };
  });
  const medir = (e: LayoutChangeEvent) => {
    const { width: ancho, height: alto } = e.nativeEvent.layout;
    if (ancho && alto) setHueco((h) => (h.ancho === ancho && h.alto === alto ? h : { ancho, alto }));
  };
  return [hueco, medir] as const;
}
