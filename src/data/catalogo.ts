import artistasJson from '../../content/artistas.json';
import biografiasJson from '../../content/biografias.json';
import obrasJson from '../../content/catalogo_60_obras.json';
import deMovimientoJson from '../../content/catalogo_movimientos.json';
import fichasJson from '../../content/fichas.json';
import fuentesJson from '../../content/fuentes.json';
import imagenesJson from '../../content/imagenes.json';
import movimientosJson from '../../content/movimientos.json';
import museosJson from '../../content/museos.json';
import nombres from '../../content/nombres.json';
import previasJson from '../../content/previas.json';

import { buscar, type Entrada, type Hallazgo, iniciales, preparar } from './busqueda';
import { IMAGENES, DE_SALA, MEDIANAS, MINIATURAS } from './imagenes';
import { marcoDe } from './marcos';
import type {
  Artista,
  Biografia,
  Categoria,
  Ficha,
  Fuente,
  Movimiento,
  Museo,
  Obra,
  ObraCompleta,
  Pieza,
  RegistroImagen,
  Relacion,
  SalaMovimiento,
} from './tipos';

// Único punto de acceso a los datos. Las pantallas nunca leen los JSON directamente.
const artistas = new Map((artistasJson as Artista[]).map((a) => [a.id, a]));
const imagenes = new Map((imagenesJson as RegistroImagen[]).map((i) => [i.id, i]));

const obras: ObraCompleta[] = [...(obrasJson as Obra[]), ...(deMovimientoJson as Obra[])].flatMap((obra) => {
  const artista = artistas.get(obra.artista);
  const derechos = imagenes.get(obra.imagen);
  const fuente = IMAGENES[obra.imagen];
  return artista && derechos && fuente ? [{ ...obra, artista, derechos, fuente }] : [];
});

const porId = new Map(obras.map((o) => [o.id, o]));

export const obraPorId = (id: string) => porId.get(id);

const fichas = new Map((fichasJson as Ficha[]).map((f) => [f.obra, f]));
export const fichaDe = (id: string) => fichas.get(id);
export const fuentesDe = (id: string) => (fuentesJson as Fuente[]).filter((f) => f.obra === id);

