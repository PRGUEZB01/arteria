import AsyncStorage from '@react-native-async-storage/async-storage';

import { HISTORIAS } from '@/data/historias';

import { leerContadas, siguiente } from './turno';

/** Las historias que ya ha contado don Víctor viven solo en el dispositivo. La clave no se cambia nunca. */
const CLAVE = 'arteria.bar';

let contadas: string[] = [];
AsyncStorage.getItem(CLAVE)
  .then((t) => {
    contadas = leerContadas(t);
  })
  .catch(() => {});

/** La siguiente historia. Queda apuntada para no repetirla hasta haberlas contado todas. */
export function otraHistoria() {
  const s = siguiente(contadas, HISTORIAS);
  contadas = s.contadas;
  AsyncStorage.setItem(CLAVE, JSON.stringify(contadas)).catch(() => {});
  return s;
}
