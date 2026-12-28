import { Asset } from 'expo-asset';
import { type CSSProperties, useEffect, useImperativeHandle, useRef } from 'react';

import type { EscenaPeana } from './escena';
import { useLienzo } from './lienzo';
import type { Bulto } from './modelos';
import type { PeanaProps } from './peana-bulto';
import { encajeDe, fijaDe, lienzoDe, subidaDe } from './reparto';

const uri = (m: number) => Asset.fromModule(m).uri;
const dibujosDe = (bulto: Bulto) => ({
  figura: uri(bulto.recorte),
  madera: uri(require('@/assets/modelos/peana.webp')),
  piedra: uri(require('@/assets/modelos/peana-tapa.webp')),
  base: bulto.base,
  vista: bulto.vista,
  corrida: bulto.corrida,
});

/**
 * Escultura sin marco sobre un pedestal con volumen. Se coloca detrás de los botones y de la cartela, que siguen siendo
 * los de siempre: el frente del pedestal queda justo en el plano de la obra, y todo lo demás se hunde hacia la pared.
 *
 * Mientras llega el 3D se ven dos imágenes, el pedestal con sus sombras y la escultura, colocadas exactamente igual: el cambio
 * no se nota. Si se mueve algo en `peana.ts`, hay que comprobar que siguen coincidiendo.
 */
export function PeanaBulto({ bulto, escultura, pedestal, mando }: PeanaProps) {
  const caja = useRef<HTMLDivElement>(null);
  const fijas = useRef<HTMLDivElement>(null);
  const angulo = useRef(0);
  const { ancho, alto, pie, aire } = lienzoDe(pedestal, escultura);
  // Al girar, las esquinas del pedestal asoman por abajo y por los lados: el lienzo es mayor que la imagen fija.
  const margen = Math.round(pedestal.ancho * 0.22);
  const base = encajeDe(pedestal, escultura);
  const encaje = { ...base, ancho: base.ancho + margen * 2, alto: base.alto + margen, pie: base.pie + margen };
  const medidas = Object.values(encaje).join();
  /** Medidas a las que está hecho el dibujo. */
  const dibujado = useRef('');
  const repintar = (e: EscenaPeana) => {
    dibujado.current = medidas;
    e.medir(encaje);
    e.rodear(angulo.current);
  };
  const { escena } = useLienzo<EscenaPeana>(caja, {
    encender: async (tela) => (await import('./escena')).montarPeana(tela, dibujosDe(bulto)),
    repintar,
    alCambiar: (en3D) => fijas.current?.querySelectorAll('img').forEach((i) => (i.style.visibility = en3D ? 'hidden' : 'visible')),
  });

  const alMedir = useRef(repintar);
  useEffect(() => {
    alMedir.current = repintar;
  });
  useEffect(() => {
    if (escena.current && dibujado.current !== medidas) alMedir.current(escena.current);
  }, [escena, medidas]);

  useImperativeHandle(
    mando,
    () => ({
      rodear(a, alPasar) {
        if (!escena.current) return false;
        angulo.current = a;
        escena.current.rodear(a, alPasar);
        return true;
      },
    }),
    [escena],
  );

  const imagen: CSSProperties = { position: 'absolute', userSelect: 'none', maxWidth: 'none' };
  const fija = fijaDe(bulto);
  const sube = subidaDe(bulto.vista) * pedestal.ancho;
  const altoFigura = escultura.alto - sube;
  const anchoFigura = altoFigura * bulto.proporcion;
  return (
    <div
      ref={fijas}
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
      <div ref={caja} style={{ position: 'absolute', left: -margen, right: -margen, top: 0, bottom: -margen }} />
    </div>
  );
}
