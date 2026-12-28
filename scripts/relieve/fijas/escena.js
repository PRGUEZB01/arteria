// Dibuja el pedestal de una escultura de frente, sin ella, para guardarlo como imagen fija. Lo usa `hacer.sh`.
import { montarPeana } from '../../../src/features/escultura/peana';
import { fijaDe } from '../../../src/features/escultura/reparto';
import { BULTOS } from './bultos';

const obra = new URLSearchParams(location.search).get('obra');
const bulto = BULTOS[obra];
const medida = fijaDe(bulto);
document.body.style.cssText = 'margin:0;overflow:hidden;background:transparent';
const lienzo = document.querySelector('canvas');
lienzo.style.cssText = `position:absolute;left:0;top:0;width:${medida.ancho}px;height:${medida.alto}px`;
const { base, vista, corrida } = bulto;
const escena = await montarPeana(lienzo, { base, vista, corrida, figura: `${obra}.webp`, madera: 'peana.webp', piedra: 'peana-tapa.webp', sinFigura: true });
escena.medir({ ancho: medida.ancho, alto: medida.alto, pie: medida.pie, pedestal: medida.pedestal.ancho, escultura: medida.escultura.alto });
escena.pintar(0, 390);
window.listo = [medida.ancho, medida.alto];
