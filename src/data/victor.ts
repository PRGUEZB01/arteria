import musicos from '../../content/musicos.json';
import partes from '../../content/victor.json';

interface Fuente {
  nombre: string;
  url: string;
}
/** Una parte de lo que cuenta don Víctor de sí mismo. `rie`: si la acaba riendo. */
export interface ParteDeVida {
  id: string;
  titulo: string;
  rie: boolean;
  dice: string[];
  fuentes: Fuente[];
}
export const VIDA: ParteDeVida[] = partes;

/** Un detalle de quien suena. `de` es un compositor, una pieza o el nombre de quien la toca. */
export interface Detalle {
  de: string;
  dice: string;
  fuente: Fuente;
}
export const DETALLES: Detalle[] = musicos;
