/** Salas que reúnen a varios artistas de un mismo movimiento. */
export type SalaMovimiento =
  | 'primitivos-flamencos'
  | 'renacimiento-manierismo'
  | 'siglo-de-oro'
  | 'barroco-europeo'
  | 'rococo-neoclasicismo'
  | 'goya-romanticismo'
  | 'realismo-historia'
  | 'impresionismo-luz'
  | 'postimpresionismo-simbolismo';
export type Categoria = 'retratos' | 'paisajismo' | 'esculturas' | 'pintura-clasica' | SalaMovimiento;

/** Pintura ovalada: `true` si llena la foto o [centro x, centro y, radio x, radio y] en tanto por uno. */
export type Ovalo = true | number[];

interface Momento {
  anio: number;
  lugar: string;
  /** Fecha completa, solo cuando la da un museo. */
  fecha?: string;
}

export interface Artista {
  id: string;
  nombre: string;
  nacimiento: Momento;
  fallecimiento: Momento;
  wikidata?: string;
  estado: string;
  // Lectura rápida. La tienen todos los artistas con alguna obra en la app.
  nombre_completo?: string;
  nacionalidad?: string;
  profesion?: string;
  movimiento?: string;
  periodo?: string;
  resumen?: string;
  importancia?: string;
  /** Aviso cuando las fuentes no coinciden o falta comprobar algo. */
  nota?: string;
  retrato?: Retrato;
  /** Obra que lo representa si no hay retrato. */
  portada?: string;
}

export interface Retrato {
  imagen: string;
  titulo: string;
  autor: string;
  /** Falta si no se conoce. */
  fecha?: string;
  museo?: string;
  inventario?: string;
  ficha_museo?: string;
  nota?: string;
  /** No es seguro que sea él o ella. La nota dice por qué. */
  posible?: boolean;
  /** Si es una obra de la app, su ficha. */
  obra?: string;
  /** Cómo está hecho, si no es una pintura. */
  clase?: 'grabado' | 'fotografia' | 'dibujo' | 'fresco';
  /** La pintura es ovalada y la foto trae las esquinas en blanco. */
  ovalo?: Ovalo;
}

export interface Hito {
  anio: number;
  aprox?: boolean;
  texto: string;
  destacado?: boolean;
  obra?: string;
}

export type TipoRelacion = 'maestro' | 'influencia' | 'contemporaneo' | 'discipulo' | 'influyo';
export interface Relacion {
  tipo: TipoRelacion;
  nombre: string;
  texto: string;
  /** Solo si ese artista tiene ficha en la app. */
  artista?: string;
  /** Obra de la app en la que aparece retratado. */
  obra?: string;
}

/** Varios textos del catálogo reunidos bajo un mismo nombre, para filtrar y buscar. */
interface Grupo {
  id: string;
  nombre: string;
  en_catalogo: string[];
}
export type Movimiento = Grupo;
/** La explicación de un movimiento. Sale de `content/estilos.json`. */
export interface Estilo {
  id: string;
  nombre: string;
  /** Sala que explica. */
  sala: string;
  /** Si la sala reúne dos movimientos, cuáles de las etiquetas de sus fichas son de este. */
  en?: string[];
  cuando: string;
  donde: string;
  resumen: string;
  origen: string;
  mundo: string;
  claves: { titulo: string; texto: string }[];
  tecnica: string;
  temas: string;
  dentro: { nombre: string; texto: string }[];
  /** Obras de la app en las que se ve, con lo que hay que mirar. La primera es la que preside la página. */
  ver: { obra: string; mira: string }[];
  antes: { texto: string; estilo?: string };
  despues: { texto: string; estilo?: string };
  donde_ver: string;
  curiosidad: { texto: string; obra?: string };
  fuentes: { nombre: string; url: string }[];
}
/** Museo o iglesia donde está la obra, aunque sea propiedad de otro. */
export interface Museo extends Grupo {
  ciudad: string;
  pais: string;
  otros_nombres: string[];
}

export interface Biografia {
  artista: string;
  vida: string[];
  formacion: string;
  evolucion: string;
  epoca: string;
  creencias: { consta: string; evidencias: string[]; obra: string | null };
  legado: string;
  donde: string;
  /** Solo si las fuentes hablan de premios o cargos. */
  reconocimientos?: string;
  hitos: Hito[];
  relaciones: Relacion[];
}

