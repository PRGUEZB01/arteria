/** Grados que se gira de una obra a la siguiente: las paredes de una sala de seis lados. */
export const GIRO = 60;
/** Altura de los ojos en la pared, contada desde el techo: el punto hacia el que se van todas las líneas. */
export const OJOS = 0.47;

export interface Geometria {
  /** Ancho y alto de la pantalla. */
  vista: number;
  alto: number;
  techo: number;
  altoPared: number;
  /** De esquina a esquina: lo que mide cada pared. */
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

/**
 * Con `lateral` (las paredes con ventana de Retratos) la esquina cae justo en el borde de la pantalla. Si no, un poco fuera: en
 * reposo asoma media columna.
 */
export function geometriaDe(m: { vista: number; alto: number; techo: number; altoPared: number; paradas: number; ordenador?: boolean; lateral?: boolean }): Geometria {
  const paso = m.lateral ? m.vista : m.ordenador ? m.vista + 44 : m.vista * 1.13;
  const ojos = m.altoPared * OJOS;
  return {
    vista: m.vista,
    alto: m.alto,
    techo: m.techo,
    altoPared: m.altoPared,
    paradas: m.paradas,
    paso,
    lejos: paso / 2 / Math.tan((GIRO * Math.PI) / 360),
    horizonte: m.techo + ojos,
    arriba: ojos,
    abajo: m.altoPared - ojos,
  };
}

/** Lo que se llega a ver del suelo (o del techo) desde la pared hacia quien mira, también a medio giro. */
export function fondoVisible({ lejos }: Geometria, aLaPared: number, alBorde: number) {
  const cerca = (lejos * aLaPared) / Math.max(alBorde, aLaPared + 1);
  return Math.min(lejos * 0.86, Math.ceil(lejos - cerca * 0.58) + 8);
}
