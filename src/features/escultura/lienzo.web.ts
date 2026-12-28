import { type RefObject, useEffect, useRef, useState } from 'react';

interface Encargo<E> {
  /** Prepara la escena en el lienzo. */
  encender: (tela: HTMLCanvasElement) => Promise<E>;
  repintar: (escena: E) => void;
  /** Cambia la imagen fija por el 3D de golpe, porque son idénticos. Sin esto, se funden. */
  alCambiar?: (en3D: boolean) => void;
}

/** Enciende el 3D de una escultura al abrirla y lo suelta al salir. */
export function useLienzo<E extends { soltar: () => void }>(caja: RefObject<HTMLElement | null>, encargo: Encargo<E>) {
  const escena = useRef<E | null>(null);
  const ultimo = useRef(encargo);
  const [lista, setLista] = useState(false);
  useEffect(() => {
    ultimo.current = encargo;
  });

  useEffect(() => {
    const zona = caja.current;
    if (!zona) return;
    let vale = true;
    const tela = document.createElement('canvas');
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
    const encender = async () => {
      try {
        const e = await ultimo.current.encender(tela);
        if (!vale) return e.soltar();
        escena.current = e;
        ultimo.current.repintar(e);
        tela.style.opacity = '1';
        alCambiar?.(true);
        setLista(true);
      } catch {
        // Sin gráfica 3D o sin conexión se queda la imagen fija.
      }
    };
    encender();
    // Al volver a la app, algunos móviles han borrado el dibujo.
    const repintar = () => escena.current && ultimo.current.repintar(escena.current);
    document.addEventListener('visibilitychange', repintar);
    return () => {
      vale = false;
      document.removeEventListener('visibilitychange', repintar);
      escena.current?.soltar();
      escena.current = null;
      tela.remove();
      alCambiar?.(false);
      setLista(false);
    };
  }, [caja]);

  return { escena, lista };
}
