import { Asset } from 'expo-asset';

import type { EscenaPeana } from './escena';
import { type Bulto, bultoDe } from './modelos';
import { type Encaje, mismoEncaje } from './reparto';

const uri = (m: number) => Asset.fromModule(m).uri;

export const dibujosDe = (bulto: Bulto) => ({
  figura: uri(bulto.recorte),
  madera: uri(require('@/assets/modelos/peana.webp')),
  piedra: uri(require('@/assets/modelos/peana-tapa.webp')),
  base: bulto.base,
  vista: bulto.vista,
  corrida: bulto.corrida,
});

interface Preparada {
  obra: string;
  encaje: Encaje;
  tela: HTMLCanvasElement;
  escena: EscenaPeana;
}
let lista: Preparada | null = null;
let turno = 0;

/**
 * Deja una escultura montada y dibujada en 3D antes de entrar en su sala, al tamaño que tendrá allí: así se ve desde el primer
 * instante y no hay que repetir nada al entrar.
 */
export async function preparar(obra: string, encaje: Encaje) {
  const bulto = bultoDe(obra);
  if (!bulto || (lista?.obra === obra && mismoEncaje(lista.encaje, encaje))) return;
  const mio = ++turno;
  try {
    const tela = document.createElement('canvas');
    const escena = await (await import('./escena')).montarPeana(tela, dibujosDe(bulto));
    if (mio !== turno) return escena.soltar();
    escena.medir(encaje);
    escena.pintar(0, 1);
    lista?.escena.soltar();
    lista = { obra, encaje, tela, escena };
  } catch {
    // Sin gráfica 3D o sin conexión se verá la imagen fija.
  }
}

/** Suelta la que nadie ha usado. */
export function olvidarPreparada() {
  turno++;
  lista?.escena.soltar();
  lista = null;
}

export const hayPreparada = (bulto: Bulto) => !!lista && bultoDe(lista.obra) === bulto;
export function tomarPreparada(bulto: Bulto, encaje: Encaje) {
  if (!hayPreparada(bulto)) return null;
  const mia = lista;
  lista = null;
  return mia && { tela: mia.tela, escena: mia.escena, dibujada: mismoEncaje(mia.encaje, encaje) };
}
