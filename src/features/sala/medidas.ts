import type { ObraCompleta } from '@/data/tipos';
import { bultoDe } from '@/features/escultura/modelos';
import { PROPORCION_PEANA } from '@/features/escultura/reparto';

export interface Tramo {
  ancho: number;
  alto: number;
  altoPared: number;
  /** Hueco que hay que dejar libre a cada lado, para las ventanas. */
  lateral?: number;
}

export interface Colocacion {
  escultura: boolean;
  /** Grueso del marco. */
  grosor: number;
  /** Medidas de la foto, siempre con su proporción original. */
  foto: { ancho: number; alto: number };
  /** Distancia desde el techo hasta el borde superior de lo expuesto. */
  arriba: number;
  /** Zona que debe iluminar el foco. */
  luz: { centroY: number; ancho: number; alto: number };
  pedestal: { ancho: number; alto: number } | null;
  /** Con el móvil en horizontal la cartela va al lado de la obra. */
  alLado: boolean;
  anchoCartela: number;
  /** Desde el centro hasta el borde de lo expuesto, con su cartela. */
  ocupa: number;
}

/** Con menos, la talla no se aprecia; con más, el cuadro pierde sitio en el móvil. */
const grosorDe = (ancho: number, alto: number) => (alto < 420 ? 20 : Math.min(ancho, alto) < 600 ? 28 : 34);
/** Lo que ocupan por arriba la cornisa y el foco, y por abajo el rodapié, sin contar el aire. */
const TECHO = 62;
const RODAPIE = 28;
/** De la obra al suelo: la separación, la cartela con las líneas que vaya a tener y el rodapié, que siempre se ve. */
function huecoCartela(obra: ObraCompleta, ancho: number) {
  const letra = Math.min(300, Math.max(200, ancho - 20)) - 38;
  const titulo = obra.titulo.length * 9.4 > letra ? 2 : 1;
  const detalle = (obra.artista.nombre.length + (obra.fecha?.length ?? 0) + 2) * 7.3 > letra ? 2 : 1;
  return 14 + 61 + titulo * 21 + detalle * 19 + RODAPIE + 5;
}
/** Entre la obra y la cartela, cuando va al lado. */
export const SEPARACION = 26;

const encajar = (proporcion: number, maxAncho: number, maxAlto: number) => {
  const ancho = Math.min(maxAncho, maxAlto * proporcion);
  return { ancho: Math.round(ancho), alto: Math.round(ancho / proporcion) };
};

/** Decide el tamaño y la altura a la que se expone cada obra. */
export function colocar(obra: ObraCompleta, { ancho, alto, altoPared, lateral = 0 }: Tramo): Colocacion {
  const proporcion = obra.derechos.ancho / obra.derechos.alto;
  const alLado = altoPared < 330;
  /** Con la cartela al lado, se estrecha si hace falta sitio para la ventana. */
  const contar = (luz: number) => {
    const anchoCartela = alLado
      ? Math.min(210, Math.max(150, ancho / 2 - luz / 2 - SEPARACION - Math.max(12, lateral)))
      : Math.min(300, Math.max(200, luz - 20));
    return { anchoCartela, ocupa: luz / 2 + (alLado ? SEPARACION + anchoCartela + 6 : 0) };
  };

  const bulto = bultoDe(obra.id);
  if (bulto) {
    // Sin marco, la escultura se queda con todo el sitio que hay entre el foco y su pedestal, que siempre es algo más ancho que ella.
    const pie = altoPared + (alto - altoPared) * (alLado ? 0.2 : 0.44);
    const libre = pie - (alLado ? 36 : 64);
    // Las anchas ocupan más pared, y su pedestal sobresale menos: si no, en el móvil saldrían pequeñas.
    const [cabe, vuelo] = bulto.proporcion > 0.75 ? [0.86, 1.14] : [0.76, 1.22];
    const maxAncho = Math.min(ancho * cabe, 520);
    const q = bulto.proporcion * vuelo * PROPORCION_PEANA;
    const ideal = Math.min((libre * q) / (1 + q), maxAncho * vuelo * PROPORCION_PEANA);
    const altoPedestal = Math.round(Math.min((ancho - 8) * PROPORCION_PEANA, alLado ? 60 : Math.max(150, ideal)));
    const foto = encajar(bulto.proporcion, alLado ? ancho - 392 : maxAncho, libre - altoPedestal);
    const arriba = pie - altoPedestal - foto.alto;
    const pedestal = { ancho: Math.round(altoPedestal / PROPORCION_PEANA), alto: altoPedestal };
    return {
      escultura: true,
      grosor: 0,
      foto,
      arriba,
      luz: { centroY: arriba + foto.alto / 2, ancho: foto.ancho, alto: foto.alto },
      pedestal,
      alLado,
      ...contar(Math.max(foto.ancho, pedestal.ancho)),
    };
  }

  if (obra.categoria === 'esculturas') {
    const altoPedestal = alLado ? 46 : Math.round(Math.min(164, Math.max(150, alto * 0.21)));
    const pie = altoPared + (alto - altoPared) * 0.42;
    const foto = encajar(
      proporcion,
      // En horizontal se deja sitio a la derecha para la cartela.
      alLado ? ancho - 392 : Math.min(ancho * 0.76, 560),
      Math.min(pie - altoPedestal - (alLado ? 42 : 62), altoPared * (alLado ? 1 : 0.62)),
    );
    const arriba = pie - altoPedestal - foto.alto;
    return {
      escultura: true,
      grosor: 0,
      foto,
      arriba,
      luz: { centroY: arriba + foto.alto / 2, ancho: foto.ancho, alto: foto.alto },
      pedestal: { ancho: Math.min(ancho - 8, Math.max(foto.ancho + 28, alLado ? 0 : 216)), alto: altoPedestal },
      alLado,
      ...contar(foto.ancho),
    };
  }

  const g = grosorDe(ancho, alto);
  // Los cuadros grandes se ven más grandes, sin llegar a la escala real.
  const escala = proporcion < 1 ? Math.min(1, Math.max(0.8, Math.sqrt((obra.alto_cm ?? 120) / 168))) : 1;
  const maxAncho = Math.min(ancho * 0.8, 680, ancho - lateral * 2);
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
    escultura: false,
    grosor: g,
    foto,
    arriba: centroY - foto.alto / 2 - g,
    luz: { centroY, ancho: foto.ancho + g * 2, alto: foto.alto + g * 2 },
    pedestal: null,
    alLado,
    ...contar(foto.ancho + g * 2),
  };
}
