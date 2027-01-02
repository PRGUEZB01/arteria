import type { ObraCompleta } from '@/data/tipos';
import type { Bulto } from '@/features/escultura/modelos';
import { altoDe, holgura, PROPORCION_PEANA } from '@/features/escultura/reparto';

export interface Tramo {
  ancho: number;
  alto: number;
  altoPared: number;
  /** Hueco que hay que dejar libre a cada lado, para las ventanas. */
  lateral?: number;
  /** En el ordenador la obra ocupa casi toda la pared y la cartela va a su lado. */
  ordenador?: boolean;
  /** Con el móvil en horizontal, la pared llega de arriba abajo: la obra a la izquierda y su cartela a la derecha. */
  tumbado?: boolean;
}

export interface Colocacion {
  /** Grueso del marco. */
  grosor: number;
  /** Medidas de la foto, siempre con su proporción original. */
  foto: { ancho: number; alto: number };
  /** Distancia desde el techo hasta el borde superior de lo expuesto. */
  arriba: number;
  /** Zona que debe iluminar el foco. */
  luz: { centroY: number; ancho: number; alto: number };
  /** Con el móvil en horizontal la cartela va al lado de la obra. */
  alLado: boolean;
  anchoCartela: number;
  /** En el ordenador, a qué distancia de la obra va la cartela y cuánto más arriba que el borde de abajo del marco. */
  amplia?: { calle: number; abajo: number };
  /** Con el móvil en horizontal: el centro de la obra, y dónde va la cartela, contada desde la esquina de la obra. */
  tumbada?: { centroX: number; izquierda: number; arriba: number; alto: number };
  /** Desde el centro hasta el borde de lo expuesto, con su cartela. */
  ocupa: number;
}

/** Con menos, la talla no se aprecia; con más, el cuadro pierde sitio en el móvil. */
const grosorDe = (ancho: number, alto: number) => (alto < 420 ? 20 : Math.min(ancho, alto) < 600 ? 28 : 34);
/** Lo que ocupan por arriba la cornisa y el foco, y por abajo el rodapié, sin contar el aire. */
const TECHO = 62;
const RODAPIE = 28;
/** El título que lleva la cartela: el corto, si lo tiene y el entero no cabría en dos líneas. */
export const enCartela = ({ titulo, titulo_corto }: ObraCompleta, anchoCartela = 240) =>
  ((anchoCartela < 240 || titulo.length > 55) && titulo_corto) || titulo;
/** Lo mismo con el autor: si es obra de su taller o de dos pintores, la cartela también lo dice. */
export const autorEnCartela = ({ atribucion: a, artista }: ObraCompleta) => (a && !a.startsWith('Atribuida') ? a : artista.nombre);
/** De la obra al suelo: la separación, la cartela con las líneas que vaya a tener y el rodapié, que siempre se ve. */
export function huecoCartela(obra: ObraCompleta, ancho: number) {
  const cartela = Math.min(300, Math.max(200, ancho - 20));
  const letra = cartela - 38;
  const titulo = enCartela(obra, cartela).length * 9.4 > letra ? 2 : 1;
  const detalle = (autorEnCartela(obra).length + (obra.fecha?.length ?? 0) + 2) * 7.3 > letra ? 2 : 1;
  return 14 + 61 + titulo * 21 + detalle * 19 + RODAPIE + 5;
}
/** Entre la obra y la cartela, cuando va al lado. */
export const SEPARACION = 26;

const entre = (menos: number, v: number, mas: number) => Math.round(Math.min(mas, Math.max(menos, v)));
const encajar = (proporcion: number, maxAncho: number, maxAlto: number) => {
  const ancho = Math.min(maxAncho, maxAlto * proporcion);
  return { ancho: Math.round(ancho), alto: Math.round(ancho / proporcion) };
};

/** Cómo se reparte el alto de la pantalla entre techo, pared y suelo. */
export function alturas(alto: number, margenArriba: number, ordenador = false, tumbado = false) {
  // Con el móvil en horizontal no hay techo ni suelo que valgan: toda la altura es para la obra.
  if (tumbado) return { techo: 0, altoSuelo: SUELO_TUMBADO, altoSala: alto, altoPared: alto - SUELO_TUMBADO };
  const techo = margenArriba + (alto < 480 ? 34 : 58);
  // En el ordenador, menos suelo: esa altura la gana la obra.
  const altoSuelo = Math.round(ordenador ? Math.min(150, Math.max(92, alto * 0.15)) : Math.min(210, Math.max(84, alto * 0.21)));
  return { techo, altoSuelo, altoSala: alto - techo, altoPared: alto - techo - altoSuelo };
}

const SUELO_TUMBADO = 14;
/** Con el móvil en horizontal: lo que asoma a cada lado de una sala la media columna, y cuánto más pequeña es la columna. */
export const LADO_TUMBADO = 46;
export const COLUMNA_TUMBADA = { centro: 36, escala: 0.74 };
/** Alto de los botones que van debajo de la cartela. */
const BOTONES = 48;

