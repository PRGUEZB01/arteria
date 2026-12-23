import { Platform } from 'react-native';

import { crearAlmacen } from '@/data/almacen';
import { avisar } from '@/ui/aviso';

/** Lo que Chrome entrega cuando la web se puede añadir al móvil con un solo toque. */
interface Oferta extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
declare global {
  interface Window {
    /** Lo deja la página al cargar (`scripts/preparar-web.mjs`), porque puede llegar antes que la app. */
    ofertaInstalar?: Oferta;
  }
}

/** `directo`: basta un toque. `iphone` y `android`: hay que explicar los pasos. `no`: ya está instalada o no procede. */
export type Modo = 'no' | 'directo' | 'iphone' | 'android';

function modoInicial(): Modo {
  if (Platform.OS !== 'web') return 'no';
  const instalada =
    matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || ('standalone' in navigator && navigator.standalone);
  const dentroDeOtra = window.top !== window.self;
  if (instalada || dentroDeOtra || !matchMedia('(pointer: coarse)').matches) return 'no';
  if (window.ofertaInstalar) return 'directo';
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return apple ? 'iphone' : 'android';
}

const almacen = crearAlmacen<{ modo: Modo }>({ modo: modoInicial() });
export const useInstalar = () => almacen.useDato((d) => d.modo);

if (Platform.OS === 'web') {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.ofertaInstalar = e as Oferta;
    almacen.poner({ modo: modoInicial() });
  });
  addEventListener('appinstalled', () => {
    window.ofertaInstalar = undefined;
    almacen.poner({ modo: 'no' });
    avisar('Ya la tienes en tu móvil');
  });
}

/** Abre la pregunta del navegador. Solo se puede usar una vez: si dice que no, quedan los pasos a mano. */
export async function instalar() {
  const oferta = window.ofertaInstalar;
  if (!oferta) return;
  window.ofertaInstalar = undefined;
  const { outcome } = await oferta.prompt();
  if (outcome === 'dismissed') almacen.poner({ modo: modoInicial() });
}
