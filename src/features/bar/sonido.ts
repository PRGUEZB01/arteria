import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';

import { crearAlmacen } from '@/data/almacen';
import { alternar, enPausa, useMusica } from '@/features/musica/reproductor';

import { ambientar, posarTaza } from './ambiente';

/** Si se ha silenciado el bar. Se recuerda en el dispositivo. */
const CLAVE = 'arteria.bar.callado';
const almacen = crearAlmacen({ callado: false });
export const useBarCallado = () => almacen.useDato((b) => b.callado);
AsyncStorage.getItem(CLAVE)
  .then((t) => t === 'si' && almacen.poner({ callado: true }))
  .catch(() => {});

export function callarBar(callado: boolean) {
  if (almacen.leer().callado === callado) return;
  almacen.poner({ callado });
  AsyncStorage.setItem(CLAVE, callado ? 'si' : 'no').catch(() => {});
}

/** La música que se ha parado al silenciar el bar, para que vuelva con él. */
let pausada = false;
/** Calla o devuelve todo el sonido del bar: la gente y, si la había, la música. */
export function alternarBar(suena: boolean) {
  const callado = !almacen.leer().callado;
  callarBar(callado);
  if (callado ? suena : pausada && enPausa()) alternar();
  pausada = callado && suena;
}

/** Murmullo de fondo mientras se está en el bar, y más bajo cuando hay música. */
const VOLUMEN = { solo: 0.6, conMusica: 0.34 };
export function useMurmullo(visible: boolean) {
  const callado = useBarCallado();
  const suena = useMusica((m) => m.suena);
  useEffect(() => {
    ambientar(!visible || callado ? 0 : suena ? VOLUMEN.conMusica : VOLUMEN.solo);
  }, [visible, callado, suena]);
  useEffect(() => () => ambientar(0), []);
}

export const sonarTaza = () => {
  if (!almacen.leer().callado) posarTaza();
};
