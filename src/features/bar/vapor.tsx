import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Textura } from '@/ui/textura';

import { VOLUTAS } from './dibujos';

const [ANCHO, ALTO] = [120, 260];

const paso = (opacity: number, y: number, ancho: number, alto: number, giro: number) => ({ opacity, transform: [{ translateY: y }, { rotateZ: `${giro}deg` }, { scaleX: ancho }, { scaleY: alto }] });

/** Vapor que sale de un punto: tres volutas que suben, se ensanchan y se pierden, cada una a su tiempo. */
export function Vapor({ x, y, k, fuerza = 1, retraso = 0 }: { x: number; y: number; k: number; fuerza?: number; retraso?: number }) {
  const quieto = useReducedMotion();
  const [w, h] = [ANCHO * k, ALTO * k];
  return (
    <View style={{ position: 'absolute', left: x - w / 2, top: y - h, width: w, height: h, pointerEvents: 'none' }}>
      {VOLUTAS.map((v, i) => {
        const lado = i % 2 ? -1 : 1;
        return (
          <Animated.View
            key={v}
            style={[
              { position: 'absolute', left: 0, top: 0, width: w, height: h, transformOrigin: 'bottom' },
              quieto
                ? { opacity: i ? 0 : 0.5 * fuerza }
                : ({
                    animationName: {
                      '0%': paso(0, h * 0.12, 0.45, 0.35, 0),
                      '22%': paso(0.75 * fuerza, 0, 0.7, 0.62, lado * 1.5),
                      '60%': paso(0.5 * fuerza, -h * 0.16, 1, 0.95, lado * 4),
                      '100%': paso(0, -h * 0.36, 1.45, 1.15, lado * 8),
                    },
                    animationDuration: 5200,
                    animationDelay: -(i * 1733 + retraso),
                    animationIterationCount: 'infinite',
                    animationTimingFunction: 'linear',
                  } as object),
            ]}>
            <Textura fuente={v} />
          </Animated.View>
        );
      })}
    </View>
  );
}
