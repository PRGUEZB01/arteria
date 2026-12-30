import type { Compositor, Pieza } from '@/data/musica';
import type { Detalle } from '@/data/victor';

/** Lo que se pide con el café: el tipo, la leche y los terrones, cada uno por su puesto en la lista. */
export interface Pedido {
  cafe: number;
  leche: number;
  azucar: number;
}
export const CAFES = [
  { nombre: 'Moca', tinta: '#3a1a0c', dice: 'Moca. Huele a chocolate y no lleva ni una onza. ¿Con leche?' },
  { nombre: 'Blue Mountain', tinta: '#4a2411', dice: 'Blue Mountain, de Jamaica. Fino como un soneto. ¿Con leche?' },
  { nombre: 'Kilimanjaro', tinta: '#2c1309', dice: 'Kilimanjaro. Este despierta hasta a un regente jubilado. ¿Con leche?' },
  { nombre: 'De puchero', tinta: '#231008', dice: 'De puchero, como toda la vida. ¿Con leche?' },
  { nombre: 'Mezcla de la casa', tinta: '#40200f', dice: 'La mezcla de la casa. No me pregunte qué lleva: cambia según el día. ¿Con leche?' },
];
export const LECHES = [
  { nombre: 'Sin leche', cuanta: 0, dice: 'Solo, sin miedo. ¿Y de azúcar?' },
  { nombre: 'Una gota', cuanta: 0.32, dice: 'Una gota, para que no se ofenda. ¿Y de azúcar?' },
  { nombre: 'Mitad y mitad', cuanta: 0.6, dice: 'Mitad y mitad: un café diplomático. ¿Y de azúcar?' },
  { nombre: 'Mucha', cuanta: 0.8, dice: 'Eso ya es leche con recuerdos de café. ¿Y de azúcar?' },
];
export const AZUCARES = [
  { nombre: 'Sin azúcar', dice: 'Sin azúcar. ¡Qué entereza! Toque la taza para dar un sorbo.' },
  { nombre: 'Un terrón', dice: 'Un terrón, lo justo. Toque la taza y dele un sorbo, que está recién hecho.' },
  { nombre: 'Dos terrones', dice: 'Dos terrones: hoy toca darse un gusto. Toque la taza para dar un sorbo.' },
  { nombre: 'Tres terrones', dice: '¡Tres! Le he puesto también el café, que quedaba un hueco. Toque la taza para beber.' },
];
/** Lo que da de sí una taza. */
export const SORBOS = 6;
export const QUE_CAFE = '¡Marchando! ¿De cuál se lo pongo?';

const mezcla = (a: string, b: string, t: number) => {
  const c = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(c(a, i) + (c(b, i) - c(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
};
/** El color con el que queda el café al echarle la leche. */
export const colorDe = (cafe: number, leche: number) => mezcla(CAFES[cafe].tinta, '#efd2a4', LECHES[leche].cuanta);

/** Lo que suena durante un café: la pieza entera o, si es muy larga, uno de sus movimientos. */
export interface Toca {
  pieza: Pieza;
  parte: string;
  desde: number;
  hasta: number;
}
export function queToca(pieza: Pieza, azar: () => number = Math.random): Toca {
  const { partes } = pieza;
  const fin = pieza.termina ?? pieza.segundos;
  if (!partes) return { pieza, parte: pieza.parte, desde: 0, hasta: fin };
  const i = Math.floor(azar() * partes.length);
  return { pieza, parte: partes[i].nombre, desde: partes[i].segundo, hasta: partes[i + 1]?.segundo ?? fin };
}

/** Los segundos de música a los que don Víctor suelta cada comentario: al principio seguidos, y luego cada vez menos. */
export const CUANDO = [9, 34, 64, 98, 138, 184, 238, 300, 370, 450, 540, 640, 750];

const barajar = <T>(lista: T[], azar: () => number) => {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};
const EMPIEZA = [
  (n: string) => `Chist… Empieza ${n}. Deje que la taza le caliente las manos.`,
  (n: string) => `Mire qué suerte: hoy nos toca ${n}.`,
  (n: string) => `${n}, ni más ni menos. Póngase cómodo.`,
];
/**
 * Lo que irá diciendo de quien suena, en orden: primero quién es; luego algo de la pieza o de quien la toca, mezclado con
 * cosas del compositor. Lo que ya se ha oído en otros cafés (`oidos`) queda para el final.
 */
export function comentarios({ pieza }: Toca, compositor: Compositor, detalles: Detalle[], oidos: ReadonlySet<string>, azar: () => number = Math.random) {
  const suyos = detalles.filter((d) => d.de === pieza.id || d.de === compositor.id || pieza.interprete.includes(d.de)).map((d) => d.dice);
  const mezclados = barajar(suyos, azar);
  const deLaPieza = mezclados.findIndex((t) => detalles.some((d) => d.dice === t && d.de === pieza.id));
  if (deLaPieza > 0) mezclados.unshift(...mezclados.splice(deLaPieza, 1));
  const orden = [...mezclados.filter((t) => !oidos.has(t)), ...mezclados.filter((t) => oidos.has(t))];
  return [EMPIEZA[Math.floor(azar() * EMPIEZA.length)](compositor.corto), ...orden].slice(0, CUANDO.length);
}
