/**
 * Paleta y tipografía. Ningún componente define colores por su cuenta.
 *
 * La interfaz imita el texto de sala de un museo actual: letra clara puesta sobre la pared, sin recuadros. El oro y la
 * madera son de los objetos (marcos, pedestales, altavoz), nunca de botones ni de textos.
 */
export const color = {
  // Interfaz
  /** Texto e iconos. */
  cal: '#f4f3ef',
  /** Texto de apoyo. */
  bruma: '#b3c0d2',
  /** Lo que está encendido: elegido, guardado o sonando. Es la luz de los focos. */
  luz: '#ffdf9f',
  /** Fondo liso para leer. */
  hoja: '#0d1a2d',
  linea: 'rgba(179, 192, 210, 0.24)',
  tinta: '#0b1526',
  // Sala y objetos
  noche: '#0b1526',
  pared: '#14263f',
  paredIluminada: '#5f8bc0',
  oroClaro: '#f3dfa8',
  oro: '#c29a52',
  oroOscuro: '#80602a',
  bronce: '#4d3714',
  nogal: '#2d190e',
  nogalOscuro: '#1a0e07',
} as const;

export const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export const letra = {
  titulo: 'FamiljenGrotesk_500Medium',
  texto: 'FamiljenGrotesk_400Regular',
  textoFuerte: 'FamiljenGrotesk_600SemiBold',
} as const;

/** Tope para la letra grande del sistema en los textos que van dentro de una pieza de tamaño fijo, como una cartela o el árbol. */
export const TOPE_LETRA = 1.25;
