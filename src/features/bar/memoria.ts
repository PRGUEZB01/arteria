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

/** Las partes de su vida que ya ha contado. */
const CLAVE_VIDA = 'arteria.bar.vida';
let oidas: string[] = [];
AsyncStorage.getItem(CLAVE_VIDA)
  .then((t) => {
    oidas = leerContadas(t);
  })
  .catch(() => {});
export const vidaOida = () => oidas;
export function apuntarVida(id: string) {
  if (oidas.includes(id)) return;
  oidas = [...oidas, id];
  AsyncStorage.setItem(CLAVE_VIDA, JSON.stringify(oidas)).catch(() => {});
}

/** Los detalles de músicos que ya han salido hoy en algún café. */
export const comentados = new Set<string>();

/** La siguiente historia. Queda apuntada para no repetirla hasta haberlas contado todas. */
export function otraHistoria() {
  const s = siguiente(contadas, HISTORIAS);
  contadas = s.contadas;
  AsyncStorage.setItem(CLAVE, JSON.stringify(contadas)).catch(() => {});
  return s;
}
