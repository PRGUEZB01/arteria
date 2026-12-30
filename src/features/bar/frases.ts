/** Lo que dice don Víctor al acercarse a la barra, según la hora. Son de ambiente: no cuentan nada que haya que contrastar. */
const POR_HORA: [desde: number, frases: string[]][] = [
  [0, ['¡Caramba, qué horas! A estas alturas de la noche solo quedamos los cómicos y yo. Siéntese, ande.']],
  [6, ['¡Buenos días! Madruga usted como un panadero. El café está recién hecho y la lengua, bien descansada.', '¡Buenos días, buenos días! Pase, que se escapa el calor. ¿Lo de siempre?']],
  [13, ['¡Buenas tardes! A esta hora empezaban las comedias en los corrales. Llega usted a tiempo.', '¡Buenas tardes! Le he guardado el mejor sitio de la barra. Bueno, y el único limpio.']],
  [20, ['¡Buenas noches! La mejor hora para las historias: ya nadie tiene prisa.', '¡Buenas noches! En Vetusta, a estas horas, ya estarían todos en el casino hablando mal de alguien. Aquí hablamos bien.']],
];
const SIEMPRE = [
  '¡Hombre! ¡Pase, pase! Aquí siempre hay sitio para alguien con ganas de escuchar.',
  '¡Dichosos los ojos! Estaba yo aquí, secando la misma taza desde hace un rato, a ver si entraba alguien.',
  'Acérquese, acérquese, que la barra no muerde. Y yo, a mi edad, tampoco.',
  '¡Qué alegría! Ya pensaba que me iba a tocar contarle las historias a la cafetera, y ella solo resopla.',
];

export function saludo(ahora = new Date(), azar = Math.random) {
  const deHora = POR_HORA.findLast(([desde]) => ahora.getHours() >= desde)?.[1] ?? [];
  const lista = azar() < 0.5 ? deHora : SIEMPRE;
  return lista[Math.floor(azar() * lista.length)] as string;
}

/** Cuando ya las ha contado todas y vuelve a empezar. */
export const VUELTA = '¡Ay, amigo mío! Me ha dejado usted sin repertorio: ya se las he contado todas. Volvemos a empezar, que las buenas ganan la segunda vez.';
