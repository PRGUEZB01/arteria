import type { ModeloMarco } from './tipos';

/**
 * Qué marco lleva cada obra. Se elige por el gusto de su época, no porque sea el que tiene en el museo:
 * es un adorno de la sala, y la app no dice en ningún sitio que sea el original.
 */
/**
 * Las salas con más marcos entre los que elegir se cuelgan cuadro a cuadro, para que nunca haya dos iguales seguidos (decisión
 * de Pablo, 30-12-2026). El número es el de la obra.
 */
const POR_OBRA: Record<string, ModeloMarco> = Object.fromEntries(
  (
    [
      // Siglo de Oro
      ['retablo', '155 162 048 206 047 016'],
      ['estofado', '084 160 049'],
      ['nogal', '156 087 089 091 046'],
      ['negro', '083 158 088 090 092 051 017'],
      ['filetes', '085 159 161 057 053'],
      ['recortes', '157 058 164'],
      // Primitivos flamencos
      ['traceria', '165 063 166 068'],
      ['marmol', '061 064 069'],
      ['negro', '067'],
      ['filetes', '070'],
      ['flamenco', '168'],
      // Renacimiento y Manierismo
      ['arabesco', '071 073 171 173 175 060 203'],
      ['grutesco', '072 074 172 078 059'],
      ['filetes', '075'],
      ['estofado', '080'],
      ['recortes', '081 025'],
      // Barroco europeo
      ['retablo', '093 097'],
      ['filetes', '177 098 179 028'],
      ['negro', '101 030 205'],
      ['recortes', '055'],
    ] as [ModeloMarco, string][]
  ).flatMap(([modelo, obras]) => obras.split(' ').map((n) => [`obra-${n}`, modelo])),
);
const POR_ARTISTA: Record<string, ModeloMarco> = {
  // Flandes, Holanda y el Siglo de Oro más sobrio: madera oscura con filo dorado.
  rembrandt: 'flamenco',
  rubens: 'flamenco',
  'van-dyck': 'flamenco',
  zurbaran: 'flamenco',
  'sanchez-cotan': 'flamenco',
  'van-der-hamen': 'flamenco',
  'clara-peeters': 'flamenco',
  'jan-brueghel': 'flamenco',
  'frans-hals': 'flamenco',
  'carel-fabritius': 'flamenco',
  'johannes-vermeer': 'flamenco',
  // Siglo de Oro: calle negra con cantoneras y placas doradas.
  velazquez: 'placas',
  murillo: 'placas',
  ribera: 'placas',
  maino: 'placas',
  'valdes-leal': 'placas',
  'francisco-ribalta': 'placas',
  'alonso-cano': 'placas',
  'antonio-de-pereda': 'placas',
  'juan-de-pareja': 'placas',
  // Follaje dorado de las casas inglesas.
  constable: 'acanto',
  turner: 'acanto',
  goya: 'laurel',
  // Los del bosque de Barbizon preferían marcos de follaje muy tallado.
  courbet: 'acanto',
  millet: 'acanto',
  corot: 'acanto',
  'honore-daumier': 'acanto',
  // Los impresionistas discutieron mucho sus marcos. Unos los querían blancos y lisos; otros vendían con los dorados de siempre.
  morisot: 'canas',
  degas: 'canas',
  pissarro: 'canas',
  cassatt: 'canas',
  'gustave-caillebotte': 'canas',
  // Seurat enseñó La Grande Jatte con un marco blanco.
  seurat: 'canas',
  // A Moreau lo premiaron en el Salón, y a Cézanne lo vendían con marcos franceses antiguos.
  'gustave-moreau': 'laurel',
  cezanne: 'rocalla',
};
const POR_EPOCA: [RegExp, ModeloMarco][] = [
  [/primitivos|hispanoflamenca/i, 'gotico'],
  // Hacia 1900: tabla dorada y lisa, sin tallas que compitan con el cuadro.
  [/postimpresionismo|simbolismo|modernismo/i, 'liso'],
  [/manierismo|veneciano/i, 'cueros'],
  [/renacimiento/i, 'rosetas'],
  [/barroco/i, 'acanto'],
  [/rococó|siglo XVIII|vedutismo/i, 'rocalla'],
  // Los grandes cuadros de historia de las exposiciones: laurel, como en los premios.
  [/neoclasicismo|pintura de historia/i, 'laurel'],
  [/romanticismo/i, 'palmetas'],
  [/impresionismo/i, 'rocalla'],
  [/realismo|luminismo|siglo XIX|aire libre|prerrafael/i, 'estrias'],
];

export const marcoDe = (artista: string, movimiento = '', obra = ''): ModeloMarco =>
  POR_OBRA[obra] ?? POR_ARTISTA[artista] ?? POR_EPOCA.find(([epoca]) => epoca.test(movimiento))?.[1] ?? 'gallones';
