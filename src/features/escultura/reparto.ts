import medidas from './peana.json';

/** Del pedestal: alto por cada punto de ancho. */
export const PROPORCION_PEANA = medidas.alto / medidas.ancho;

/** El lienzo es mayor que lo expuesto, para que quepan las sombras y lo que asoma al girar. */
export function lienzoDe(pedestal: { ancho: number; alto: number }, escultura: { alto: number }) {
  const pie = Math.round(pedestal.ancho * 0.07);
  const aire = 14;
  return { ancho: Math.round(pedestal.ancho * 1.44), alto: escultura.alto + pedestal.alto + pie + aire, pie, aire };
}
/** Alto de la imagen fija del pedestal, por cada punto de ancho. */
export const ALTO_FIJA = 0.86;
