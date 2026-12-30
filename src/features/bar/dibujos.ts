import { pedirDibujos } from '@/ui/precarga';

import { encuadrar } from './medidas';

export const FONDO = { ancho: require('@/assets/bar/fondo.webp'), movil: require('@/assets/bar/fondo-movil.webp') };
export const BARRA = { ancho: require('@/assets/bar/barra.webp'), movil: require('@/assets/bar/barra-movil.webp') };
export const VOLUTAS = [require('@/assets/bar/vapor-0.webp'), require('@/assets/bar/vapor-1.webp'), require('@/assets/bar/vapor-2.webp')];
export const PLATILLO = require('@/assets/bar/cafe-platillo.webp');
export const TAZA = require('@/assets/bar/cafe-taza.webp');
export const TERRON = require('@/assets/bar/cafe-terron.webp');
/** Las piezas de don Víctor. Dónde va cada una lo dice `dibujo.json`. */
export const PIEZAS = {
  cuerpo: require('@/assets/bar/victor-cuerpo.webp'),
  'taza-dentro': require('@/assets/bar/victor-taza-dentro.webp'),
  'brazo-taza': require('@/assets/bar/victor-brazo-taza.webp'),
  'brazo-pano': require('@/assets/bar/victor-brazo-pano.webp'),
  cabeza: require('@/assets/bar/victor-cabeza.webp'),
  'boca-0': require('@/assets/bar/victor-boca-0.webp'),
  'boca-1': require('@/assets/bar/victor-boca-1.webp'),
  'boca-2': require('@/assets/bar/victor-boca-2.webp'),
  'ojos-abiertos': require('@/assets/bar/victor-ojos-abiertos.webp'),
  'ojos-cerrados': require('@/assets/bar/victor-ojos-cerrados.webp'),
  gafas: require('@/assets/bar/victor-gafas.webp'),
  cejas: require('@/assets/bar/victor-cejas.webp'),
} as const;

/** Todo lo que hace falta para enseñar el bar en esta pantalla. Se cumple cuando ya ha llegado. */
export function pedirBar(hueco: { ancho: number; alto: number }) {
  const cual = encuadrar(hueco).movil ? 'movil' : 'ancho';
  return pedirDibujos([FONDO[cual], BARRA[cual], ...Object.values(PIEZAS), ...VOLUTAS, PLATILLO, TAZA, TERRON]);
}
