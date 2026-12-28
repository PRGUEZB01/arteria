import medidas from './peana.json';

/** Del pedestal: alto por cada punto de ancho. */
export const PROPORCION_PEANA = medidas.alto / medidas.ancho;

/**
 * Qué parte del ancho de la pantalla puede ocupar una escultura y cuánto más ancho que ella es su pedestal. Las anchas ocupan más
 * pared, y su pedestal sobresale menos: si no, en el móvil saldrían pequeñas. El de las muy estrechas tiene que dar para la cartela.
 */
export function holgura(proporcion: number) {
  if (proporcion > 1.6) return { cabe: 0.93, vuelo: 1.04, tope: 400 };
  if (proporcion > 0.75) return { cabe: 0.86, vuelo: 1.14, tope: 520 };
  return { cabe: 0.76, vuelo: Math.max(1.22, 0.6 / proporcion), tope: 520 };
}

/** El lienzo es mayor que lo expuesto, para que quepan las sombras y lo que asoma al girar. */
export function lienzoDe(pedestal: { ancho: number; alto: number }, escultura: { alto: number }) {
  const pie = Math.round(pedestal.ancho * 0.07);
  const aire = 14;
  return { ancho: Math.round(pedestal.ancho * 1.44), alto: Math.round(escultura.alto + pedestal.alto + pie + aire), pie, aire };
}

/** Lo que necesita saber la escena para dibujarse a este tamaño. */
export function encajeDe(pedestal: { ancho: number; alto: number }, escultura: { alto: number }) {
  const { ancho, alto, pie } = lienzoDe(pedestal, escultura);
  return { ancho, alto, pie, pedestal: pedestal.ancho, escultura: escultura.alto };
}
export type Encaje = ReturnType<typeof encajeDe>;
export const mismoEncaje = (a: Encaje, b: Encaje) => (Object.keys(a) as (keyof Encaje)[]).every((k) => a[k] === b[k]);

/** Lo que sube en la pantalla el punto donde apoya la escultura, respecto al borde de delante, por cada punto de ancho del pedestal. */
export const subidaDe = ({ altura, apoyo }: { altura: number; apoyo: number }) => (altura * apoyo) / (900 + apoyo) / medidas.ancho;

type Medida = { proporcion: number; vista: { altura: number; apoyo: number } };

/** Alto reservado a una escultura de este ancho. En las muy alargadas se cuenta lo que sube el apoyo: si no, perderían mucho. */
export const altoDe = ({ proporcion, vista }: Medida, ancho: number, pedestal: number) =>
  Math.round(ancho / proporcion + (proporcion > 1.6 ? subidaDe(vista) * pedestal : 0));

/** Medidas a las que se hace la imagen fija de cada pedestal, con sus sombras. En la sala se estira a lo que toque. */
export function fijaDe(bulto: Medida) {
  const pedestal = { ancho: 300, alto: 160 };
  const escultura = { alto: altoDe(bulto, 300 / holgura(bulto.proporcion).vuelo, 300) };
  return { pedestal, escultura, ...lienzoDe(pedestal, escultura) };
}
