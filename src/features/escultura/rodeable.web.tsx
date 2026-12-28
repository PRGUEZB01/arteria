import { useEffect, useRef } from 'react';

import { Cartela } from '@/ui/cartela';

import medidas from './peana.json';
import { type Mando, PeanaBulto } from './peana-bulto';
import type { RodeableProps } from './rodeable';

/** Hasta dónde se rodea, a cada lado. Más allá se notaría que la figura es una foto. */
const TOPE = 0.72;
/** Distancia y altura del ojo: las de `peana.ts`. */
const OJO = 900;

/** La escultura en su pedestal, para rodearla arrastrando el dedo. La cartela gira con él porque va pegada a su frente. */
export function Rodeable({ bulto, arriba, escultura, pedestal, titulo, detalle, conCartela }: RodeableProps) {
  const zona = useRef<HTMLDivElement>(null);
  const frente = useRef<HTMLDivElement>(null);
  const mando = useRef<Mando>(null);
  const k = pedestal.ancho / medidas.ancho;
  const eje = (medidas.fondo / 2) * k;

  useEffect(() => {
    const caja = zona.current;
    if (!caja) return;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let [angulo, impulso, pedido, dedo, antes, ultimoToque] = [0, 0, 0, -1, 0, 0];
    let alFrente = false;
    const poner = (a: number, alPasar: boolean) => {
      angulo = Math.max(-TOPE, Math.min(TOPE, a));
      if (mando.current?.rodear(angulo, alPasar))
        frente.current?.style.setProperty('transform', `translateZ(${-eje}px) rotateY(${angulo}rad) translateZ(${eje}px)`);
      else angulo = 0;
    };
    const paso = () => {
      pedido = 0;
      if (alFrente) {
        const sigue = !quieto && Math.abs(angulo) > 0.004;
        poner(sigue ? angulo * 0.86 : 0, sigue);
        if (sigue) pedir();
        else alFrente = false;
      } else if (dedo < 0) {
        // Al soltar, sigue un poco por inercia; al parar se dibuja con toda la nitidez.
        const sigue = !quieto && Math.abs(impulso) > 0.0006 && Math.abs(angulo) < TOPE;
        poner(angulo + (sigue ? impulso : 0), sigue);
        impulso *= 0.92;
        if (sigue) pedir();
      } else poner(angulo + impulso, true);
      if (dedo >= 0) impulso = 0;
    };
    const pedir = () => {
      pedido ||= requestAnimationFrame(paso);
    };
    let velocidad = 0;
    const bajar = (e: PointerEvent) => {
      if (dedo >= 0) return;
      [dedo, antes, impulso, velocidad] = [e.pointerId, e.clientX, 0, 0];
      caja.setPointerCapture(e.pointerId);
      const ahora = performance.now();
      alFrente = ahora - ultimoToque < 300;
      ultimoToque = ahora;
      if (alFrente) pedir();
    };
    const mover = (e: PointerEvent) => {
      if (e.pointerId !== dedo) return;
      const dx = e.clientX - antes;
      antes = e.clientX;
      if (Math.abs(dx) > 3) [ultimoToque, alFrente] = [0, false];
      velocidad = velocidad * 0.5 + dx * 0.005 * 0.5;
      impulso += dx * 0.005;
      pedir();
    };
    const subir = (e: PointerEvent) => {
      if (e.pointerId !== dedo) return;
      dedo = -1;
      impulso = velocidad;
      pedir();
    };
    const tecla = (e: KeyboardEvent) => {
      const giros: Record<string, number> = { ArrowLeft: angulo - 0.09, ArrowRight: angulo + 0.09, Home: 0 };
      if (!(e.key in giros)) return;
      e.preventDefault();
      poner(giros[e.key], false);
    };
    caja.addEventListener('pointerdown', bajar);
    caja.addEventListener('pointermove', mover);
    caja.addEventListener('pointerup', subir);
    caja.addEventListener('pointercancel', subir);
    caja.addEventListener('keydown', tecla);
    return () => {
      cancelAnimationFrame(pedido);
      caja.removeEventListener('pointerdown', bajar);
      caja.removeEventListener('pointermove', mover);
      caja.removeEventListener('pointerup', subir);
      caja.removeEventListener('pointercancel', subir);
      caja.removeEventListener('keydown', tecla);
    };
  }, [eje]);

  return (
    <div
      ref={zona}
      role="group"
      tabIndex={0}
      aria-label={`${titulo}, ${detalle}. En 3D: arrastra o usa las flechas para rodearla`}
      style={{ position: 'absolute', inset: 0, touchAction: 'none', cursor: 'grab', overflow: 'hidden' }}
    >
      <div style={{ position: 'absolute', top: arriba, left: '50%', width: pedestal.ancho, marginLeft: -pedestal.ancho / 2 }}>
        <PeanaBulto bulto={bulto} escultura={escultura} pedestal={pedestal} mando={mando} />
        <div style={{ height: escultura.alto }} />
        <div style={{ perspective: OJO * k, perspectiveOrigin: `50% ${-bulto.vista.altura * k}px` }}>
          <div ref={frente}>
            <div
              style={{
                boxSizing: 'border-box',
                width: pedestal.ancho,
                height: pedestal.alto,
                padding: '15px 0 17px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {conCartela && <Cartela titulo={titulo} detalle={detalle} ancho={Math.min(250, pedestal.ancho * 0.765)} sinLeer />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
