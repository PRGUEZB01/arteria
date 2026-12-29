import type { Relacion, TipoRelacion } from '@/data/tipos';

/** Medidas de cada pieza del árbol. Los que tienen ficha van con su retrato; los demás, en una placa. */
export const RETRATO = { ancho: 104, alto: 122 };
export const PLACA = { ancho: 104, alto: 54 };
/** Para placas con varios nombres. */
const PLACA_ALTA = { ancho: 104, alto: 74 };
export const CENTRO = { ancho: 152, cuadro: 112, renglon: 21, resto: 32 };
const HUECO = 10;
const RAMA = 44;
const ROTULO = 30;

export interface Nodo {
  relacion: Relacion;
  /** Centro horizontal y borde superior. */
  x: number;
  y: number;
  ancho: number;
  alto: number;
  /** Línea propia, con el trazo de su tipo. */
  linea: string;
  /** Camino entero hasta el centro, para resaltarlo al elegirlo. */
  camino: string;
}
export interface Arbol {
  alto: number;
  centro: { x: number; y: number; alto: number };
  nodos: Nodo[];
  /** Tronco común de los grupos que no caben en una fila. */
  troncos: string[];
  /** Letrero de cada grupo, centrado en su `x`. */
  rotulos: { texto: string; x: number; y: number }[];
}

const medida = (r: Relacion) => (r.artista ? RETRATO : r.nombre.length > 30 ? PLACA_ALTA : PLACA);
const altoDe = (fila: Relacion[]) => Math.max(...fila.map((r) => medida(r).alto));
/** Parejas a los lados del tronco. Si sobra uno, corona el extremo. */
const enParejas = (lista: Relacion[], sobraArriba: boolean) => {
  const suelto = lista.length % 2;
  const pares = sobraArriba ? lista.slice(suelto) : lista.slice(0, lista.length - suelto);
  const filas = Array.from({ length: pares.length / 2 }, (_, i) => pares.slice(i * 2, i * 2 + 2));
  if (!suelto) return filas;
  return sobraArriba ? [[lista[0]], ...filas] : [...filas, [lista[lista.length - 1]]];
};
/** Altura a la que llega la rama: el centro del cuadro o de la placa. */
const alturaRama = (r: Relacion, alto: number) => (r.artista ? 46 : alto / 2);
const CURVA = 16;

