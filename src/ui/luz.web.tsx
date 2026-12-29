import { Asset } from 'expo-asset';
import { useEffect, useRef } from 'react';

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
 * Las luces de un foco fundidas en un solo dibujo pequeño que se estira. Cada una por su lado era una capa casi tan grande
 * como la pantalla, y al pasar de obra el móvil tenía que mezclar ocho a la vez: era lo que más frenaba las salas.
 */
export function Luz({ ancho, alto, manchas }: LuzProps) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const clave = JSON.stringify([ancho, alto, manchas]);
  useEffect(() => {
    const [w, h, lista] = JSON.parse(clave) as [number, number, LuzProps['manchas']];
    let vale = true;
    Promise.all(lista.map((m) => cargar(m.dibujo))).then((imagenes) => {
      const pincel = lienzo.current?.getContext('2d');
      if (!vale || !pincel) return;
      pincel.setTransform(DETALLE, 0, 0, DETALLE, 0, 0);
      pincel.clearRect(0, 0, w, h);
      lista.forEach((m, i) => pincel.drawImage(imagenes[i], m.x, m.y, m.ancho, m.alto));
    });
    return () => {
      vale = false;
    };
  }, [clave]);
  return (
    <canvas
      ref={lienzo}
      width={Math.ceil(ancho * DETALLE)}
      height={Math.ceil(alto * DETALLE)}
      style={{ display: 'block', width: '100%', height: '100%', pointerEvents: 'none' }}
    />
  );
}
