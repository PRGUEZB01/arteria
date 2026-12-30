/** Altura de los ojos en la pared, contada desde el techo: el punto hacia el que se van todas las líneas del suelo y del techo. */
export const OJOS = 0.47;

export interface Geometria {
  /** Ancho y alto de la pantalla. El ancho es también lo que mide la pared de cada obra. */
  vista: number;
  alto: number;
  techo: number;
  altoPared: number;
  /** De columna a columna. Más que la pared, porque están más cerca: al pasar de lado, van más deprisa. */
  paso: number;
  /** De los ojos a la pared. */
  lejos: number;
  /** Altura de los ojos en la pantalla. */
  horizonte: number;
  /** De los ojos al techo y al suelo. */
  arriba: number;
  abajo: number;
  paradas: number;
}

/** La sala es una pared larga, con una columna entre obra y obra. En reposo asoma media columna a cada lado. */
export function geometriaDe(m: { vista: number; alto: number; techo: number; altoPared: number; paradas: number; ordenador?: boolean }): Geometria {
  const paso = m.ordenador ? m.vista + 44 : m.vista * 1.13;
  const arriba = m.altoPared * OJOS;
  return {
    vista: m.vista,
    alto: m.alto,
    techo: m.techo,
    altoPared: m.altoPared,
    paradas: m.paradas,
    paso,
    lejos: paso * 0.866,
    horizonte: m.techo + arriba,
    arriba,
    abajo: m.altoPared - arriba,
  };
}

/** A qué distancia está algo que se apoya en el suelo a esa altura de la sala, comparada con la de la pared. */
export const cercania = ({ arriba, abajo }: Pick<Geometria, 'arriba' | 'abajo'>, pie: number) => abajo / Math.max(abajo, pie - arriba);
