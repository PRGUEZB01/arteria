import type { ComponentRef } from 'react';
import type Animated from 'react-native-reanimated';

/** Lleva la lista hasta `x`, con su movimiento de siempre. */
export const deslizar = (lista: ComponentRef<typeof Animated.ScrollView> | null, x: number) => lista?.scrollTo({ x, animated: true });
