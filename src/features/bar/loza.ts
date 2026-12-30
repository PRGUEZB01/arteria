import tazas from './tazas.json';

const posar = tazas.flatMap((t, i) => (t.es === 'posar' ? [i] : []));
const alguna = (lista: number[]) => lista[Math.floor(Math.random() * lista.length)] as number;

/** Los dos archivos van subidos de volumen, para que no pierdan detalle. Al sonar se dejan en su sitio. */
export const EN_SU_SITIO = 1 / 3.2;

/** Los sonidos de loza de `tazas.mp3`, uno detrás de otro, y cuándo suena cada uno. Los hace `scripts/bar/murmullo.py`. */
export const loza = {
  piezas: tazas,
  otra: (ultima: number) => alguna(tazas.flatMap((t, i) => (t.es === tazas[ultima]?.es ? [] : [i]))),
  alPosar: () => alguna(posar),
  /** Lo que se espera hasta la siguiente, en milisegundos. */
  pausa: () => 9000 + Math.random() * 10000,
};
