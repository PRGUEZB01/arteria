import { Asset } from 'expo-asset';
import { type CSSProperties, useEffect, useRef } from 'react';

import { useMusica } from '@/features/musica/reproductor';
import { Vela } from '@/features/sala/vela';

import type { PropsMobiliario } from './mobiliario';
import type { EscenaSala } from './montaje';

/** Salas que se enseñan con columnas, focos, candelabros y altavoz en 3D. Es una prueba: de momento, solo una. */
export const EN_3D = ['paisajismo'];

const TODO: CSSProperties = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'hidden' };
const FUEGO: CSSProperties = { position: 'absolute', left: 0, top: 0, width: 0, height: 0, willChange: 'transform' };

/**
 * Muebles de la sala dibujados con three.js. Solo se dibuja cuando la sala se mueve: parada, no gasta. El fuego de las velas
 * es el de siempre, colocado encima de cada mecha.
 */
export function Mobiliario({ medidas, lista, velas, alEstar }: PropsMobiliario) {
  const capa = useRef<HTMLDivElement>(null);
  const fuegos = useRef<HTMLDivElement>(null);
  const escena = useRef<EscenaSala | null>(null);
  const ultimas = useRef({ medidas, alEstar });
  const repintar = useRef<() => void>(undefined);
  const suena = useMusica((m) => m.suena);
  const sonando = useRef(suena);
  useEffect(() => {
    sonando.current = suena;
    escena.current?.sonar(suena);
    repintar.current?.();
  }, [suena]);
  useEffect(() => {
    ultimas.current = { medidas, alEstar };
    if (escena.current?.medir(medidas)) repintar.current?.();
  });

  useEffect(() => {
    const zona = capa.current;
    const caja = (lista.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
    if (!zona || !caja) return;
    let vale = true;
    let pedido = 0;
    let antes = -1;
    let quieta = 0;
    // Un lienzo nuevo cada vez: el que ya se ha soltado no se puede volver a usar.
    const tela = document.createElement('canvas');
    Object.assign(tela.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%' });
    zona.prepend(tela);
    zona.style.opacity = '0';
    const pintar = (deprisa: boolean) => {
      const e = escena.current;
      if (!e) return;
      e.pintar(caja.scrollLeft, deprisa);
      e.llamas.forEach((l, i) => {
        const f = fuegos.current?.children[i] as HTMLElement | undefined;
        if (f) f.style.transform = `translate3d(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px,0) scale(${l.escala.toFixed(3)})`;
      });
    };
    const paso = () => {
      const x = caja.scrollLeft;
      if (x !== antes) {
        antes = x;
        quieta = 0;
        pintar(true);
      } else quieta++;
      // Unos fotogramas de margen antes de darla por parada, y un último dibujo con toda la nitidez.
      if (quieta < 6) pedido = requestAnimationFrame(paso);
      else {
        pedido = 0;
        pintar(false);
      }
    };
    const mover = () => {
      quieta = 0;
      pedido ||= requestAnimationFrame(paso);
    };
    repintar.current = () => pintar(false);
    const encender = async () => {
      try {
        const { montarSala } = await import('@/features/escultura/escena');
        const e = await montarSala(tela, Asset.fromModule(require('@/assets/ambiente/nogal.webp')).uri);
        if (!vale) return e.soltar();
        escena.current = e;
        e.sonar(sonando.current);
        e.medir(ultimas.current.medidas);
        await e.preparar();
        if (!vale) return;
        pintar(false);
        zona.style.opacity = '1';
        // Los dibujos planos se quitan cuando ya no se ven debajo.
        setTimeout(() => vale && ultimas.current.alEstar(true), 360);
      } catch {
        // Sin gráfica 3D o sin conexión se quedan los dibujos.
      }
    };
    encender();
    const volver = () => !document.hidden && pintar(false);
    caja.addEventListener('scroll', mover, { passive: true });
    document.addEventListener('visibilitychange', volver);
    return () => {
      vale = false;
      cancelAnimationFrame(pedido);
      caja.removeEventListener('scroll', mover);
      document.removeEventListener('visibilitychange', volver);
      repintar.current = undefined;
      escena.current?.soltar();
      escena.current = null;
      tela.remove();
      ultimas.current.alEstar(false);
    };
  }, [lista]);

  return (
    <div ref={capa} aria-hidden style={{ ...TODO, opacity: 0, transition: 'opacity .35s' }}>
      <div ref={fuegos} style={{ ...TODO, opacity: velas ? 1 : 0, transition: 'opacity .7s' }}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} style={FUEGO}>
            <Vela n={i} />
          </div>
        ))}
      </div>
    </div>
  );
}
