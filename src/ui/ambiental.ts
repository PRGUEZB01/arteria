import { useReducedMotion } from 'react-native-reanimated';

/**
 * Movimientos que no paran nunca: la luz, las velas, el polvo. Se declaran como animaciones CSS de Reanimated: el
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

const giro = (g: number, e: number) => ({ transform: [{ perspective: 900 }, { rotateY: `${g}deg` }, { scale: e }] });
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
  obra: vaiven({ from: giro(-1.6, 0.994), to: giro(1.6, 1.006) }, 5200),
  luz: vaiven({ from: { transform: [{ rotateZ: '-0.9deg' }] }, to: { transform: [{ rotateZ: '0.9deg' }] } }, 5200),
  columna: vaiven({ from: { transform: [{ translateX: 6 }] }, to: { transform: [{ translateX: -6 }] } }, 5200),
  medallon: vaiven({ from: { transform: [{ scale: 0.975 }] }, to: { transform: [{ scale: 1.025 }] } }, 1900),
  brillo: vaiven({ from: { opacity: 0.25 }, to: { opacity: 0.75 } }, 1900),
  llama: vaiven(parpadeo(llama), 1040),
  halo: vaiven(parpadeo(halo), 1040),
  cono: vaiven({ from: { transform: [{ scale: 0.95 }] }, to: { transform: [{ scale: 1.06 }] } }, 460),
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
