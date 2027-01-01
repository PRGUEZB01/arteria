import { Platform, useWindowDimensions } from 'react-native';

/** Se maneja con ratón o panel táctil, no con el dedo. */
const CON_RATON =
  Platform.OS === 'web' && typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

/** Un móvil en horizontal: pantalla ancha y muy baja. */
export const esTumbado = (ancho: number, alto: number) => ancho > alto && alto < 500;
export function useTumbado() {
  const { width, height } = useWindowDimensions();
  return esTumbado(width, height);
}

/** Si se está viendo en un ordenador, con sitio para poner cosas al lado de la obra. Los móviles y las tabletas no cambian. */
export function useOrdenador() {
  const { width, height } = useWindowDimensions();
  return CON_RATON && width >= 900 && width > height && height >= 500;
}
