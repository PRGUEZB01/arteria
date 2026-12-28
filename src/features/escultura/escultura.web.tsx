import { Asset } from 'expo-asset';
import { type CSSProperties, useEffect, useRef, useState } from 'react';

import type { Escena, Postura } from './escena';
import type { EsculturaProps } from './escultura';

/** El lienzo es algo más ancho que la escultura, para que al girarla no se corte. */
const VUELO = 0.09;
/** En el visor, aire sobre la cabeza, para que al ampliar no toque el borde. */
const TECHO = 0.1;
const FRENTE: Postura = { giro: 0, cabeceo: 0, zoom: 1, altura: 0.5 };
const entre = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const LLENO: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', userSelect: 'none' };

/**
 * Escultura en 3D con three.js. Primero se ve su recorte, y el 3D lo sustituye cuando está listo. La librería y la malla
 * solo se piden al acercarse a una escultura que las usa, y en un momento en que no se esté deslizando.
 */
export function Escultura({ modelo, ancho, alto, interactiva, descripcion }: EsculturaProps) {
  const caja = useRef<HTMLDivElement>(null);
  const escena = useRef<Escena | null>(null);
  const postura = useRef<Postura>({ ...FRENTE });
  const [cerca, setCerca] = useState(false);
  const [lista, setLista] = useState(false);
  const w = Math.round(ancho * (1 + VUELO * 2));
  const h = Math.round(alto);

  // Solo hay un lienzo 3D encendido por cada escultura que se ve o está a una pantalla.
  useEffect(() => {
    const vigia = new IntersectionObserver(([c]) => setCerca(c.isIntersecting), { rootMargin: '0px 110% 0px 110%' });
    if (caja.current) vigia.observe(caja.current);
    return () => vigia.disconnect();
  }, []);

  useEffect(() => {
    const zona = caja.current;
    if (!cerca || !zona) return;
    let vale = true;
    let espera: ReturnType<typeof setTimeout>;
    // Un lienzo soltado no se puede volver a encender: cada vez se pone uno nuevo.
    const tela = document.createElement('canvas');
    Object.assign(tela.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', opacity: '0', transition: 'opacity .25s' });
    zona.append(tela);
    const deslizante = zona.closest<HTMLElement>('[style*="scroll-timeline"]');
    let encendida = false;
    const encender = async () => {
      encendida = true;
      quitar();
      try {
        const { montar } = await import('./escena');
        const e = await montar(tela, Asset.fromModule(modelo.malla).uri, interactiva ? TECHO : 0);
        if (!vale) return e.soltar();
        escena.current = e;
        e.medir(tela.clientWidth, tela.clientHeight);
        e.pintar(postura.current);
        tela.style.opacity = '1';
        setLista(true);
      } catch {
        // Sin gráfica 3D o sin conexión se queda el recorte.
      }
    };
    // En la sala se espera a que la lista esté quieta; en el visor, no.
    const aplazar = () => {
      clearTimeout(espera);
      if (encendida) return;
      espera = setTimeout(encender, interactiva ? 0 : 350);
    };
    const quitar = () => deslizante?.removeEventListener('scroll', aplazar);
    // Al volver a la app, algunos móviles han borrado el dibujo.
    const repintar = () => escena.current?.pintar(postura.current);
    tela.addEventListener('webglcontextrestored', repintar);
    document.addEventListener('visibilitychange', repintar);
    aplazar();
    if (!interactiva) deslizante?.addEventListener('scroll', aplazar, { passive: true });
    return () => {
      vale = false;
      clearTimeout(espera);
      quitar();
      document.removeEventListener('visibilitychange', repintar);
      escena.current?.soltar();
      escena.current = null;
      tela.remove();
      setLista(false);
    };
  }, [cerca, modelo.malla, interactiva]);

  useEffect(() => {
    escena.current?.medir(w, h);
    escena.current?.pintar(postura.current);
  }, [w, h]);

  // En la sala, al pasar de obra se va viendo de lado.
  useEffect(() => {
    const deslizante = caja.current?.closest<HTMLElement>('[style*="scroll-timeline"]');
    if (!lista || interactiva || !deslizante || !caja.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let pedido = 0;
    const pagina = [...(deslizante.firstElementChild?.children ?? [])].findIndex((p) => p.contains(caja.current));
    const mover = () => {
      pedido ||= requestAnimationFrame(() => {
        pedido = 0;
        const d = deslizante.scrollLeft / deslizante.clientWidth - pagina;
        if (Math.abs(d) >= 1) return;
        postura.current.giro = entre(d * 0.95, -modelo.giro, modelo.giro);
        escena.current?.pintar(postura.current);
      });
    };
    mover();
    deslizante.addEventListener('scroll', mover, { passive: true });
    return () => {
      cancelAnimationFrame(pedido);
      deslizante.removeEventListener('scroll', mover);
    };
  }, [lista, interactiva, modelo.giro]);

  // En el visor se gira arrastrando, se acerca con dos dedos o la rueda, y con doble toque vuelve al frente.
  useEffect(() => {
    const zona = caja.current;
    if (!lista || !interactiva || !zona) return;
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
  }, [lista, interactiva, modelo.giro]);

  return (
    <div
      ref={caja}
      role={interactiva ? 'group' : undefined}
      aria-label={interactiva ? `${descripcion}. Escultura en 3D: arrastra o usa las flechas para girarla` : undefined}
      aria-hidden={interactiva ? undefined : true}
      tabIndex={interactiva ? 0 : undefined}
      style={{
        position: 'relative',
        width: w,
        height: h,
        marginLeft: (ancho - w) / 2,
        touchAction: interactiva ? 'none' : undefined,
        cursor: interactiva ? 'grab' : undefined,
      }}
    >
      <img
        src={Asset.fromModule(modelo.recorte).uri}
        alt=""
        draggable={false}
        style={{
          ...LLENO,
          top: interactiva ? 'auto' : 0,
          bottom: 0,
          height: interactiva ? `${100 / (1 + TECHO)}%` : '100%',
          objectFit: 'contain',
          objectPosition: '50% 100%',
          opacity: lista ? 0 : 1,
          transition: 'opacity .25s .1s',
        }}
      />
    </div>
  );
}
