import { Asset } from 'expo-asset';

import { musicaGuardada } from '@/features/sin-internet/guardado';

import type { Rotulo, Senal } from './motor';

/**
 * Quien hace sonar los archivos en el navegador. Suena mientras se descarga; si el servidor no deja saltar a mitad del
 * archivo, o el navegador lo rechaza, se descarga entero y se sigue desde ahí.
 */
export function crearMotor(avisa: (s: Senal) => void) {
  let audio: HTMLAudioElement | undefined;
  let url = '';
  let entero = '';
  let pendiente = 0;
  let vez = 0;

  const alcanza = (a: HTMLAudioElement, s: number) => s === 0 || (a.seekable.length > 0 && a.seekable.end(a.seekable.length - 1) >= s);
  const intentar = (a: HTMLAudioElement) =>
    a.play().catch((e: DOMException) => {
      // Si el navegador pide otro toque, el botón vuelve a «reproducir». Los demás casos los trata el aviso de error.
      if (e.name === 'NotAllowedError') avisa({ suena: false, cargando: false });
    });
  const descargar = async (a: HTMLAudioElement, desde: number) => {
    const esta = vez;
    pendiente = desde;
    avisa({ cargando: true });
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      const datos = await r.arrayBuffer();
      if (esta !== vez) return;
      entero = URL.createObjectURL(new Blob([datos], { type: 'audio/mpeg' }));
      a.src = entero;
      intentar(a);
    } catch {
      if (esta === vez) avisa({ fallo: true });
    }
  };

  const preparar = () => {
    if (audio) return audio;
    const a = new Audio();
    audio = a;
    a.preload = 'auto';
    a.addEventListener('loadedmetadata', () => {
      if (!pendiente) return;
      if (alcanza(a, pendiente)) {
        a.currentTime = pendiente;
        pendiente = 0;
      } else if (!entero) descargar(a, pendiente);
    });
    a.addEventListener('playing', () => avisa({ suena: true, cargando: Boolean(pendiente) }));
    a.addEventListener('waiting', () => avisa({ cargando: true }));
    a.addEventListener('pause', () => !a.ended && avisa({ suena: false, cargando: false }));
    a.addEventListener('timeupdate', () => !pendiente && avisa({ segundo: a.currentTime }));
    a.addEventListener('ended', () => avisa({ fin: true }));
    a.addEventListener('error', () => {
      if (!a.getAttribute('src')) return;
      if (entero) avisa({ fallo: true });
      else descargar(a, pendiente || a.currentTime);
    });
    return a;
  };

  return {
    poner(archivo: number, desde: number, rotulo: Rotulo) {
      const a = preparar();
      vez++;
      if (entero) URL.revokeObjectURL(entero);
      entero = '';
      pendiente = desde;
      url = musicaGuardada(Asset.fromModule(archivo).uri);
      a.src = url;
      avisa({ cargando: true });
      intentar(a);
      if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: rotulo.titulo, artist: rotulo.autor });
    },
    sonar: () => audio && intentar(audio),
    pausar: () => audio?.pause(),
    ir(segundo: number) {
      if (!audio) return;
      if (alcanza(audio, segundo)) audio.currentTime = segundo;
      else if (!entero) descargar(audio, segundo);
    },
    /** Botones de los auriculares y de la pantalla de bloqueo. */
    mandos({ alternar, saltar }: { alternar: () => void; saltar: (paso: -1 | 1) => void }) {
      if (!('mediaSession' in navigator)) return;
      const m = navigator.mediaSession;
      m.setActionHandler('play', alternar);
      m.setActionHandler('pause', alternar);
      m.setActionHandler('previoustrack', () => saltar(-1));
      m.setActionHandler('nexttrack', () => saltar(1));
    },
  };
}