/** Con el móvil en horizontal, el letrero de pie va en la esquina, entre la cartela y la columna. Si le quitaría demasiado sitio a la obra, no se pone. */
export function letreroTumbado(ancho: number, altoPared: number, lateral = 0) {
  const lado = Math.max(LADO_TUMBADO, lateral);
  if (ancho - lado * 2 < 470) return null;
  const altura = entre(200, altoPared * 0.7, 262);
  const k = altura / 274;
  const x = Math.round(ancho - lado - 6 - 66 * k);
  return { x, pie: altoPared + 7, altura, izquierda: Math.round(x - 52 * k) };
}

/** Con el móvil en horizontal, el sitio de la cartela y de sus botones es el mismo en todas las obras. */
export function sitioCartela(ancho: number, altoPared: number, lateral = 0) {
  const letrero = letreroTumbado(ancho, altoPared, lateral);
  const fuera = letrero ? ancho - letrero.izquierda + 8 : Math.max(LADO_TUMBADO, lateral) + 8;
  const cartela = entre(150, ancho * 0.22, 210);
  const abajo = altoPared - RODAPIE - 4 - BOTONES;
  return { izquierda: ancho - fuera - cartela, derecha: fuera, ancho: cartela, arriba: 46, abajo, pie: RODAPIE + SUELO_TUMBADO + 4 };
}

/** Con el móvil en horizontal: la obra todo lo grande que cabe, a la izquierda, y la cartela a la derecha. */
function colocarTumbada(obra: ObraCompleta, { ancho, altoPared, lateral = 0 }: Tramo): Colocacion {
  const c = sitioCartela(ancho, altoPared, lateral);
  const [desde, hasta] = [Math.max(LADO_TUMBADO, lateral) + 8, c.izquierda - 14];
  const [techo, suelo] = [42, altoPared - RODAPIE - 5];
  const g = obra.categoria === 'esculturas' ? 20 : 16;
  const foto = encajar(obra.derechos.ancho / obra.derechos.alto, hasta - desde - g * 2, suelo - techo - g * 2);
  const centroX = (desde + hasta) / 2;
  const centroY = (techo + suelo) / 2;
  const luz = { centroY, ancho: foto.ancho + g * 2, alto: foto.alto + g * 2 };
  const arriba = centroY - luz.alto / 2;
  return {
    grosor: g,
    foto,
    arriba,
    luz,
    alLado: true,
    anchoCartela: c.ancho,
    tumbada: { centroX, izquierda: c.izquierda - (centroX - luz.ancho / 2), arriba: c.arriba - arriba, alto: c.abajo - c.arriba },
    ocupa: ancho / 2 - LADO_TUMBADO,
  };
}

/** Lo más ancho que se cuenta para exponer una obra. */
export const ANCHO_TRAMO = 820;


/** Lo que se reserva a cada lado de la obra en el ordenador: su cartela y, más afuera, el candelabro o la ventana. */
const lados = (ancho: number, lateral?: number) => ({
  anchoCartela: entre(150, ancho * 0.128, 210),
  calle: entre(26, ancho * 0.025, 44),
  afuera: lateral ? entre(154, ancho * 0.158, 280) : 50,
});
const anchoMayor = (ancho: number, lateral?: number) => {
  const { anchoCartela, calle, afuera } = lados(ancho, lateral);
  return Math.min(1180, ancho - (anchoCartela + calle + afuera) * 2);
};

/** Dónde se apoya el letrero de pie: a la derecha, entre la obra más ancha que puede haber y la columna o la ventana. */
export function sitioLetrero({ ancho, alto, altoPared, lateral }: Tramo) {
  const { calle, anchoCartela } = lados(ancho, lateral);
  const altura = entre(208, altoPared * 0.44, 330);
  return {
    x: Math.round((ancho + anchoMayor(ancho, lateral)) / 2 + calle * 0.3 + anchoCartela / 2),
    // Por encima de las flechas de pasar, que ocupan los 64 puntos de abajo.
    pie: Math.round(Math.min(altoPared + (alto - altoPared) * 0.31, alto - 68 - altura * 0.054)),
    altura,
  };
}

/** En el ordenador: la obra centrada, casi de la cornisa al rodapié, y su cartela pequeña a la izquierda. */
function colocarAmplia(obra: ObraCompleta, { ancho, altoPared, lateral }: Tramo): Colocacion {
  const proporcion = obra.derechos.ancho / obra.derechos.alto;
  const { anchoCartela, calle } = lados(ancho, lateral);
  const [desde, hasta] = [58, altoPared - RODAPIE - 16];
  const g = obra.categoria === 'esculturas' ? entre(26, altoPared * 0.075, 56) : entre(28, altoPared * 0.066, 46);
  const foto = encajar(proporcion, anchoMayor(ancho, lateral) - g * 2, hasta - desde - g * 2);
  const centroY = (desde + hasta) / 2;
  const luz = { centroY, ancho: foto.ancho + g * 2, alto: foto.alto + g * 2 };
  return {
    grosor: g,
    foto,
    arriba: centroY - luz.alto / 2,
    luz,
    alLado: true,
    anchoCartela,
    amplia: { calle, abajo: Math.round(luz.alto * 0.15) },
    ocupa: luz.ancho / 2 + calle + anchoCartela,
  };
}