const ROMANOS = ['XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
/** Siglo según la fecha documentada: 1800 es todavía siglo XVIII. */
export const sigloDe = (obra: ObraCompleta) => (obra.anio ? (ROMANOS[Math.ceil(obra.anio / 100) - 15] ?? null) : null);

export const MUSEOS = museosJson as Museo[];
export const MOVIMIENTOS = movimientosJson as Movimiento[];
export const museoDe = (obra: ObraCompleta) => MUSEOS.find((m) => m.en_catalogo.includes(obra.museo));
export const movimientoDe = (obra: ObraCompleta) => MOVIMIENTOS.find((m) => m.en_catalogo.includes(fichaDe(obra.id)?.movimiento ?? ''));
/** Movimiento al que pertenece un texto como «Alto Renacimiento». */
export const movimientoDeTexto = (texto?: string) => MOVIMIENTOS.find((m) => m.en_catalogo.includes(texto ?? ''));

export interface DatosPuerta {
  id: Categoria;
  nombre: string;
  /** Obra que se ve en la puerta. */
  portada: string;
}
/** Salas por movimientos, por orden de época. Las primeras que se ven al entrar. */
export const MOVIMIENTOS_EN_SALA: (DatosPuerta & { id: SalaMovimiento })[] = [
  { id: 'primitivos-flamencos', nombre: 'Primitivos flamencos', portada: 'obra-063' },
  { id: 'renacimiento-manierismo', nombre: 'Renacimiento y Manierismo', portada: 'obra-076' },
  { id: 'siglo-de-oro', nombre: 'Siglo de Oro español', portada: 'obra-089' },
  { id: 'barroco-europeo', nombre: 'Barroco europeo', portada: 'obra-104' },
  { id: 'rococo-neoclasicismo', nombre: 'Rococó y Neoclasicismo', portada: 'obra-109' },
  { id: 'goya-romanticismo', nombre: 'Goya y el Romanticismo', portada: 'obra-121' },
  { id: 'realismo-historia', nombre: 'Realismo y pintura de historia', portada: 'obra-132' },
  { id: 'impresionismo-luz', nombre: 'Impresionismo y luz', portada: 'obra-138' },
  { id: 'postimpresionismo-simbolismo', nombre: 'Postimpresionismo y simbolismo', portada: 'obra-149' },
];
/** Las cuatro primeras salas de la colección. */
export const CATEGORIAS: DatosPuerta[] = [
  { id: 'retratos', nombre: 'Retratos', portada: 'obra-024' },
  { id: 'paisajismo', nombre: 'Paisajismo', portada: 'obra-005' },
  { id: 'esculturas', nombre: 'Esculturas', portada: 'obra-044' },
  { id: 'pintura-clasica', nombre: 'Pintura clásica', portada: 'obra-046' },
];
/** Todas las salas, en el orden en que se recorren. */
export const SALAS: DatosPuerta[] = [...MOVIMIENTOS_EN_SALA, ...CATEGORIAS];

const estaEn = (o: ObraCompleta, sala: string) => o.categoria === sala || Boolean(o.tambien_en?.includes(sala as Categoria));
/** Obras de una sala, en el orden en que se recorren. Las de los movimientos van por fecha; las demás, reunidas por artista. */
const porSala = new Map(
  SALAS.map(({ id }) => {
    const suyas = obras.filter((o) => estaEn(o, id));
    const artista = (o: ObraCompleta) => suyas.findIndex((x) => x.artista.id === o.artista.id);
    const orden = CATEGORIAS.some((c) => c.id === id) ? artista : (o: ObraCompleta) => o.anio ?? 0;
    return [id as string, suyas.sort((a, b) => orden(a) - orden(b))];
  }),
);
export const obrasDe = (categoria: string) => porSala.get(categoria) ?? [];

/** Las fechas que cubre una sala, contadas con sus propias obras: «Siglo XVII» y «De 1600 a 1665». */
export function epocaDe(categoria: string) {
  const enOrden = obrasDe(categoria)
    .filter((o) => o.anio)
    .sort((a, b) => a.anio! - b.anio!);
  const [primera, ultima] = [enOrden[0], enOrden.at(-1)!];
  const [de, a] = [sigloDe(primera)!, sigloDe(ultima)!];
  const seguidos = NUMERO[a] - NUMERO[de] === 1;
  return { siglos: de === a ? `Siglo ${de}` : `Siglos ${de} ${seguidos ? 'y' : 'a'} ${a}`, anios: `De ${primera.anio} a ${ultima.anio}` };
}

export const obrasDeArtista = (artista: string) => obras.filter((o) => o.artista.id === artista);

const PREVIAS: Record<string, string> = previasJson;

export const piezaDeObra = (o: ObraCompleta): Pieza => ({
  id: o.id,
  titulo: o.titulo,
  fuente: o.fuente,
  miniatura: MINIATURAS[o.derechos.id],
  previa: PREVIAS[o.derechos.id],
  deSala: DE_SALA[o.derechos.id],
  mediana: MEDIANAS[o.derechos.id],
  proporcion: o.derechos.ancho / o.derechos.alto,
  marco: o.categoria === 'esculturas' ? 'moderno' : marcoDe(o.artista.id, fichaDe(o.id)?.movimiento, o.id),
  ovalo: o.ovalo,
  arco: o.arco,
});

/** Artistas con alguna obra en la app, por orden de nacimiento. */
const visibles = [...new Map(obras.map((o) => [o.artista.id, o.artista])).values()].sort((a, b) => a.nacimiento.anio - b.nacimiento.anio);
export const listaArtistas = () => visibles;
export const artistaPorId = (id: string) => visibles.find((a) => a.id === id);

const biografias = new Map((biografiasJson as Biografia[]).map((b) => [b.artista, b]));
export const biografiaDe = (id: string) => biografias.get(id);
export const relacionesDe = (id: string): Relacion[] => biografias.get(id)?.relaciones ?? [];
/** Otros artistas de la app relacionados con alguien que no tiene ficha, como Caravaggio. */
export const tambienDe = (nombre: string, salvo: string) =>
  visibles.filter((a) => a.id !== salvo && relacionesDe(a.id).some((r) => !r.artista && r.nombre === nombre));
export const fuentesDeArtista = (id: string) => (fuentesJson as Fuente[]).filter((f) => f.artista === id);

/** Retrato del artista con sus derechos, si hay uno con licencia libre. */
export function retratoDe(artista: Artista) {
  const { retrato } = artista;
  const derechos = retrato && imagenes.get(retrato.imagen);
  const fuente = retrato && IMAGENES[retrato.imagen];
  if (!retrato || !derechos || !fuente) return null;
  const pieza: Pieza = {
    id: retrato.imagen,
    titulo: retrato.titulo,
    fuente,
    miniatura: MINIATURAS[retrato.imagen],
    previa: PREVIAS[retrato.imagen],
    deSala: DE_SALA[retrato.imagen],
    mediana: MEDIANAS[retrato.imagen],
    proporcion: derechos.ancho / derechos.alto,
    marco: marcoDe(artista.id, fichaDe(obrasDeArtista(artista.id)[0]?.id)?.movimiento),
    ovalo: retrato.ovalo,
  };
  return { ...retrato, derechos, pieza };
}

const HECHO = { grabado: 'Retrato en grabado', fotografia: 'Fotografía', dibujo: 'Retrato', fresco: 'Retrato' };
/** Qué se ve en la imagen de un artista: su autorretrato, un retrato que le hizo otro o, si no hay, una de sus obras. */
export function queEs(a: Artista) {
  const r = a.retrato;
  if (!r) return { corto: `Obra: ${caraDe(a).titulo}`, largo: `${caraDe(a).titulo}, una de sus obras` };
  const fecha = r.fecha ? `, ${r.fecha}` : '';
  if (r.posible) return { corto: 'Posible autorretrato', largo: `Posible autorretrato${fecha}` };
  if (r.autor === a.nombre) return { corto: 'Autorretrato', largo: `Autorretrato${fecha}` };
  const que = r.clase ? HECHO[r.clase] : 'Retrato';
  const autor = r.autor.startsWith('Copia') || r.autor.startsWith('Autor') ? '' : ` ${r.clase === 'fotografia' ? 'de' : 'por'} ${r.autor}`;
  return { corto: r.clase === 'fotografia' ? 'Su fotografía' : 'Su retrato', largo: `${que}${autor}${fecha}` };
}

/** Años de vida. Si el nacimiento es aproximado, se dice. */
export const aniosDe = ({ nacimiento: n, fallecimiento: m }: Artista) =>
  `${n.fecha?.startsWith('hacia') ? 'Hacia ' : ''}${n.anio}-${m.fecha?.startsWith('después') ? 'después de ' : ''}${m.anio}`;

/** Lo que representa a un artista: su retrato o, si no hay, la primera de sus obras. */
export const caraDe = (artista: Artista) =>
  retratoDe(artista)?.pieza ?? piezaDeObra(porId.get(artista.portada ?? '') ?? obrasDeArtista(artista.id)[0]);

/** Datos que enseña el visor, tanto de una obra como del retrato de un artista. */
export function paraVisor(id: string) {
  const obra = porId.get(id);
  if (obra)
    return {
      pieza: piezaDeObra(obra),
      autor: `${obra.artista.nombre}${obra.fecha ? `, ${obra.fecha}` : ''}`,
      lineas: [obra.tecnica ?? '', obra.museo],
      derechos: obra.derechos,
      fichaMuseo: obra.ficha_museo,
      ficha: { pathname: '/obra/[id]', params: { id } } as const,
    };
  const artista = visibles.find((a) => a.retrato?.imagen === id && !a.retrato.obra);
  const retrato = artista && retratoDe(artista);
  if (!retrato) return null;
  return {
    pieza: retrato.pieza,
    autor: [retrato.autor, retrato.fecha].filter(Boolean).join(', '),
    lineas: [retrato.museo ?? '', retrato.nota ?? ''],
    derechos: retrato.derechos,
    fichaMuseo: retrato.ficha_museo ?? null,
    ficha: { pathname: '/artista/[id]', params: { id: artista.id } } as const,
  };
}

/** Selección de la portada: alterna salas para que ningún paso se repita. */
const SELECCION = ['obra-005', 'obra-032', 'obra-020', 'obra-054', 'obra-044', 'obra-015', 'obra-019', 'obra-041', 'obra-057', 'obra-011'];
export const obrasSeleccionadas = () => SELECCION.flatMap((id) => porId.get(id) ?? []);

/** Toda la colección, empezando por la selección de la portada. */
export const recorridoCompleto = () => {
  const primero = obrasSeleccionadas();
  return [...primero, ...obras.filter((o) => !primero.includes(o))];
};

// ---------------------------------------------------------------- Filtros y buscador

export type Campo = 'sala' | 'siglo' | 'museo' | 'movimiento';
export type Filtros = Partial<Record<Campo, string>>;

interface Opcion {
  id: string;
  nombre: string;
  detalle?: string;
}
interface DatosCampo {
  nombre: string;
  /** Cómo se dice que no se filtra por este campo. */
  todos: string;
  de: (obra: ObraCompleta) => string | null | undefined;
  /** Si una obra puede cumplir más de uno. */
  cumple?: (obra: ObraCompleta, valor: string) => boolean;
  opciones: Opcion[];
}

const NUMERO: Record<string, number> = { XV: 15, XVI: 16, XVII: 17, XVIII: 18, XIX: 19, XX: 20 };
export const CAMPOS: Record<Campo, DatosCampo> = {
  museo: {
    nombre: 'Museo',
    todos: 'Todos los museos',
    de: (o) => museoDe(o)?.id,
    opciones: MUSEOS.map((m) => ({ id: m.id, nombre: m.nombre, detalle: `${m.ciudad}, ${m.pais}` })),
  },
  siglo: {
    nombre: 'Época',
    todos: 'Todas las épocas',
    de: sigloDe,
    opciones: ROMANOS.map((s) => ({ id: s, nombre: `Siglo ${s}`, detalle: `Del año ${(NUMERO[s] - 1) * 100 + 1} al ${NUMERO[s] * 100}` })),
  },
  movimiento: {
    nombre: 'Movimiento',
    todos: 'Todos los movimientos',
    de: (o) => movimientoDe(o)?.id,
    opciones: MOVIMIENTOS.map((m) => ({ id: m.id, nombre: m.nombre })),
  },
  sala: {
    nombre: 'Sala',
    todos: 'Todas las salas',
    de: (o) => o.categoria,
    cumple: estaEn,
    opciones: SALAS.map((c) => ({ id: c.id, nombre: c.nombre })),
  },
};
export const ORDEN_CAMPOS = Object.keys(CAMPOS) as Campo[];

const cumple = (o: ObraCompleta, c: Campo, valor: string) => CAMPOS[c].cumple?.(o, valor) ?? CAMPOS[c].de(o) === valor;
const pasa = (o: ObraCompleta, f: Filtros) => ORDEN_CAMPOS.every((c) => !f[c] || cumple(o, c, f[c]));

/** Opciones de un campo que darían alguna obra con los demás filtros puestos, y cuántas. */
export function opcionesDe(campo: Campo, f: Filtros) {
  const quedan = obras.filter((o) => pasa(o, { ...f, [campo]: undefined }));
  return CAMPOS[campo].opciones
    .map((op) => ({ ...op, cuantas: quedan.filter((o) => cumple(o, campo, op.id)).length }))
    .filter((op) => op.cuantas || op.id === f[campo]);
}

const porFecha = [...obras].sort((a, b) => (a.anio ?? 0) - (b.anio ?? 0));
/** Palabras con las que también se busca cada sala. */
const SINONIMOS: Record<Categoria, string> = {
  retratos: 'retrato pintura cuadro',
  paisajismo: 'paisaje pintura cuadro',
  esculturas: 'escultura estatua talla',
  'pintura-clasica': 'pintura cuadro',
  'primitivos-flamencos': 'pintura cuadro tabla óleo flamenco',
  'renacimiento-manierismo': 'pintura cuadro renacentista manierista',
  'siglo-de-oro': 'pintura cuadro barroco bodegón España',
  'barroco-europeo': 'pintura cuadro barroco Italia Flandes Holanda Francia',
  'rococo-neoclasicismo': 'pintura cuadro rococó neoclásico galante',
  'goya-romanticismo': 'pintura cuadro romántico romántica prerrafaelita',
  'realismo-historia': 'pintura cuadro realista histórica historia social',
  'impresionismo-luz': 'pintura cuadro impresionista luminismo aire libre',
  'postimpresionismo-simbolismo': 'pintura cuadro postimpresionista simbolista puntillismo expresionismo modernismo sueño',
};
const nombresDeMuseo = (m?: Museo) => (m ? [m.nombre, m.ciudad, m.pais, ...m.otros_nombres].join(' ') : '');

/** «Mujeres pintoras» también es una manera de buscar. */
const oficio = (a: Artista) => `${a.profesion ?? ''}${/pintora/i.test(a.profesion ?? '') ? ' mujer mujeres' : ''}`;
/** Otros títulos y otras maneras de escribir un nombre, para encontrarlos aunque se escriban en inglés o como suenan. */
const OTROS = nombres as { obras: Record<string, string | undefined>; artistas: Record<string, string | undefined> };

const indiceObras = preparar(
  porFecha.map((o): Entrada => {
    const f = fichaDe(o.id);
    return {
      id: o.id,
      campos: [
        `${o.titulo} ${o.titulo_corto ?? ''}`,
        `${o.artista.nombre} ${o.artista.nombre_completo ?? ''} ${o.atribucion ?? ''}`,
        OTROS.obras[o.id] ?? '',
        OTROS.artistas[o.artista.id] ?? '',
        `${o.museo} ${nombresDeMuseo(museoDe(o))}`,
        `${f?.movimiento ?? ''} ${movimientoDe(o)?.nombre ?? ''}`,
        `siglo ${sigloDe(o) ?? ''} ${o.fecha ?? ''}`,
        `${SALAS.find((c) => c.id === o.categoria)?.nombre} ${SINONIMOS[o.categoria]} ${o.tecnica ?? ''} ${o.artista.nacionalidad ?? ''} ${oficio(o.artista)}`,
      ],
      texto: f && `${f.descripcion} ${f.destacable ?? ''} ${f.contexto} ${f.curiosidad} ${f.interpretacion}`,
    };
  }),
);

export interface Resultado extends Omit<Hallazgo, 'ids' | 'mencionan'> {
  obras: ObraCompleta[];
  mencionan: ObraCompleta[];
}
/** Obras que cumplen los filtros y el texto. Sin texto van por fecha; con texto, primero las que mejor coinciden. */
export function encontrarObras(texto: string, filtros: Filtros): Resultado {
  const h = buscar(indiceObras, texto);
  const listar = (ids: string[]) => ids.flatMap((id) => porId.get(id) ?? []).filter((o) => pasa(o, filtros));
  return { obras: listar(h.ids), mencionan: listar(h.mencionan), parecidos: h.parecidos };
}

/** Lo que no es una obra pero también se busca. Los museos, movimientos y siglos llevan a sus obras. */
export interface Sugerencia {
  clase: 'artista' | Campo;
  id: string;
  nombre: string;
  detalle: string;
}
const SUGERENCIAS: Sugerencia[] = [
  ...visibles.map((a): Sugerencia => ({ clase: 'artista', id: a.id, nombre: a.nombre, detalle: aniosDe(a) })),
  ...(['museo', 'movimiento', 'siglo', 'sala'] as const).flatMap((clase) =>
    opcionesDe(clase, {}).map((op) => ({
      clase,
      id: op.id,
      nombre: op.nombre,
      detalle: op.cuantas === 1 ? '1 obra' : `${op.cuantas} obras`,
    })),
  ),
];
const indiceSugerencias = preparar(
  SUGERENCIAS.map((s, i): Entrada => {
    const museo = s.clase === 'museo' ? MUSEOS.find((m) => m.id === s.id) : undefined;
    const movimiento = s.clase === 'movimiento' ? MOVIMIENTOS.find((m) => m.id === s.id) : undefined;
    const artista = s.clase === 'artista' ? artistas.get(s.id) : undefined;
    return {
      id: String(i),
      campos: [s.nombre, nombresDeMuseo(museo), movimiento?.en_catalogo.join(' ') ?? '', `${artista?.nombre_completo ?? ''} ${OTROS.artistas[artista?.id ?? ''] ?? ''}`],
    };
  }),
);
/** Artistas, museos, movimientos, épocas y salas cuyo nombre coincide con lo escrito. Las erratas solo se perdonan si se pide. */
export function sugerir(texto: string, conErratas: boolean): Sugerencia[] {
  if (!texto.trim()) return [];
  // «Cuadros de Velázquez» también debe ofrecer a Velázquez.
  const nombre = texto.replace(/(^|\s)(cuadros?|pinturas?|pintor(a|as|es)?)(?=\s)/gi, ' ');
  const { ids, parecidos } = buscar(indiceSugerencias, nombre);
  return parecidos && !conErratas ? [] : ids.map((i) => SUGERENCIAS[Number(i)]);
}

/** Los artistas reunidos por movimiento, cada uno en el de su primera obra de la app y por orden de nacimiento. */
export const ARTISTAS_POR_MOVIMIENTO = MOVIMIENTOS.map((m) => ({
  ...m,
  artistas: visibles.filter((a) => movimientoDe(obrasDeArtista(a.id)[0])?.id === m.id),
})).filter((m) => m.artistas.length > 0);

const indiceArtistas = preparar(
  ARTISTAS_POR_MOVIMIENTO.flatMap((m) =>
    m.artistas.map((a): Entrada => ({ id: a.id, campos: [a.nombre, `${a.nombre_completo ?? ''} ${OTROS.artistas[a.id] ?? ''}`, m.nombre, a.nacionalidad ?? '', oficio(a)] })),
  ),
);
/** Cada artista con lo que sirve para filtrarlo. Los siglos son los de sus obras en la app. */
export const ARTISTAS_PARA_FILTRAR = visibles.map((artista) => ({
  artista,
  letra: iniciales(artista.nombre),
  siglo: [...new Set(obrasDeArtista(artista.id).map(sigloDe))].filter((s) => s !== null),
  movimiento: ARTISTAS_POR_MOVIMIENTO.filter((m) => m.artistas.includes(artista)).map((m) => m.id),
}));
export type FiltrosArtista = Partial<Record<'letra' | 'siglo' | 'movimiento', string>>;
/** Artistas que cumplen todos los filtros. `salvo` deja uno sin mirar, para saber qué opciones suyas dan resultado. */
export const filtrarArtistas = (f: FiltrosArtista, salvo?: keyof FiltrosArtista) =>
  ARTISTAS_PARA_FILTRAR.filter((a) => (['letra', 'siglo', 'movimiento'] as const).every((c) => c === salvo || !f[c] || (a[c] as string[]).includes(f[c]))).map(
    (a) => a.artista,
  );

/** Artistas por su nombre, su movimiento, su país o su oficio. */
export function buscarArtistas(texto: string) {
  const { ids, parecidos } = buscar(indiceArtistas, texto);
  return { artistas: ids.map((id) => artistas.get(id)!), parecidos };
}

// ---------------------------------------------------------------- Conexiones

const LAZO: Record<Relacion['tipo'], string> = {
  maestro: ', maestro de',
  influencia: ' influyó en',
  contemporaneo: ', contemporáneo de',
  discipulo: ', discípulo de',
  influyo: ' recibió la influencia de',
};

/** Obras de otros autores para seguir mirando, cada una con lo que la une a esta. */
export function relacionadasCon(obra: ObraCompleta) {
  const vistas = new Set<string>();
  const cercania = (o: ObraCompleta) => Math.abs((o.anio ?? 0) - (obra.anio ?? 0)) + (o.categoria === obra.categoria ? 0 : 60);
  const tomar = (lista: ObraCompleta[], n: number, motivo: string) =>
    lista
      .filter((o) => o.artista.id !== obra.artista.id && !vistas.has(o.id))
      .sort((a, b) => cercania(a) - cercania(b))
      .slice(0, n)
      .map((o) => {
        vistas.add(o.id);
        return { obra: o, motivo };
      });
  const deArtistas = relacionesDe(obra.artista.id).flatMap((r) =>
    r.artista ? tomar(obrasDeArtista(r.artista), 1, `${r.nombre}${LAZO[r.tipo]} ${obra.artista.nombre}`) : [],
  );
  const movimiento = movimientoDe(obra);
  const museo = museoDe(obra);
  return [
    ...deArtistas.slice(0, 5),
    ...(movimiento
      ? tomar(
          obras.filter((o) => movimientoDe(o) === movimiento),
          3,
          `Mismo movimiento: ${movimiento.nombre}`,
        )
      : []),
    ...(museo
      ? tomar(
          obras.filter((o) => museoDe(o) === museo),
          2,
          'En el mismo museo',
        )
      : []),
  ];
}

/** Artistas que coincidieron en vida con otro y no tienen con él una relación documentada, del más cercano en edad al más lejano. */
export function deSuTiempo(id: string) {
  const yo = artistas.get(id);
  if (!yo) return [];
  const conocidos = new Set(relacionesDe(id).map((r) => r.artista));
  const juntos = (a: Artista) => Math.min(a.fallecimiento.anio, yo.fallecimiento.anio) - Math.max(a.nacimiento.anio, yo.nacimiento.anio);
  return visibles
    .filter((a) => a.id !== id && !conocidos.has(a.id) && juntos(a) >= 15)
    .sort((a, b) => Math.abs(a.nacimiento.anio - yo.nacimiento.anio) - Math.abs(b.nacimiento.anio - yo.nacimiento.anio));
}
