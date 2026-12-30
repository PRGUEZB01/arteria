import { Asset } from 'expo-asset';
import { Platform } from 'react-native';

import { obrasDe, piezaDeObra } from '@/data/catalogo';

import { fotoPara } from './foto';

const pedidas = new Map<number, Promise<void>>();

/** Pide una foto antes de que haga falta. Solo en la web: en la app instalada las fotos ya van dentro. */
function pedir(foto: number, prisa: 'high' | 'low') {
  if (Platform.OS !== 'web') return Promise.resolve();
  const ya = pedidas.get(foto);
  if (ya) return ya;
  const llega = new Promise<void>((seguir) => {
    const img = new window.Image();
    img.fetchPriority = prisa;
    img.onload = () => seguir();
    img.onerror = () => {
      pedidas.delete(foto);
      seguir();
    };
    img.src = Asset.fromModule(foto).uri;
  });
  pedidas.set(foto, llega);
  return llega;
}

/** Varios dibujos con prisa. Se cumple cuando han llegado todos. */
export const pedirDibujos = (dibujos: number[]) => Promise.all(dibujos.map((d) => pedir(d, 'high')));

/**
 * En la web, el código de cada pantalla se pide la primera vez que se abre, y hasta que llega no se ve nada. Las de las
 * salas se piden con el inicio en reposo.
 */
export const precargarPantallas = () =>
  Platform.OS === 'web' && Promise.all([import('@/app/sala/[categoria]'), import('@/app/obra/[id]'), import('@/app/visor/[id]'), import('@/app/bar')]).catch(() => {});

const primera = (sala: string, ancho: number) => {
  const obra = obrasDe(sala)[0];
  const w = Math.min(ancho * 0.8, 680);
  return obra && fotoPara(piezaDeObra(obra), w, w);
};

/** Al apoyar el dedo en una puerta, su primera obra se pide con prisa. */
export function precargarSala(sala: string, ancho: number) {
  const foto = primera(sala, ancho);
  if (foto) pedir(foto, 'high');
}

let pendientes: number[] = [];
let trabajando = false;
async function trabajar() {
  if (trabajando) return;
  trabajando = true;
  for (let foto = pendientes.shift(); foto !== undefined; foto = pendientes.shift()) await pedir(foto, 'low');
  trabajando = false;
}

/** Con el inicio en reposo se va pidiendo la primera obra de cada sala, de una en una, para que al entrar ya esté. */
export function precargarSalas(salas: string[], ancho: number) {
  if (Platform.OS !== 'web' || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  pendientes.push(...salas.flatMap((sala) => primera(sala, ancho) ?? []).filter((foto) => !pendientes.includes(foto)));
  trabajar();
}
/** Al salir del inicio se deja: la conexión es para la sala que se ha abierto. */
export function dejarDePrecargar() {
  pendientes = [];
}