/** Los que talla `scripts/marcos.py` y el `moderno` de las esculturas, que es `src/ui/marco-moderno.tsx`. */
export type ModeloMarco =
  | 'gotico'
  | 'rosetas'
  | 'cueros'
  | 'placas'
  | 'flamenco'
  | 'acanto'
  | 'rocalla'
  | 'laurel'
  | 'palmetas'
  | 'canas'
  | 'liso'
  | 'gallones'
  | 'estrias'
  | 'negro'
  | 'filetes'
  | 'nogal'
  | 'retablo'
  | 'estofado'
  | 'recortes'
  | 'traceria'
  | 'marmol'
  | 'arabesco'
  | 'grutesco'
  | 'moderno';

/** Lo mínimo para enseñar una imagen con su marco: sirve para obras y para retratos de artistas. */
export interface Pieza {
  id: string;
  titulo: string;
  fuente: number;
  /** La misma foto en pequeño, para listas y para mostrar algo mientras llega la grande. */
  miniatura: number;
  /** La misma foto en 24 puntos, dentro de la app: se ve al instante, borrosa, mientras llega la buena. */
  previa?: string;
  /** Tamaño de salas y fichas, para el móvil. */
  deSala: number;
  /** Para pantallas grandes. */
  mediana: number;
  proporcion: number;
  marco?: ModeloMarco;
  ovalo?: Ovalo;
  arco?: number[];
}

export interface Obra {
  id: string;
  titulo: string;
  /** Para la cartela estrecha del móvil, si el título entero no cabe. */
  titulo_corto?: string;
  artista: string;
  categoria: Categoria;
  /** Otras salas en las que también cuelga, sin salir de la suya: Las meninas está en Pintura clásica y en el Siglo de Oro. */
  tambien_en?: Categoria[];
  /** Tal como la da el museo: «1876», «hacia 1823». */
  fecha: string | null;
  tecnica: string | null;
  dimensiones: string | null;
  alto_cm: number | null;
  museo: string;
  inventario: string | null;
  estado: string;
  ficha_museo: string | null;
  wikidata: string | null;
  imagen: string;
  /** Primer año documentado, para ordenar y filtrar. */
  anio: number | null;
  /** La pintura es ovalada y la foto trae las esquinas en blanco. */
  ovalo?: Ovalo;
  /** Tabla acabada en arco, con las esquinas en blanco en la foto: [izquierda, arranque, derecha, abajo, radio], en tanto por uno del ancho o del alto. */
  arco?: number[];
  /** Autoría tal como la da el museo cuando no es segura o es compartida. */
  atribucion?: string;
  /** Datos que aún no se han podido comprobar en el museo. */
  sin_contrastar?: ('fecha' | 'tecnica' | 'dimensiones' | 'inventario')[];
}

export interface Ficha {
  obra: string;
  movimiento: string;
  descripcion: string;
  /** Por qué es famosa o merece su lugar. La llevan todas las obras de las salas por movimiento. */
  destacable?: string;
  contexto: string;
  interpretacion: string;
  curiosidad: string;
}

export interface Fuente {
  id: string;
  nombre: string;
  url: string;
  /** Una fuente respalda una obra o a un artista. */
  obra?: string;
  artista?: string;
  respalda?: string[];
}

/** Registro independiente de derechos de cada fotografía. */
export interface RegistroImagen {
  id: string;
  origen: string;
  archivo: string;
  ancho: number;
  alto: number;
  titulo_original: string;
  web_origen: string;
  institucion_origen: string;
  licencia: string;
  url_licencia: string;
  autor_fotografia: string | null;
  modificaciones: string;
  fecha_verificacion: string;
}

/** Obra lista para mostrarse: con su artista, su imagen y sus derechos. */
export interface ObraCompleta extends Omit<Obra, 'artista' | 'imagen'> {
  artista: Artista;
  derechos: RegistroImagen;
  fuente: number;
}

/** Una de las historias que cuenta don Víctor en el bar. Están en `content/historias.json`. */
export interface Historia {
  id: string;
  arte: 'pintura' | 'escultura';
  tono: 'divertida' | 'sorprendente' | 'historica' | 'cultural';
  protagonistas: string[];
  introduccion: string;
  narracion: string[];
  contexto: string;
  conexion?: string;
  dato: string;
  cierre: string;
  /** La obra de la que trata, si no está en la app. */
  sobre?: string;
  /** Obras de la app de las que habla: sus fuentes ya están en `fuentes.json`. */
  obras?: string[];
  fuentes: { nombre: string; url: string }[];
}
