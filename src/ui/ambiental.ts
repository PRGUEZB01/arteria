import { useReducedMotion } from 'react-native-reanimated';

/**
 * Movimientos que no paran nunca: el fuego, el polvo, la lluvia y el altavoz cuando suena. Nada más se mueve solo. Se declaran como animaciones CSS de Reanimated: el
 * sistema las mueve solo y no gastan procesador. Solo cambian posición y opacidad, que no obligan a repintar.
 */
type Pasos = Record<string, object>;
const vaiven = (animationName: Pasos, animationDuration: number) => ({
  animationName,
  animationDuration,
  animationIterationCount: 'infinite' as const,
  animationDirection: 'alternate' as const,
  animationTimingFunction: 'ease-in-out' as const,
});

const llama = (f: number) => ({ transform: [{ scaleY: 0.88 + f * 0.2 }, { scaleX: 1.06 - f * 0.12 }, { rotateZ: `${(f - 0.5) * 6}deg` }] });
const halo = (f: number) => ({ opacity: 0.62 + f * 0.38 });
const parpadeo = (de: (f: number) => object): Pasos => ({
  '0%': de(0.6),
  '16%': de(1),
  '38%': de(0.45),
  '52%': de(0.85),
  '82%': de(0.3),
  '100%': de(0.7),
});
const mota = (lado: number): Pasos => ({
  '0%': { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }] },
  '25%': { opacity: 0.53, transform: [{ translateX: 11 + lado * 0.25 }, { translateY: -46 }] },
  '50%': { opacity: 0.75, transform: [{ translateX: 7 + lado * 0.5 }, { translateY: -92 }] },
  '75%': { opacity: 0.53, transform: [{ translateX: lado * 0.75 - 7 }, { translateY: -138 }] },
  '100%': { opacity: 0, transform: [{ translateX: lado - 11 }, { translateY: -184 }] },
});

/** La lluvia baja, algo inclinada, justo lo que tarda su dibujo en repetirse. */
export const LLUVIA = { trozo: 140, viento: 10 };
const lluvia = (animationDuration: number) => ({
  animationName: {
    from: { transform: [{ translateX: LLUVIA.viento }, { translateY: -LLUVIA.trozo }] },
    to: { transform: [{ translateX: 0 }, { translateY: 0 }] },
  },
  animationDuration,
  animationIterationCount: 'infinite' as const,
  animationTimingFunction: 'linear' as const,
});

const MOVIMIENTOS = {
  lluviaLejos: lluvia(480),
  lluviaCerca: lluvia(320),
  lluviaJunta: lluvia(390),
  llama: vaiven(parpadeo(llama), 1040),
  halo: vaiven(parpadeo(halo), 1040),
  /** Los conos del altavoz, que salen y entran con la música. */
  cono: vaiven({ from: { opacity: 0 }, to: { opacity: 1 } }, 230),
  nota: {
    animationName: {
      '0%': { opacity: 0, transform: [{ translateX: 0 }, { translateY: 6 }] },
      '25%': { opacity: 1, transform: [{ translateX: 3 }, { translateY: -4 }] },
      '100%': { opacity: 0, transform: [{ translateX: -4 }, { translateY: -34 }] },
    },
    animationDuration: 2600,
    animationIterationCount: 'infinite' as const,
    animationTimingFunction: 'ease-out' as const,
  },
};
/** Una gota que resbala por el cristal: se para, arranca y se pierde abajo. */
export const caer = (alto: number) => {
  const en = (parte: number, opacity: number) => ({ opacity, transform: [{ translateY: Math.round(alto * parte) }] });
  return {
    animationName: { '0%': en(0, 0), '6%': en(0.12, 1), '20%': en(0.16, 1), '34%': en(0.42, 1), '52%': en(0.46, 1), '74%': en(1, 1), '75%': en(1, 0), '100%': en(1, 0) },
    animationIterationCount: 'infinite' as const,
    animationTimingFunction: 'ease-in-out' as const,
  };
};
export const MOTAS = [mota(-38), mota(4), mota(40)];

/** Estilo de un movimiento continuo, o ninguno si el sistema pide menos movimiento. */
export function useAmbiental(nombre: keyof typeof MOVIMIENTOS) {
  return useReducedMotion() ? null : MOVIMIENTOS[nombre];
}
