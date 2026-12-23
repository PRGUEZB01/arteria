import { Platform, Share } from 'react-native';

/** Menú para compartir del propio sistema. Devuelve `false` si no está disponible. */
export async function menuDelSistema(texto: string) {
  try {
    await Share.share({ message: texto });
    return true;
  } catch (e) {
    // Cerrar el menú sin elegir nada no es un fallo.
    return (e as Error)?.name === 'AbortError';
  }
}

/** Dentro de otra página, el navegador suele prohibir ese menú aunque exista. Se pregunta antes de ofrecerlo. */
export function hayMenuDelSistema() {
  if (Platform.OS !== 'web') return true;
  const { featurePolicy } = document as { featurePolicy?: { allowsFeature: (f: string) => boolean } };
  return typeof navigator.share === 'function' && featurePolicy?.allowsFeature('web-share') !== false;
}

/** Copia en el navegador. Algunos no dan permiso y entonces devuelve `false`. */
export async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}
