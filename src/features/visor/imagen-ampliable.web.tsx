import { Asset } from 'expo-asset';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { BotonRedondo } from '@/ui/boton-redondo';
import { Arco } from '@/ui/foto';
import { IconoMas, IconoMenos } from '@/ui/iconos';
import { color } from '@/ui/tema';

import { encajada, llevada, type Medidas, type PropsAmpliable, type Vista } from './movimiento';

interface Punto {
  x: number;
  y: number;
}
const ENTERA: Vista = { escala: 1, x: 0, y: 0 };
const lejos = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Los gestos, escritos directamente sobre la foto, sin pasar por React: un dibujo por fotograma y nada más. Reglas, decididas por Pablo:
 * la foto solo cambia de tamaño con dos dedos, la rueda o los botones, y al soltarla se queda exactamente donde está.
 */
function manejar(caja: HTMLElement, pintar: (v: Vista) => void, sinMovimiento: () => boolean, deslizable = false) {
  let vista = ENTERA;
  let m: Medidas = { ancho: 1, alto: 1, hueco: { ancho: 1, alto: 1 } };
  const dedos = new Map<number, Punto>();
  /** Dónde estaban los dedos la última vez que se movió la foto. */
  let base: { centro: Punto; separacion: number } | null = null;
  /** Un dedo solo no mueve nada hasta que se separa de aquí: ni al apoyarlo, ni cuando es el que queda después de un pellizco. */
  let quieto: { desde: Punto; margen: number } | null = null;
  let muestras: (Punto & { t: number })[] = [];
  let toque: (Punto & { t: number; limpio: boolean }) | null = null;
  let anterior: (Punto & { t: number }) | null = null;
  let pendiente = 0;
  let animacion = 0;

  const poner = (v: Vista) => {
    vista = v;
    pintar(v);
  };
  const parar = () => {
    cancelAnimationFrame(animacion);
    animacion = 0;
  };
  const donde = (e: { clientX: number; clientY: number }): Punto => {
    const r = caja.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  };
  const medir = () => {
    const [a, b] = [...dedos.values()];
    if (!a) return null;
    return b ? { centro: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, separacion: Math.max(24, lejos(a, b)) } : { centro: a, separacion: 0 };
  };
  /** Lleva la foto a donde piden los dedos. */
  const seguir = () => {
    cancelAnimationFrame(pendiente);
    pendiente = 0;
    const ahora = medir();
    if (!ahora || !base) return;
    if (quieto) {
      if (lejos(ahora.centro, quieto.desde) < quieto.margen) return;
      quieto = null;
      base = ahora;
      return;
    }
    const veces = base.separacion ? ahora.separacion / base.separacion : 1;
    poner(llevada(vista, m, veces, base.centro.x, base.centro.y, ahora.centro.x, ahora.centro.y));
    base = ahora;
    if (dedos.size === 1) muestras = [...muestras.slice(-6), { ...ahora.centro, t: performance.now() }];
  };
  /** Con cada dedo que llega o se va se empieza a contar de nuevo desde donde están, sin mover la foto. */
  const recontar = () => {
    base = medir();
    muestras = [];
  };

  const baja = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button) return;
    parar();
    seguir();
    try {
      caja.setPointerCapture(e.pointerId);
    } catch {
      // El dedo ya se ha levantado.
    }
    const p = donde(e);
    dedos.set(e.pointerId, p);
    toque = { ...p, t: performance.now(), limpio: dedos.size === 1 };
    quieto = dedos.size === 1 ? { desde: p, margen: 4 } : null;
    recontar();
  };
  const mueve = (e: PointerEvent) => {
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, donde(e));
    pendiente ||= requestAnimationFrame(seguir);
  };
  const sube = (e: PointerEvent) => {
    if (!dedos.has(e.pointerId)) return;
    seguir();
    const eranDos = dedos.size > 1;
    const p = dedos.get(e.pointerId)!;
    const ultimas = muestras;
    const arrastraba = !eranDos && !quieto;
    dedos.delete(e.pointerId);
    recontar();
    if (dedos.size) {
      quieto = dedos.size === 1 ? { desde: base!.centro, margen: 14 } : null;
      return;
    }
    quieto = null;
    const t = performance.now();
    if (arrastraba && e.type === 'pointerup') return lanzar(ultimas, t);
    // Dos toques seguidos, quietos y en el mismo sitio, acercan la foto entera. Ampliada, no la reducen nunca.
    if (e.type !== 'pointerup' || e.pointerType === 'mouse' || !toque?.limpio || eranDos || t - toque.t > 250) {
      anterior = null;
      return;
    }
    if (anterior && t - anterior.t < 320 && lejos(anterior, p) < 30) {
      anterior = null;
      if (vista.escala < 1.02) acercar(2.6, p);
    } else anterior = { ...p, t };
  };

  /** Si se suelta en marcha, sigue un poco y se va parando. */
  const lanzar = (ultimas: typeof muestras, t: number) => {
    anterior = null;
    const fin = ultimas.at(-1);
    const inicio = ultimas.find((q) => t - q.t < 90);
    if (sinMovimiento() || !fin || !inicio || fin.t - inicio.t < 12 || t - fin.t > 50) return;
    let [vx, vy] = [(fin.x - inicio.x) / (fin.t - inicio.t), (fin.y - inicio.y) / (fin.t - inicio.t)];
    const freno = Math.min(1, 3 / Math.hypot(vx, vy));
    [vx, vy] = [vx * freno, vy * freno];
    let antes = t;
    const paso = (ahora: number) => {
      const dt = Math.min(40, Math.max(0, ahora - antes));
      antes = ahora;
      const queda = Math.exp(-dt / 210);
      const libre = { ...vista, x: vista.x + vx * dt, y: vista.y + vy * dt };
      const v = encajada(libre, m);
      // En un borde se para en esa dirección, sin rebotar.
      vx = v.x === libre.x ? vx * queda : 0;
      vy = v.y === libre.y ? vy * queda : 0;
      poner(v);
      animacion = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(paso) : 0;
    };
    animacion = requestAnimationFrame(paso);
  };
  /** Amplía o reduce poco a poco, con el punto `p` quieto. */
  const acercar = (veces: number, p: Punto = { x: 0, y: 0 }) => {
    parar();
    const desde = vista;
    if (sinMovimiento()) return poner(llevada(desde, m, veces, p.x, p.y));
    const t0 = performance.now();
    const paso = (ahora: number) => {
      const t = Math.min(1, Math.max(0, (ahora - t0) / 260));
      poner(llevada(desde, m, veces ** (1 - (1 - t) ** 3), p.x, p.y));
      animacion = t < 1 ? requestAnimationFrame(paso) : 0;
    };
    animacion = requestAnimationFrame(paso);
  };

  const rueda = (e: WheelEvent) => {
    e.preventDefault();
    parar();
    const p = donde(e);
    // El pellizco en el panel táctil de un portátil llega como una rueda con Ctrl, y con números más pequeños.
    poner(llevada(vista, m, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y));
  };
  const doble = (e: MouseEvent) => {
    // Con el ratón el doble clic es muy preciso, y ahí sí sirve también para volver a verla entera.
    if ((e as PointerEvent).pointerType === 'touch' || !matchMedia('(hover: hover)').matches) return;
    acercar(vista.escala > 1.05 ? 1 / vista.escala : 2.6, donde(e));
  };
  /** Que el navegador no amplíe la página ni la arrastre a la vez. */
  const impedir = (e: Event) => e.cancelable && e.preventDefault();
  const impedirToque = (e: TouchEvent) => {
    if (!deslizable || vista.escala > 1.02 || e.touches.length > 1) impedir(e);
  };

  const oidos: [string, (e: never) => void][] = [
    ['pointerdown', baja],
    ['pointermove', mueve],
    ['pointerup', sube],
    ['pointercancel', sube],
    ['wheel', rueda],
    ['dblclick', doble],
    ['touchmove', impedirToque],
    ['gesturestart', impedir],
    ['contextmenu', impedir],
    ['dragstart', impedir],
  ];
  for (const [n, f] of oidos) caja.addEventListener(n, f as EventListener, { passive: false });
  return {
    acercar,
    medidas(nuevas: Medidas) {
      m = nuevas;
      poner(encajada(vista, m));
    },
    /** Vuelve a dibujar lo mismo: hace falta cuando llega la foto grande. */
    repintar: () => pintar(vista),
    soltar() {
      parar();
      cancelAnimationFrame(pendiente);
      for (const [n, f] of oidos) caja.removeEventListener(n, f as EventListener);
    },
  };
}

