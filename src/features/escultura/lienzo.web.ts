import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

/** La lista de la sala en la que está una obra. */
export const listaDe = (zona: HTMLElement | null) => zona?.closest<HTMLElement>('[style*="scroll-timeline"]') ?? null;

/** Cuánto se ha ido la obra del centro: 0 en su sitio, 1 fuera por la izquierda. */
export function useDesvio(caja: RefObject<HTMLElement | null>, activo: boolean, alMover: (d: number, vista: number, alPasar: boolean) => void) {
  const ultimo = useRef(alMover);
  useEffect(() => {
    ultimo.current = alMover;
  });
  useEffect(() => {
    const lista = listaDe(caja.current);
    if (!activo || !lista) return;
    const pagina = [...(lista.firstElementChild?.children ?? [])].findIndex((p) => p.contains(caja.current));
    let pedido = 0;
    let vista = lista.clientWidth;
    let parada: ReturnType<typeof setTimeout>;
    const avisar = (alPasar: boolean) => {
      const d = lista.scrollLeft / vista - pagina;
      if (Math.abs(d) < 1) ultimo.current(d, vista, alPasar);
    };
    const mover = () => {
      pedido ||= requestAnimationFrame(() => {
        pedido = 0;
        avisar(true);
      });
      clearTimeout(parada);
      parada = setTimeout(() => avisar(false), 130);
    };
    const medir = new ResizeObserver(() => {
      vista = lista.clientWidth || vista;
      // En su sitio ya está dibujada: repetirlo ahora solo retrasaría la entrada.
      if (Math.abs(lista.scrollLeft / vista - pagina) > 0.001) mover();
    });
    medir.observe(lista);
    lista.addEventListener('scroll', mover, { passive: true });
    return () => {
      cancelAnimationFrame(pedido);
      clearTimeout(parada);
      medir.disconnect();
      lista.removeEventListener('scroll', mover);
    };
  }, [caja, activo]);
}

interface Encargo<E> {
  /** Prepara la escena en el lienzo y la dibuja por primera vez. */
  encender: (tela: HTMLCanvasElement) => Promise<E>;
  repintar: (escena: E) => void;
  /** Espera a que la sala esté quieta. */
  sinPrisa: boolean;
  /** Si ya se había preparado antes de entrar, sale en 3D desde el primer instante. */
  hayPreparada?: () => boolean;
  tomarPreparada?: () => { tela: HTMLCanvasElement; escena: E; dibujada: boolean } | null;
  /** Cambia la imagen fija por el 3D de golpe, porque son idénticos. Sin esto, se funden. */
  alCambiar?: (en3D: boolean) => void;
}

/** Enciende el 3D de una obra cuando está cerca y lo suelta al alejarse. */
export function useLienzo<E extends { soltar: () => void }>(caja: RefObject<HTMLElement | null>, encargo: Encargo<E>) {
  const escena = useRef<E | null>(null);
  const ultimo = useRef(encargo);
  const [cerca, setCerca] = useState(() => !!encargo.hayPreparada?.());
  const [lista, setLista] = useState(false);
  const { sinPrisa } = encargo;
  useEffect(() => {
    ultimo.current = encargo;
  });

  // Solo tiene lienzo la obra que se ve y la de cada lado.
  useEffect(() => {
    // El margen solo cuenta si se mide contra la propia lista: contra la pantalla, la de al lado no se preparaba a tiempo.
    const vigia = new IntersectionObserver(([c]) => setCerca(c.isIntersecting), { root: listaDe(caja.current), rootMargin: '0px 110% 0px 110%' });
    if (caja.current) vigia.observe(caja.current);
    return () => vigia.disconnect();
  }, [caja]);

  useLayoutEffect(() => {
    const zona = caja.current;
    if (!cerca || !zona) return;
    const preparada = ultimo.current.tomarPreparada?.();
    let vale = true;
    let encendida = false;
    let espera: ReturnType<typeof setTimeout>;
    const tela = preparada?.tela ?? document.createElement('canvas');
    const { alCambiar } = ultimo.current;
    Object.assign(tela.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      opacity: '0',
      transition: alCambiar ? 'none' : 'opacity .25s',
    });
    zona.append(tela);
    const sala = listaDe(zona);
    const mostrar = (e: E, dibujada = false) => {
      escena.current = e;
      if (!dibujada) ultimo.current.repintar(e);
      tela.style.opacity = '1';
      alCambiar?.(true);
      setLista(true);
    };
    const encender = async () => {
      encendida = true;
      quitar();
      try {
        const e = await ultimo.current.encender(tela);
        if (!vale) return e.soltar();
        mostrar(e);
      } catch {
        // Sin gráfica 3D o sin conexión se queda la imagen fija.
      }
    };
    const aplazar = () => {
      clearTimeout(espera);
      if (encendida) return;
      espera = setTimeout(encender, sinPrisa ? 350 : 0);
    };
    const quitar = () => sala?.removeEventListener('scroll', aplazar);
    // Al volver a la app, algunos móviles han borrado el dibujo.
    const repintar = () => escena.current && ultimo.current.repintar(escena.current);
    document.addEventListener('visibilitychange', repintar);
    if (preparada) mostrar(preparada.escena, preparada.dibujada);
    else {
      aplazar();
      if (sinPrisa) sala?.addEventListener('scroll', aplazar, { passive: true });
    }
    return () => {
      vale = false;
      clearTimeout(espera);
      quitar();
      document.removeEventListener('visibilitychange', repintar);
      escena.current?.soltar();
      escena.current = null;
      tela.remove();
      alCambiar?.(false);
      setLista(false);
    };
  }, [caja, cerca, sinPrisa]);

  return { escena, lista };
}
