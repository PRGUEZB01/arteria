import { Asset } from 'expo-asset';
import { useEffect, useRef, useState } from 'react';

import type { LuzProps } from './luz';

/** Son manchas muy suaves: con un punto de cada cinco se ven igual. */
const DETALLE = 0.2;
const cargadas = new Map<number, Promise<HTMLImageElement>>();
export function cargar(dibujo: number) {
  let promesa = cargadas.get(dibujo);
  if (!promesa) {
    promesa = new Promise((bien) => {
      const imagen = new window.Image();
      imagen.onload = () => bien(imagen);
      imagen.src = Asset.fromModule(dibujo).uri;
    });
    cargadas.set(dibujo, promesa);
  }
  return promesa;
}

/**
 * Pinta algo en un lienzo y lo enseña como una imagen. Un lienzo a la vista es siempre una capa aparte, y partía en tres cada
 * pared: con una imagen, la pared, su luz y su cuadro son un solo dibujo, y al pasar de obra el móvil solo mueve ese.
 */
export function Pintura({ ancho, alto, clave, pinta }: { ancho: number; alto: number; clave: string; pinta: (c: CanvasRenderingContext2D) => Promise<unknown> }) {
  const [src, setSrc] = useState<string>();
  const ultima = useRef(pinta);
  useEffect(() => {
    ultima.current = pinta;
  });
  useEffect(() => {
    let vale = true;
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.ceil(ancho);
    lienzo.height = Math.ceil(alto);
    const c = lienzo.getContext('2d', { willReadFrequently: true });
    if (c) ultima.current(c).then(() => vale && setSrc(lienzo.toDataURL()));
    return () => {
      vale = false;
    };
  }, [clave, ancho, alto]);
  return src ? <img src={src} alt="" draggable={false} style={{ display: 'block', width: '100%', height: '100%', pointerEvents: 'none' }} /> : null;
}

/** Las luces de un foco fundidas en un solo dibujo pequeño que se estira. */
export function Luz({ ancho, alto, manchas }: LuzProps) {
  return (
    <Pintura
      ancho={ancho * DETALLE}
      alto={alto * DETALLE}
      clave={JSON.stringify(manchas)}
      pinta={(c) =>
        Promise.all(manchas.map((m) => cargar(m.dibujo))).then((imagenes) => {
          c.setTransform(DETALLE, 0, 0, DETALLE, 0, 0);
          manchas.forEach((m, i) => c.drawImage(imagenes[i], m.x, m.y, m.ancho, m.alto));
        })
      }
    />
  );
}
