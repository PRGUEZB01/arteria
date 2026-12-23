import { useSyncExternalStore } from 'react';

/** Un dato compartido entre pantallas. Quien lo usa se entera cuando cambia. */
export function crearAlmacen<T>(inicial: T) {
  let valor = inicial;
  const oyentes = new Set<() => void>();
  const suscribir = (f: () => void) => {
    oyentes.add(f);
    return () => {
      oyentes.delete(f);
    };
  };
  return {
    leer: () => valor,
    poner: (nuevo: T) => {
      valor = nuevo;
      oyentes.forEach((f) => f());
    },
    /**
     * `elegir` tiene que devolver un valor simple o una parte del dato, nunca un objeto nuevo.
     * El nombre empieza por «use» a propósito: así React Compiler sabe que es un hook y no lo guarda en memoria.
     */
    useDato: <R>(elegir: (v: T) => R) =>
      useSyncExternalStore(
        suscribir,
        () => elegir(valor),
        () => elegir(valor),
      ),
  };
}
