/** Altura de los ojos en la pared, contada desde el techo: el punto hacia el que se van todas las líneas. */
export const OJOS = 0.47;
/** Lo que se avanza de una obra a la siguiente, comparado con lo que hay de los ojos a la pared. */
export const AVANCE = 0.38;

export interface Geometria {
  /** Ancho y alto de la pantalla. */
  vista: number;
  alto: number;
  techo: number;
  altoPared: number;
  /** De columna a columna: lo que mide cada pared, y lo que se anda a la derecha de una obra a la siguiente. */
  paso: number;
  /** Lo que se anda hacia delante. */
  hondo: number;
  /** De los ojos a la pared. */
  lejos: number;
  /** Altura de los ojos en la pantalla. */
  horizonte: number;
  /** De los ojos al techo y al suelo. */
  arriba: number;
  abajo: number;
  paradas: number;
}

/**
 * El pasillo: cada pared está más a la derecha y más al fondo que la anterior, y entre las dos hay una columna. Con `lateral`
 * (las paredes con ventana de Retratos) la unión cae justo en el borde de la pantalla. Si no, un poco fuera: en reposo asoma
 * media columna.
 */
export function geometriaDe(m: { vista: number; alto: number; techo: number; altoPared: number; paradas: number; ordenador?: boolean; lateral?: boolean }): Geometria {
  const paso = m.lateral ? m.vista : m.ordenador ? m.vista + 44 : m.vista * 1.13;
  const arriba = m.altoPared * OJOS;
  const lejos = paso * 0.866;
  return {
    vista: m.vista,
    alto: m.alto,
    techo: m.techo,
    altoPared: m.altoPared,
    paradas: m.paradas,
    paso,
    hondo: lejos * AVANCE,
    lejos,
    horizonte: m.techo + arriba,
    arriba,
    abajo: m.altoPared - arriba,
  };
}

/** A qué distancia está algo que se apoya en el suelo a esa altura de la sala, comparada con la de la pared. */
export const cercania = ({ arriba, abajo }: Pick<Geometria, 'arriba' | 'abajo'>, pie: number) => abajo / Math.max(abajo, pie - arriba);
