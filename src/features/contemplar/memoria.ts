import { Platform } from 'react-native';

/**
 * Dónde se quedó cada recorrido, para seguir por ahí al volver de una ficha, del visor o del modo «solo la obra».
 * En la web se guarda además en la pestaña: si el móvil la descarga para ahorrar memoria, tampoco se pierde el sitio.
 */
type Sitios = Record<string, string>;
const CLAVE = 'arteria.sitio';
const enPestana = <T>(hacer: (s: Storage) => T): T | null => {
  if (Platform.OS !== 'web') return null;
  try {
    return hacer(sessionStorage);
  } catch {
    return null; // Con las cookies bloqueadas no hay dónde guardar: sigue en memoria.
  }
};
const sitios: Sitios = enPestana((s) => JSON.parse(s.getItem(CLAVE) ?? '{}') as Sitios) ?? {};
const guardar = () => enPestana((s) => s.setItem(CLAVE, JSON.stringify(sitios)));

export const recordar = (sala: string, id: string) => {
  sitios[sala] = id;
  guardar();
};
/** Parada por la que iba esa sala, si se salió de ella sin cerrarla. */
export const consultar = (sala: string): string | undefined => sitios[sala];
export const olvidar = (sala: string) => {
  if (!(sala in sitios)) return;
  delete sitios[sala];
  guardar();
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
