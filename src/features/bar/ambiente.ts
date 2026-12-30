import { type AudioPlayer, createAudioPlayer } from 'expo-audio';

import { EN_SU_SITIO, loza } from './loza';

let fondo: AudioPlayer | undefined;
let piezas: AudioPlayer | undefined;
let espera: ReturnType<typeof setTimeout> | undefined;
let corte: ReturnType<typeof setTimeout> | undefined;
let cual = -1;

function tocar(i: number, volumen: number) {
  piezas ??= createAudioPlayer(require('@/assets/bar/tazas.mp3'));
  const { desde, dura } = loza.piezas[i];
  clearTimeout(corte);
  piezas.volume = volumen;
  piezas
    .seekTo(desde)
    .then(() => piezas?.play())
    .catch(() => {});
  corte = setTimeout(() => piezas?.pause(), dura * 1000);
}

/** El sonido del bar en la app instalada: la gente y, de vez en cuando, la loza. La versión de la web está en `ambiente.web.ts`. */
export function despertar() {}

/** El sonido del bar, a ese volumen (de 0 a 1). Con 0 se calla. */
export function ambientar(volumen: number) {
  clearTimeout(espera);
  if (!volumen) {
    fondo?.pause();
    piezas?.pause();
    return;
  }
  if (!fondo) {
    fondo = createAudioPlayer(require('@/assets/bar/murmullo.mp3'));
    fondo.loop = true;
  }
  fondo.volume = volumen * EN_SU_SITIO * 1.4;
  fondo.play();
  const citar = () => {
    espera = setTimeout(() => {
      cual = loza.otra(cual);
      tocar(cual, volumen * EN_SU_SITIO);
      citar();
    }, loza.pausa());
  };
  citar();
}

/** La taza al dejarla en el platillo. */
export const posarTaza = () => tocar(loza.alPosar(), EN_SU_SITIO * 0.62);
