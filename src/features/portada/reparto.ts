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
