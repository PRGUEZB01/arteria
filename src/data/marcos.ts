import type { ModeloMarco } from './tipos';

/**
 * Qué marco lleva cada obra. Se elige por el gusto de su época, no porque sea el que tiene en el museo:
 * es un adorno de la sala, y la app no dice en ningún sitio que sea el original.
 */
const POR_ARTISTA: Record<string, ModeloMarco> = {
  // Flandes, Holanda y el Siglo de Oro más sobrio: madera oscura con filo dorado.
  rembrandt: 'flamenco',
  rubens: 'flamenco',
  'van-dyck': 'flamenco',
  zurbaran: 'flamenco',
  'sanchez-cotan': 'flamenco',
  'van-der-hamen': 'flamenco',
  'valdes-leal': 'flamenco',
  'clara-peeters': 'flamenco',
  'jan-brueghel': 'flamenco',
  'frans-hals': 'flamenco',
  'carel-fabritius': 'flamenco',
  'johannes-vermeer': 'flamenco',
  'luis-melendez': 'flamenco',
  // Follaje dorado de las casas inglesas.
  constable: 'acanto',
  turner: 'acanto',
  goya: 'laurel',
  friedrich: 'laurel',
};
const POR_EPOCA: [RegExp, ModeloMarco][] = [
  [/renacimiento|manierismo/i, 'rosetas'],
  [/barroco|rococó|siglo XVIII|vedutismo/i, 'acanto'],
  [/neoclasicismo/i, 'laurel'],
  [/realismo|siglo XIX|aire libre/i, 'estrias'],
];

export const marcoDe = (artista: string, movimiento = ''): ModeloMarco =>
  POR_ARTISTA[artista] ?? POR_EPOCA.find(([epoca]) => epoca.test(movimiento))?.[1] ?? 'gallones';
