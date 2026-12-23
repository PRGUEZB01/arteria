/** Paleta y tipografías de ARTÉRIA. Ningún componente define colores por su cuenta. */
export const color = {
  noche: '#0b1526',
  pared: '#14263f',
  paredIluminada: '#5f8bc0',
  luz: '#ffdf9f',
  oroClaro: '#f3dfa8',
  oro: '#c29a52',
  oroOscuro: '#80602a',
  bronce: '#4d3714',
  nogal: '#2d190e',
  nogalOscuro: '#1a0e07',
  marfil: '#f3ead8',
  beige: '#cdb994',
  tinta: '#241a10',
} as const;

export const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export const letra = {
  titulo: 'CormorantGaramond_600SemiBold',
  texto: 'SourceSans3_400Regular',
  textoFuerte: 'SourceSans3_600SemiBold',
} as const;

/** Tope para la letra grande del sistema en los textos que van dentro de una pieza de tamaño fijo, como una cartela o el árbol. */
export const TOPE_LETRA = 1.25;