/** Coloca a los que vinieron antes arriba, a los de su tiempo a los lados y a los que siguieron abajo. */
export function dibujar(relaciones: Relacion[], ancho: number, nombre: string): Arbol {
  // Los nombres largos ocupan dos renglones bajo el cuadro central.
  const altoCentro = CENTRO.cuadro + CENTRO.renglon * (nombre.length > 16 ? 2 : 1) + CENTRO.resto;
  const de = (...tipos: TipoRelacion[]) =>
    tipos.flatMap((t) => relaciones.filter((r) => r.tipo === t)).sort((a, b) => Number(Boolean(b.artista)) - Number(Boolean(a.artista)));
  const antes = de('maestro', 'influencia');
  const juntos = de('contemporaneo');
  const despues = de('discipulo', 'influyo');
  const porFila = Math.max(1, Math.floor((ancho + HUECO) / (RETRATO.ancho + HUECO)));
  const x0 = ancho / 2;
  const nodos: Nodo[] = [];
  const troncos: string[] = [];
  const rotulos: Arbol['rotulos'] = [];
  let y = 0;

  const poner = (relacion: Relacion, x: number, yy: number) => {
    const nodo: Nodo = { relacion, ...medida(relacion), x, y: yy, linea: '', camino: '' };
    nodos.push(nodo);
    return nodo;
  };
  /** Todos en una fila. */
  const enFila = (lista: Relacion[], pegado: 'arriba' | 'abajo') => {
    const alto = altoDe(lista);
    const paso = Math.min(150, Math.max(RETRATO.ancho + HUECO, ancho / (lista.length + 0.6)));
    lista.forEach((r, i) => poner(r, x0 + (i - (lista.length - 1) / 2) * paso, pegado === 'abajo' ? y + alto - medida(r).alto : y));
    y += alto;
  };
  /** Cuando no caben en una fila: un tronco en el medio y una rama corta para cada uno. */
  const rama = Math.min(ancho / 2 - RETRATO.ancho / 2, 132);
  const enTronco = (lista: Relacion[], sobraArriba: boolean) => {
    const puestos: Nodo[] = [];
    enParejas(lista, sobraArriba).forEach((par, i) => {
      if (i) y += HUECO + 6;
      const alto = altoDe(par);
      const eje = Math.max(...par.map((r) => alturaRama(r, medida(r).alto)));
      par.forEach((r, k) =>
        puestos.push(
          poner(r, par.length === 1 ? x0 : x0 + (k ? 1 : -1) * rama, y + (par.length === 1 ? 0 : eje - alturaRama(r, medida(r).alto))),
        ),
      );
      y += alto;
    });
    return puestos;
  };

  let arriba: Nodo[] = [];
  let abajo: Nodo[] = [];
  if (antes.length) {
    rotulos.push({ texto: 'De quién aprendió', x: x0, y });
    y += ROTULO;
    if (antes.length > porFila) arriba = enTronco(antes, true);
    else enFila(antes, 'abajo');
    y += RAMA;
  }

  // Los de su tiempo se reparten a izquierda y derecha, uno a cada lado.
  const lados = [juntos.filter((_, i) => i % 2 === 0), juntos.filter((_, i) => i % 2 === 1)];
  const altoLado = (l: Relacion[]) => l.reduce((n, r) => n + medida(r).alto + HUECO, ROTULO - HUECO);
  const altoMedio = Math.max(altoCentro, ...lados.filter((l) => l.length).map(altoLado));
  const centro = { x: x0, y: y + (altoMedio - altoCentro) / 2, alto: altoCentro };
  const separa = Math.min(ancho / 2 - RETRATO.ancho / 2, 190);
  lados.forEach((l, k) => {
    if (!l.length) return;
    const x = x0 + (k ? 1 : -1) * separa;
    let yl = y + (altoMedio - altoLado(l)) / 2;
    rotulos.push({ texto: 'De su tiempo', x, y: yl });
    yl += ROTULO;
    for (const relacion of l) {
      poner(relacion, x, yl);
      yl += medida(relacion).alto + HUECO;
    }
  });
  y += altoMedio;

  if (despues.length) {
    y += RAMA;
    if (despues.length > porFila) abajo = enTronco(despues, false);
    else enFila(despues, 'arriba');
    y += 4;
    rotulos.push({ texto: 'A quién enseñó o influyó', x: x0, y });
    y += ROTULO;
  }

  const cy = centro.y + CENTRO.cuadro / 2;
  const salidas = { arriba: centro.y + 6, abajo: centro.y + centro.alto + 2 };
  for (const n of nodos) {
    if (arriba.includes(n) || abajo.includes(n)) continue;
    if (n.relacion.tipo === 'contemporaneo') {
      const s = Math.sign(n.x - x0);
      const ny = n.y + alturaRama(n.relacion, n.alto);
      const desde = x0 + s * 48;
      const hasta = n.x - s * (n.relacion.artista ? 36 : n.ancho / 2);
      // Con tres a un lado, la curva pasaría por encima del de en medio: la línea sube o baja por el pasillo que queda junto al centro.
      const pasillo = x0 + s * 60;
      const v = Math.sign(ny - cy);
      n.linea =
        lados.some((l) => l.length > 2 && l.includes(n.relacion)) && Math.abs(ny - cy) > 60
          ? `M${desde} ${cy}Q${pasillo} ${cy} ${pasillo} ${cy + v * 8}V${ny - v * 6}Q${pasillo} ${ny} ${pasillo + s * 6} ${ny}H${hasta}`
          : `M${desde} ${cy}C${(desde + hasta) / 2} ${cy} ${(desde + hasta) / 2} ${ny} ${hasta} ${ny}`;
    } else {
      const sube = n.y < centro.y;
      const y1 = sube ? salidas.arriba : salidas.abajo;
      const y2 = sube ? n.y + n.alto + 2 : n.y + 4;
      // Si los de su tiempo ocupan más alto que el cuadro, primero sale recta hasta dejarlos atrás.
      const sobra = (altoMedio - altoCentro) / 2;
      const y0 = sube ? Math.min(y1, centro.y - sobra + 6) : Math.max(y1, centro.y + centro.alto + sobra + 2);
      n.linea = `M${x0} ${y1}V${y0}C${x0} ${(y0 + y2) / 2} ${n.x} ${(y0 + y2) / 2} ${n.x} ${y2}`;
    }
    n.camino = n.linea;
  }
  // El tronco llega hasta el último; cada rama sale de él con una curva, sin acercarse nunca al borde.
  for (const [grupo, desde, s] of [
    [arriba, salidas.arriba, 1],
    [abajo, salidas.abajo, -1],
  ] as const) {
    if (!grupo.length) continue;
    let fin = desde;
    for (const n of grupo) {
      const lado = Math.sign(n.x - x0);
      if (!lado) {
        const punta = s > 0 ? n.y + n.alto + 2 : n.y + 4;
        n.linea = `M${x0} ${punta + s * RAMA * 0.7}V${punta}`;
        n.camino = `M${x0} ${desde}V${punta}`;
        fin = punta + s * RAMA * 0.7;
        continue;
      }
      const ny = n.y + alturaRama(n.relacion, n.alto);
      const hasta = n.x - lado * (n.relacion.artista ? 36 : n.ancho / 2);
      const giro = `${x0} ${ny + s * CURVA}Q${x0} ${ny} ${x0 + lado * CURVA} ${ny}H${hasta}`;
      n.linea = `M${giro}`;
      n.camino = `M${x0} ${desde}L${giro}`;
      if (s > 0 ? ny + CURVA < fin : ny - CURVA > fin) fin = ny + s * CURVA;
    }
    troncos.push(`M${x0} ${desde}V${fin}`);
  }
  return { alto: y, centro, nodos, troncos, rotulos };
}
