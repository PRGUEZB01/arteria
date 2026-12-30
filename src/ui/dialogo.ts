import { type ComponentRef, useEffect, useRef } from 'react';
import { Platform, type View } from 'react-native';

const ALCANZABLES = 'a[href],button,input,[tabindex="0"]';

/**
 * Lo que necesita una ventana flotante. En el navegador, Escape la cierra, el teclado se queda dentro mientras está
 * abierta y al cerrarla vuelve a donde estaba. Sin `atento` no hace caso al teclado: es para cuando otra pantalla la tapa.
 */
export function useDialogo(titulo: string, cerrar: () => void, atento = true) {
  const hoja = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const antes = document.activeElement as HTMLElement | null;
    (hoja.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
    return () => antes?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'web' || !atento) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
      const caja = hoja.current as unknown as HTMLElement | null;
      if (e.key !== 'Tab' || !caja) return;
      const lista = [...caja.querySelectorAll<HTMLElement>(ALCANZABLES)].filter((x) => x.checkVisibility());
      const [primero, ultimo] = [lista[0], lista[lista.length - 1]];
      const ahora = document.activeElement;
      const fuera = !caja.contains(ahora);
      if (e.shiftKey ? fuera || ahora === primero || ahora === caja : fuera || ahora === ultimo) {
        e.preventDefault();
        (e.shiftKey ? ultimo : primero)?.focus();
      }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });
  return { ref: hoja, role: 'dialog', 'aria-modal': true, accessibilityViewIsModal: true, 'aria-label': titulo, tabIndex: -1 } as const;
}
