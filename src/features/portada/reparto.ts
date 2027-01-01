/** Con el móvil en horizontal, las salas que se ven a la vez: el resto, deslizando hacia abajo (decisión de Pablo, modelo «Inicio 1»). */
export const EN_FILA = 3;
/** Lo que ocupa a cada lado la columna. */
const COLUMNA = 84;
/** Centro de la puerta `i` de una fila de `total`, en una pared de ese ancho. */
export const centroDe = (i: number, total: number, ancho: number) => Math.round(COLUMNA + ((ancho - COLUMNA * 2) / total) * (i + 0.5));
/** Medidas de las puertas de una fila con el móvil en horizontal: `arriba` es el sitio del foco, y debajo caben el nombre en dos líneas y los años. */
export function enFila(total: number, ancho: number, visto: number) {
  const tramo = (ancho - COLUMNA * 2) / total;
  const letra = Math.min(20, Math.max(16, tramo / 9.2));
  const texto = Math.ceil(letra * 1.1) * 2 + 28;
  // De tres en tres, la tabla del bar cuelga en el hueco que queda entre dos cuadros. De cuatro en cuatro no lo hay, y va por encima.
  const arriba = total > EN_FILA ? 58 : 32;
  const w = Math.round(Math.min(tramo - (total > EN_FILA ? 26 : 46), 240));
  return { tramo, letra, arriba, w, h: Math.round(Math.min(visto - arriba - texto, w * 1.25)) };
}

/** Lo que ocupa el texto de una puerta: su nombre en dos líneas, el siglo y los años. */
const TEXTO = 101;
const RODAPIE = 28;

/**
 * Cómo se cuelgan las puertas de los movimientos en la pared. Si caben todas a buen tamaño, quedan quietas. Si no, no se
 * encogen: la pared se recorre hacia abajo. Así valen igual tres salas que nueve.
 */
export function repartir(total: number, { ancho, altoPared, ordenador }: { ancho: number; altoPared: number; ordenador: boolean }) {
  const visto = altoPared - RODAPIE;
  const apaisado = ancho > altoPared * 1.35;
  const columnas = Math.min(total, apaisado ? (total > 5 && ancho / total < 190 ? Math.ceil(total / 2) : total) : ancho >= 700 ? 3 : 2);
  const filas = Math.ceil(total / columnas);
  // Arriba, sitio para el foco y la tabla del bar que cuelga de él.
  const [arriba, abajo, entre] = visto < 300 ? [76, 20, 18] : ordenador ? [104, 26, 16] : [106, 40, 26];
  const w = Math.min((ancho - 56) / columnas - 14, 220);
  const deseado = w * 1.25;
  const cabe = (visto - arriba - abajo - entre * (filas - 1)) / filas - TEXTO;
  const minimo = ordenador ? 120 : filas === 1 ? 70 : deseado * 0.92;
  // Recorriendo la pared, siempre asoma la fila siguiente: es lo que avisa de que hay más.
  const h = Math.round(cabe >= minimo ? Math.min(deseado, cabe) : Math.min(deseado, visto * (visto < 300 ? 0.46 : 0.6)));
  return { columnas, w: Math.floor(w), h, arriba, abajo, entre, visto, largo: arriba + abajo + filas * (h + TEXTO) + (filas - 1) * entre };
}
