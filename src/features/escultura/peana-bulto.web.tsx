import { Asset } from 'expo-asset';
import { type CSSProperties, useEffect, useRef } from 'react';

import type { EscenaPeana } from './escena';
import { useDesvio, useLienzo } from './lienzo';
import type { PeanaProps } from './peana-bulto';
import { dibujosDe, hayPreparada, tomarPreparada } from './preparar.web';
import { encajeDe, fijaDe, lienzoDe, subidaDe } from './reparto';

const uri = (m: number) => Asset.fromModule(m).uri;

/**
 * Escultura sin marco sobre un pedestal con volumen. Se coloca detrás de los botones y de la cartela, que siguen siendo
 * los de siempre: el frente del pedestal queda justo en el plano de la obra, y todo lo demás se hunde hacia la pared.
 *
 * Mientras llega el 3D se ven dos imágenes, el pedestal con sus sombras y la escultura, colocadas exactamente igual: el cambio
 * no se nota. Si se mueve algo en `peana.ts`, hay que comprobar que siguen coincidiendo.
 */
export function PeanaBulto({ bulto, escultura, pedestal }: PeanaProps) {
  const caja = useRef<HTMLDivElement>(null);
  const giro = useRef({ d: 0, vista: 1 });
  const { ancho, alto, pie, aire } = lienzoDe(pedestal, escultura);
  const encaje = encajeDe(pedestal, escultura);
  const medidas = Object.values(encaje).join();
  /** Medidas a las que está hecho el dibujo. */
  const dibujado = useRef('');
  const repintar = (e: EscenaPeana) => {
    dibujado.current = medidas;
    e.medir(encaje);
    e.pintar(giro.current.d, giro.current.vista);
  };
  const { escena, lista } = useLienzo<EscenaPeana>(caja, {
    encender: async (tela) => (await import('./escena')).montarPeana(tela, dibujosDe(bulto)),
    repintar,
    sinPrisa: true,
    hayPreparada: () => hayPreparada(bulto),
    tomarPreparada: () => {
      const preparada = tomarPreparada(bulto, encaje);
      if (preparada?.dibujada) dibujado.current = medidas;
      return preparada;
    },
    alCambiar: (en3D) => caja.current?.querySelectorAll('img').forEach((i) => (i.style.visibility = en3D ? 'hidden' : 'visible')),
  });

  const alMedir = useRef(repintar);
  useEffect(() => {
    alMedir.current = repintar;
  });
  useEffect(() => {
    if (escena.current && dibujado.current !== medidas) alMedir.current(escena.current);
  }, [escena, medidas]);

  useDesvio(caja, lista, (d, vista, alPasar) => {
    giro.current = { d, vista };
    escena.current?.pintar(d, vista, alPasar);
  });

  const imagen: CSSProperties = { position: 'absolute', userSelect: 'none', maxWidth: 'none' };
  const fija = fijaDe(bulto);
  const sube = subidaDe(bulto.vista) * pedestal.ancho;
  const altoFigura = escultura.alto - sube;
  const anchoFigura = altoFigura * bulto.proporcion;
  return (
    <div
      ref={caja}
      aria-hidden
      style={{ position: 'absolute', left: '50%', top: -aire, width: ancho, height: alto, marginLeft: -ancho / 2, pointerEvents: 'none' }}
    >
      <img src={uri(bulto.peana)} alt="" draggable={false} style={{ ...imagen, left: 0, bottom: 0, width: ancho, height: (ancho * fija.alto) / fija.ancho }} />
      <img
        src={uri(bulto.recorte)}
        alt=""
        draggable={false}
        style={{
          ...imagen,
          left: (ancho - anchoFigura) / 2 + anchoFigura * bulto.corrida,
          bottom: pie + pedestal.alto + sube,
          width: anchoFigura,
          height: altoFigura,
        }}
      />
    </div>
  );
}
