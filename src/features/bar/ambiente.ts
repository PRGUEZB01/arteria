import { type AudioPlayer, createAudioPlayer } from 'expo-audio';

let fondo: AudioPlayer | undefined;
let golpe: AudioPlayer | undefined;

/** El sonido del bar en la app instalada: el murmullo de la gente y la taza al posarla. La versión de la web está en `ambiente.web.ts`. */
export function despertar() {}

/** El murmullo, a ese volumen (de 0 a 1). Con 0 se calla. */
export function ambientar(volumen: number) {
  if (!volumen) {
    fondo?.pause();
    return;
  }
  if (!fondo) {
    fondo = createAudioPlayer(require('@/assets/bar/murmullo.mp3'));
    fondo.loop = true;
  }
  fondo.volume = volumen;
  fondo.play();
}

/** La taza al dejarla en el platillo. */
export function posarTaza() {
  golpe ??= createAudioPlayer(require('@/assets/bar/taza.mp3'));
  golpe.volume = 0.35;
  golpe.seekTo(0);
  golpe.play();
}
