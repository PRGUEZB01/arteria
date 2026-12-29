import type { MedidasSala } from './montaje';

export interface PropsMobiliario {
  medidas: MedidasSala;
  /** La lista que se desliza: de ella sale por dónde va la sala. */
  lista: { current: unknown };
  velas: boolean;
  /** Avisa cuando ya se ve, para quitar los dibujos planos. */
  alEstar: (listo: boolean) => void;
}

/** Salas que se enseñan con columnas, focos, candelabros y altavoz en 3D. Es una prueba: de momento, solo una. */
export const EN_3D: string[] = [];

/** En la app instalada, la sala se queda con sus dibujos. La versión 3D es `mobiliario.web.tsx`. */
export function Mobiliario(_: PropsMobiliario) {
  return null;
}
