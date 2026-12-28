import { Asset } from 'expo-asset';
import type { CSSProperties } from 'react';

import FUEGO from './fuego.json';

/**
 * Fuego de una vela; la cera va en el dibujo del aplique. La llama son 96 fotogramas calculados por `scripts/fuego.py`, que pasan por una ventanita: el navegador
 * solo mueve un dibujo ya hecho, así que no gasta más que antes. El resplandor sube y baja con el brillo de cada fotograma.
 */
const { ancho, alto, cuadros, columnas, segundos, luz } = FUEGO;
/** Alto de la vela, y lo que baja la llama desde su borde hasta el pie de la mecha. */
const CERA = { alto: 47, mecha: 5.2 };
const HALO = 196;

if (typeof document !== 'undefined') {
  const pasos = Array.from({ length: cuadros }, (_, i) => {
    const [x, y] = [(i % columnas) * -ancho, Math.floor(i / columnas) * -alto];
    return `${+((i / cuadros) * 100).toFixed(3)}%{transform:translate(${x}px,${y}px)}`;
  });
  const resplandor = [...luz, luz[0]].map(
    ([brillo, lado], i) => `${+((i / luz.length) * 100).toFixed(2)}%{opacity:${brillo};transform:translateX(${lado * 2}px)}`,
  );
  const hoja = document.createElement('style');
  hoja.textContent =
    `@keyframes arteria-llama{${pasos.join('')}100%{transform:translate(0,0)}}@keyframes arteria-resplandor{${resplandor.join('')}}` +
    '@media (prefers-reduced-motion:no-preference){.arteria-llama{animation:arteria-llama var(--vuelta) step-end var(--desde) infinite}' +
    '.arteria-resplandor{animation:arteria-resplandor var(--vuelta) linear var(--desde) infinite}}';
  document.head.appendChild(hoja);
}

const imagen = (fuente: number) => Asset.fromModule(fuente).uri;
const FIJO: CSSProperties = { position: 'absolute', display: 'block', maxWidth: 'none', pointerEvents: 'none', userSelect: 'none' };
const ESTILOS: Record<'halo' | 'hueco' | 'llama', CSSProperties> = {
  halo: { ...FIJO, left: -HALO / 2, top: -CERA.alto - 22 - HALO / 2, width: HALO, height: HALO },
  hueco: { position: 'absolute', overflow: 'hidden', left: -ancho / 2, top: -CERA.alto + CERA.mecha + 4 - alto, width: ancho, height: alto },
  llama: { ...FIJO, left: 0, top: 0, width: ancho * columnas, height: (alto * cuadros) / columnas },
};

export function Vela({ n }: { n: number }) {
  // Cada una va a su ritmo y empieza en otro momento: así nunca bailan a la vez.
  const ritmo = { '--vuelta': `${(segundos * (0.9 + ((n * 0.37) % 1) * 0.24)).toFixed(2)}s`, '--desde': `-${(n * 1.73).toFixed(2)}s` } as CSSProperties;
  return (
    <div style={{ ...FIJO, left: 0, top: 0, ...ritmo }}>
      <img className="arteria-resplandor" src={imagen(require('@/assets/ambiente/luz-vela.png'))} alt="" draggable={false} style={ESTILOS.halo} />
      <div style={ESTILOS.hueco}>
        <img className="arteria-llama" src={imagen(require('@/assets/ambiente/llama.webp'))} alt="" draggable={false} style={ESTILOS.llama} />
      </div>
    </div>
  );
}