/**
 * Foto que se amplía con dos dedos, la rueda del ratón o los botones, y se recorre arrastrándola. Se mueve la propia imagen, sin nada
 * alrededor: así el teléfono la guarda en su tarjeta gráfica con toda su definición y la mueve sin volver a dibujarla.
 */
export function ImagenAmpliable({ fuente, miniatura, proporcion, descripcion, arco, deslizable }: PropsAmpliable) {
  const caja = useRef<HTMLDivElement>(null);
  const lamina = useRef<HTMLDivElement>(null);
  const mando = useRef<ReturnType<typeof manejar> | null>(null);
  const [hueco, setHueco] = useState({ ancho: 0, alto: 0 });
  const [lista, setLista] = useState(false);
  const sinMovimiento = useReducedMotion();
  const calma = useRef(sinMovimiento);
  const ancho = Math.min(hueco.ancho, hueco.alto * proporcion);
  const alto = proporcion ? ancho / proporcion : 0;
  const conArco = Boolean(arco);

  useEffect(() => {
    calma.current = sinMovimiento;
  }, [sinMovimiento]);
  useEffect(() => {
    const nodo = caja.current!;
    const pintar = ({ escala, x, y }: Vista) => {
      const que = `translate3d(${x}px, ${y}px, 0) scale(${escala})`;
      const hojas = conArco ? [lamina.current!] : (Array.from(lamina.current!.children) as HTMLElement[]);
      for (const h of hojas) h.style.transform = que;
      nodo.style.cursor = escala > 1.01 ? 'grab' : 'auto';
      nodo.style.touchAction = deslizable && escala <= 1.02 ? 'pan-y' : 'none';
    };
    const m = manejar(nodo, pintar, () => calma.current, deslizable);
    mando.current = m;
    return () => {
      mando.current = null;
      m.soltar();
    };
  }, [conArco, deslizable]);
  useEffect(() => {
    if (ancho) mando.current?.medidas({ ancho, alto, hueco });
  }, [ancho, alto, hueco, conArco, deslizable]);

  // La grande se prepara aparte y aparece ya lista, para que no dé un tirón a mitad de un gesto.
  const grande = Asset.fromModule(fuente).uri;
  useEffect(() => {
    let vale = true;
    const foto = new window.Image();
    foto.src = grande;
    const ya = () => vale && setLista(true);
    foto.decode().then(ya, () => (foto.complete ? ya() : (foto.onload = ya)));
    return () => {
      vale = false;
    };
  }, [grande]);
  useEffect(() => mando.current?.repintar(), [lista]);

  const hoja = { ...HOJA, willChange: conArco ? undefined : 'transform' } as const;
  return (
    <View style={estilos.zona}>
      <View style={estilos.caja} onLayout={(e) => setHueco({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}>
        <div ref={caja} style={deslizable ? ZONA_DESLIZABLE : ZONA_DE_GESTOS}>
          <div ref={lamina} style={{ position: 'relative', width: ancho, height: alto, flex: 'none', willChange: conArco ? 'transform' : undefined }}>
            <img src={Asset.fromModule(miniatura).uri} alt="" draggable={false} style={hoja} />
            {lista && <img src={grande} alt={descripcion} draggable={false} decoding="sync" style={hoja} />}
            {arco && ancho > 0 && <Arco medidas={arco} ancho={ancho} alto={alto} />}
          </div>
        </div>
      </View>
      <View style={estilos.botones}>
        <BotonRedondo sobreFoto etiqueta="Ampliar" alPulsar={() => mando.current?.acercar(1.7)}>
          <IconoMas tinta={color.cal} />
        </BotonRedondo>
        <BotonRedondo sobreFoto etiqueta="Reducir" alPulsar={() => mando.current?.acercar(1 / 1.7)}>
          <IconoMenos tinta={color.cal} />
        </BotonRedondo>
      </View>
    </View>
  );
}

const HOJA = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', maxWidth: 'none', pointerEvents: 'none', transformOrigin: '50% 50%' } as const;
const ZONA_DE_GESTOS = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  touchAction: 'none',
  overscrollBehavior: 'contain',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
} as React.CSSProperties;
const ZONA_DESLIZABLE = { ...ZONA_DE_GESTOS, touchAction: 'pan-y', overscrollBehavior: 'auto' } as React.CSSProperties;
const estilos = StyleSheet.create({
  zona: { flex: 1 },
  caja: { flex: 1, overflow: 'hidden', backgroundColor: '#070d18' },
  botones: { position: 'absolute', right: 10, bottom: 10, gap: 8 },
});
