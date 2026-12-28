import { Asset } from 'expo-asset';
import { type CSSProperties, useEffect, useRef } from 'react';

import type { EscenaBusto, Postura } from './escena';
import type { EsculturaProps } from './escultura';
import { useLienzo } from './lienzo';

/** El lienzo es algo más ancho que la escultura, para que al girarla no se corte. */
const VUELO = 0.09;
/** Aire sobre la cabeza, para que al ampliar no toque el borde. */
const TECHO = 0.1;
const FRENTE: Postura = { giro: 0, cabeceo: 0, zoom: 1, altura: 0.5 };
const entre = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const LLENO: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', userSelect: 'none' };

/**
 * Escultura en 3D con three.js. Primero se ve su recorte, y el 3D lo sustituye cuando está listo. La librería y la malla
 * solo se piden al abrirla.
 */
export function Escultura({ modelo, ancho, alto, descripcion }: EsculturaProps) {
  const caja = useRef<HTMLDivElement>(null);
  const postura = useRef<Postura>({ ...FRENTE });
  const w = Math.round(ancho * (1 + VUELO * 2));
  const h = Math.round(alto);
  // Lo mismo que hace `busto.ts` para que quepa a lo ancho. No se importa de allí porque arrastraría todo el 3D.
  const cabe = Math.max(1, (1.02 * h) / w / (1 + TECHO));
  const { escena, lista } = useLienzo<EscenaBusto>(caja, {
    encender: async (tela) => (await import('./escena')).montarBusto(tela, Asset.fromModule(modelo.malla).uri, TECHO),
    repintar: (e) => {
      e.medir(w, h);
      e.pintar(postura.current);
    },
  });

  useEffect(() => {
    escena.current?.medir(w, h);
    escena.current?.pintar(postura.current);
  }, [escena, w, h]);

  // Se gira arrastrando, se acerca con dos dedos o la rueda, y con doble toque vuelve al frente.
  useEffect(() => {
    const zona = caja.current;
    if (!lista || !zona) return;
    const p = postura.current;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dedos = new Map<number, { x: number; y: number }>();
    let [vg, vc, pedido, ultimoToque, meta] = [0, 0, 0, 0, null as Postura | null];
    const limpiar = () => {
      p.giro = entre(p.giro, -modelo.giro, modelo.giro);
      p.cabeceo = entre(p.cabeceo, -0.14, 0.3);
      p.zoom = entre(p.zoom, 1, 3.2);
      p.altura = entre(p.altura, 0, 1);
    };
    const paso = () => {
      pedido = 0;
      let sigue = false;
      if (meta) {
        for (const k of ['giro', 'cabeceo', 'zoom', 'altura'] as const) p[k] += (meta[k] - p[k]) * (quieto ? 1 : 0.12);
        sigue = Math.abs(meta.giro - p.giro) + Math.abs(meta.zoom - p.zoom) + Math.abs(meta.altura - p.altura) + Math.abs(meta.cabeceo - p.cabeceo) > 0.002;
        if (!sigue) meta = null;
      } else if (!dedos.size && Math.abs(vg) + Math.abs(vc) > 0.0004) {
        // Al soltar, sigue un poco por inercia.
        p.giro += vg;
        p.cabeceo += vc;
        vg *= 0.93;
        vc *= 0.93;
        sigue = !quieto;
      }
      limpiar();
      escena.current?.pintar(p);
      if (sigue) pedir();
    };
    const pedir = () => {
      pedido ||= requestAnimationFrame(paso);
    };
    const separacion = () => {
      const [a, b] = [...dedos.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const bajar = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button,a')) return;
      zona.setPointerCapture(e.pointerId);
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      vg = vc = 0;
      meta = null;
      const ahora = performance.now();
      if (dedos.size === 1 && ahora - ultimoToque < 300) meta = p.zoom > 1.05 ? { ...FRENTE } : { ...p, zoom: 2.1, altura: 0.95 };
      ultimoToque = ahora;
      pedir();
    };
    const mover = (e: PointerEvent) => {
      const antes = dedos.get(e.pointerId);
      if (!antes) return;
      const [dx, dy] = [e.clientX - antes.x, e.clientY - antes.y];
      if (Math.abs(dx) + Math.abs(dy) > 6) ultimoToque = 0;
      const juntos = dedos.size === 2 ? separacion() : 0;
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (juntos) p.zoom *= separacion() / juntos;
      else {
        vg = -dx * 0.0062;
        p.giro += vg;
        // Ampliada, el dedo la sube y la baja; entera, la inclina.
        if (p.zoom > 1.05) p.altura += dy / (zona.clientHeight * (p.zoom - 1));
        else {
          vc = dy * 0.003;
          p.cabeceo += vc;
        }
      }
      pedir();
    };
    const subir = (e: PointerEvent) => {
      dedos.delete(e.pointerId);
      pedir();
    };
    const rueda = (e: WheelEvent) => {
      e.preventDefault();
      p.zoom *= Math.exp(-e.deltaY * 0.0014);
      pedir();
    };
    const tecla = (e: KeyboardEvent) => {
      const giros: Record<string, () => void> = {
        ArrowLeft: () => (p.giro -= 0.09),
        ArrowRight: () => (p.giro += 0.09),
        ArrowUp: () => (p.zoom > 1.05 ? (p.altura += 0.08) : (p.cabeceo += 0.05)),
        ArrowDown: () => (p.zoom > 1.05 ? (p.altura -= 0.08) : (p.cabeceo -= 0.05)),
        '+': () => (p.zoom *= 1.25),
        '-': () => (p.zoom /= 1.25),
      };
      if (!giros[e.key]) return;
      e.preventDefault();
      giros[e.key]();
      pedir();
    };
    zona.addEventListener('pointerdown', bajar);
    zona.addEventListener('pointermove', mover);
    zona.addEventListener('pointerup', subir);
    zona.addEventListener('pointercancel', subir);
    zona.addEventListener('wheel', rueda, { passive: false });
    zona.addEventListener('keydown', tecla);
    return () => {
      cancelAnimationFrame(pedido);
      zona.removeEventListener('pointerdown', bajar);
      zona.removeEventListener('pointermove', mover);
      zona.removeEventListener('pointerup', subir);
      zona.removeEventListener('pointercancel', subir);
      zona.removeEventListener('wheel', rueda);
      zona.removeEventListener('keydown', tecla);
    };
  }, [escena, lista, modelo.giro]);

  return (
    <div
      ref={caja}
      role="group"
      aria-label={`${descripcion}. Escultura en 3D: arrastra o usa las flechas para girarla`}
      tabIndex={0}
      style={{
        position: 'relative',
        width: w,
        height: h,
        marginLeft: (ancho - w) / 2,
        touchAction: 'none',
        cursor: 'grab',
      }}
    >
      <img
        src={Asset.fromModule(modelo.recorte).uri}
        alt=""
        draggable={false}
        style={{
          ...LLENO,
          top: 'auto',
          bottom: (h - h / cabe) / 2,
          height: h / cabe / (1 + TECHO),
          objectFit: 'contain',
          objectPosition: '50% 100%',
          opacity: lista ? 0 : 1,
          transition: 'opacity .25s .1s',
        }}
      />
    </div>
  );
}
