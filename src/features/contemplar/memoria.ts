import { Platform } from 'react-native';

// Última obra vista en el modo «solo la obra», para que la sala continúe por ella al volver.
let ultima: string | null = null;

export const recordar = (id: string) => {
  ultima = id;
};

export const recoger = () => {
  const id = ultima;
  ultima = null;
  return id;
};

/** Oculta la barra del navegador donde se permita. Si no, el modo funciona igual. */
export function pantallaCompleta(activar: boolean) {
  if (Platform.OS !== 'web') return;
  try {
    if (activar) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  } catch {
    // Algunos navegadores no lo admiten.
  }
}
