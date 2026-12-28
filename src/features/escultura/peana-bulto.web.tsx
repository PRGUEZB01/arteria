import { Asset } from 'expo-asset';
import { type CSSProperties, useEffect, useRef } from 'react';

import type { EscenaPeana } from './escena';
import { useDesvio, useLienzo } from './lienzo';
import type { PeanaProps } from './peana-bulto';
import { ALTO_FIJA, lienzoDe } from './reparto';

const uri = (m: number) => Asset.fromModule(m).uri;

/**
 * Escultura sin marco sobre un pedestal con volumen. Se coloca detrás de los botones y de la cartela, que siguen siendo
 * los de siempre: el frente del pedestal queda justo en el plano de la obra, y todo lo demás se hunde hacia la pared.
 */
export function PeanaBulto({ bulto, escultura, pedestal }: PeanaProps) {
  const caja = useRef<HTMLDivElement>(null);
  const giro = useRef({ d: 0, vista: 1 });
  const { ancho, alto, pie, aire } = lienzoDe(pedestal, escultura);
  const { escena, lista } = useLienzo<EscenaPeana>(caja, {
    encender: async (tela) =>
      (await import('./escena')).montarPeana(tela, {
        figura: uri(bulto.recorte),
        madera: uri(require('@/assets/modelos/peana.webp')),
        piedra: uri(require('@/assets/modelos/peana-tapa.webp')),
        base: bulto.base,
        vista: bulto.vista,
      }),
    repintar: (e) => {
      e.medir({ ancho, alto, pie, pedestal: pedestal.ancho, escultura: escultura.alto });
      e.pintar(giro.current.d, giro.current.vista);
    },
    sinPrisa: true,
  });

  useEffect(() => {
    const e = escena.current;
    if (!e) return;
    e.medir({ ancho, alto, pie, pedestal: pedestal.ancho, escultura: escultura.alto });
    e.pintar(giro.current.d, giro.current.vista);
  }, [escena, ancho, alto, pie, pedestal.ancho, escultura.alto]);

  useDesvio(caja, lista, (d, vista, alPasar) => {
    giro.current = { d, vista };
    escena.current?.pintar(d, vista, alPasar);
  });

  const fija: CSSProperties = { position: 'absolute', opacity: lista ? 0 : 1, transition: 'opacity .2s .15s', userSelect: 'none' };
  return (
    <div
      ref={caja}
      aria-hidden
      style={{ position: 'absolute', left: '50%', top: -aire, width: ancho, height: alto, marginLeft: -ancho / 2, pointerEvents: 'none' }}
    >
      <img src={uri(bulto.peana)} alt="" draggable={false} style={{ ...fija, left: 0, bottom: 0, width: ancho, height: pedestal.ancho * ALTO_FIJA }} />
      <img
        src={uri(bulto.recorte)}
        alt=""
        draggable={false}
        style={{ ...fija, left: (ancho - escultura.ancho) / 2, top: aire, width: escultura.ancho, height: escultura.alto }}
      />
    </div>
  );
}