/** Decide el tamaño y la altura a la que se expone cada obra. */
export function colocar(obra: ObraCompleta, tramo: Tramo): Colocacion {
  if (tramo.tumbado) return colocarTumbada(obra, tramo);
  if (tramo.ordenador) return colocarAmplia(obra, tramo);
  const { ancho, alto, altoPared, lateral = 0 } = tramo;
  const proporcion = obra.derechos.ancho / obra.derechos.alto;
  const alLado = altoPared < 330;
  /** Con la cartela al lado, se estrecha si hace falta sitio para la ventana. */
  const contar = (luz: number) => {
    const anchoCartela = alLado
      ? Math.min(210, Math.max(150, ancho / 2 - luz / 2 - SEPARACION - Math.max(12, lateral)))
      : Math.min(300, Math.max(200, luz - 20));
    return { anchoCartela, ocupa: luz / 2 + (alLado ? SEPARACION + anchoCartela + 6 : 0) };
  };

  const escultura = obra.categoria === 'esculturas';
  // El de las esculturas lleva paspartú: en una pantalla pequeña se estrecha, para que no le quite sitio a la foto.
  const g = escultura ? Math.round(Math.max(20, Math.min(ancho * 0.087, altoPared * 0.056, 44))) : grosorDe(ancho, alto);
  // Los cuadros grandes se ven más grandes, sin llegar a la escala real.
  const escala = proporcion < 1 && !escultura ? Math.min(1, Math.max(0.8, Math.sqrt((obra.alto_cm ?? 120) / 168))) : 1;
  // Una obra muy ancha, como un tríptico, deja sitio a su cartela cuando va al lado.
  const maxAncho = Math.min(ancho * 0.8, 680, ancho - lateral * 2, alLado && proporcion > 2 ? ancho - 2 * (SEPARACION + 150 + 6) : ancho);
  // Con el móvil tumbado, la obra se cuelga entre el foco y el rodapié.
  const [desde, hasta] = [40, altoPared - RODAPIE - 10];
  const colgar = (cartela: number) =>
    encajar(proporcion, maxAncho - g * 2, ((alLado ? hasta - desde : Math.min(altoPared * 0.58, altoPared - TECHO - cartela)) - g * 2) * escala);
  // El ancho de la cartela depende del de la obra, y el alto que queda para la obra, de la cartela: se afina en dos vueltas.
  const cartela = huecoCartela(obra, colgar(huecoCartela(obra, maxAncho)).ancho + g * 2);
  const foto = colgar(cartela);
  // La cartela nunca debe tapar el rodapié.
  const masBajo = altoPared - cartela - g - foto.alto / 2;
  const centroY = alLado ? (desde + hasta) / 2 : Math.min(altoPared * 0.48, masBajo);
  return {
    grosor: g,
    foto,
    arriba: centroY - foto.alto / 2 - g,
    luz: { centroY, ancho: foto.ancho + g * 2, alto: foto.alto + g * 2 },
    alLado,
    ...contar(foto.ancho + g * 2),
  };
}

/** Dónde queda una escultura recortada en su pedestal con volumen, para verla en 3D. El pedestal siempre es algo más ancho que ella. */
export function colocarEnPeana(bulto: Bulto, { ancho, alto, altoPared }: Tramo) {
  const bajo = altoPared < 330;
  const pie = altoPared + (alto - altoPared) * (bajo ? 0.2 : 0.44);
  const libre = pie - (bajo ? 36 : 64);
  const { cabe, vuelo, tope } = holgura(bulto.proporcion);
  const maxAncho = bajo ? Math.min(ancho * 0.6, libre) : Math.min(ancho * cabe, tope);
  const q = bulto.proporcion * vuelo * PROPORCION_PEANA;
  const ideal = Math.min((libre * q) / (1 + q), maxAncho * vuelo * PROPORCION_PEANA);
  const altoPedestal = Math.round(Math.min((ancho - 8) * PROPORCION_PEANA, Math.max(bajo ? 108 : 150, ideal)));
  const pedestal = { ancho: Math.round(altoPedestal / PROPORCION_PEANA), alto: altoPedestal };
  const figura = encajar(bulto.proporcion, maxAncho, libre - altoPedestal);
  const foto = { ancho: figura.ancho, alto: altoDe(bulto, figura.ancho, pedestal.ancho) };
  return { foto, pedestal, arriba: pie - altoPedestal - foto.alto };
}
