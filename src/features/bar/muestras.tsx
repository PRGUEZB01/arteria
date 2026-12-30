import Svg, { Ellipse, Path } from 'react-native-svg';

import { papel } from './papel';

/** Una taza vista desde arriba, con el color con el que quedaría el café. */
export function Muestra({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Ellipse cx={11} cy={11} rx={9.6} ry={9.6} fill="#fbf0d6" stroke={papel.tinta} strokeWidth={2} />
      <Ellipse cx={11} cy={11} rx={6} ry={6} fill={color} />
    </Svg>
  );
}

/** Tantos terrones como se vayan a echar. */
export function Terrones({ cuantos }: { cuantos: number }) {
  const ancho = 15 * cuantos + 2;
  return (
    <Svg width={ancho} height={18} viewBox={`0 0 ${ancho} 18`}>
      {Array.from({ length: cuantos }, (_, i) => (
        <Path key={i} d={`M${2 + i * 15} 6L${8.5 + i * 15} 3L${15 + i * 15} 6V13L${8.5 + i * 15} 16L${2 + i * 15} 13ZM${2 + i * 15} 6L${8.5 + i * 15} 9L${15 + i * 15} 6M${8.5 + i * 15} 9V16`} fill="#fffaf0" stroke={papel.tinta} strokeWidth={1.7} strokeLinejoin="round" />
      ))}
    </Svg>
  );
}
