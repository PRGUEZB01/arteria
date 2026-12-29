import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, G, Line, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

import type { ModeloMarco } from '@/data/tipos';

import { useIdentificador } from './identificador';
import { MarcoModerno } from './marco-moderno';
import { moldura, pintado } from './molduras';
import { color } from './tema';
import { Textura } from './textura';

interface Props {
  /** Medidas de la obra, sin contar el marco. */
  ancho: number;
  alto: number;
  grosor: number;
  modelo?: ModeloMarco;
  children?: ReactNode;
}

/** Marco tallado alrededor de la obra. Nunca la tapa ni la modifica. */
export function Marco({ ancho, alto, grosor, modelo = 'gallones', children }: Props) {
  if (modelo === 'moderno') return <MarcoModerno {...{ ancho, alto, grosor, children }} />;
  const pintura = pintado(modelo, ancho, alto, grosor);
  if (pintura) {
    const { borde, mete, adornos } = pintura;
    return (
      <View style={{ width: ancho + grosor * 2, height: alto + grosor * 2 }}>
        {/* La sombra sale de la moldura, no de las tallas que asoman por las esquinas. */}
        <View style={[estilos.marco, estilos.fondo, { position: 'absolute', left: mete, right: mete, top: mete, bottom: mete }]} />
        <View style={[borde, { width: ancho + grosor * 2, height: alto + grosor * 2 }]}>
          <View style={{ width: ancho, height: alto }}>{children}</View>
          {adornos.map(({ dibujo, estilo }, i) => (
            <View key={i} style={[estilo, estilos.adorno]}>
              <Textura fuente={dibujo} />
            </View>
          ))}
        </View>
      </View>
    );
  }
  const talla = moldura(modelo as Parameters<typeof moldura>[0], grosor);
  if (!talla) return <MarcoDibujado {...{ ancho, alto, grosor, children }} />;
  return (
    <View style={[estilos.marco, estilos.fondo, talla, { width: ancho + grosor * 2, height: alto + grosor * 2 }]}>
      <View style={{ width: ancho, height: alto }}>{children}</View>
    </View>
  );
}

/** El marco de la app instalada, dibujado con líneas. */
function MarcoDibujado({ ancho, alto, grosor: g, children }: Props) {
  const id = useIdentificador();
  const W = ancho + g * 2;
  const H = alto + g * 2;
  const a = g * 0.62;
  const b = g * 0.88;

  // Una banda por lado, cortada a inglete, entre las distancias d1 y d2 al borde.
  const banda = (d1: number, d2: number) => ({
    arriba: `${d1},${d1} ${W - d1},${d1} ${W - d2},${d2} ${d2},${d2}`,
    abajo: `${d1},${H - d1} ${W - d1},${H - d1} ${W - d2},${H - d2} ${d2},${H - d2}`,
    izquierda: `${d1},${d1} ${d2},${d2} ${d2},${H - d2} ${d1},${H - d1}`,
    derecha: `${W - d1},${d1} ${W - d2},${d2} ${W - d2},${H - d2} ${W - d1},${H - d1}`,
  });
  const fuera = banda(0, a);
  const media = banda(a, b);
  const perla = g * 0.75;
  const hoja = g * 0.33;

  return (
    <View style={[estilos.marco, { width: W, height: H }]}>
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2={a} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={color.oro} />
            <Stop offset="0.35" stopColor="#fff0c4" />
            <Stop offset="1" stopColor={color.oroOscuro} />
          </LinearGradient>
          <LinearGradient id={`${id}b`} x1="0" y1={H} x2="0" y2={H - a} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={color.bronce} />
            <Stop offset="0.5" stopColor={color.oro} />
            <Stop offset="1" stopColor={color.oroClaro} />
          </LinearGradient>
          <LinearGradient id={`${id}i`} x1="0" y1="0" x2={a} y2="0" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={color.oroOscuro} />
            <Stop offset="0.4" stopColor={color.oroClaro} />
            <Stop offset="1" stopColor={color.oroOscuro} />
          </LinearGradient>
          <LinearGradient id={`${id}d`} x1={W} y1="0" x2={W - a} y2="0" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={color.bronce} />
            <Stop offset="0.45" stopColor={color.oro} />
            <Stop offset="1" stopColor={color.oroOscuro} />
          </LinearGradient>
        </Defs>

        <Rect width={W} height={H} fill={color.bronce} />
        <Polygon points={fuera.izquierda} fill={`url(#${id}i)`} />
        <Polygon points={fuera.derecha} fill={`url(#${id}d)`} />
        <Polygon points={fuera.arriba} fill={`url(#${id}a)`} />
        <Polygon points={fuera.abajo} fill={`url(#${id}b)`} />
        <Polygon points={media.arriba} fill="#5d441a" />
        <Polygon points={media.izquierda} fill="#73551f" />
        <Polygon points={media.derecha} fill="#8d6b30" />
        <Polygon points={media.abajo} fill="#a9843f" />

        {/* Hojas talladas y contario */}
        <G stroke={color.bronce} strokeOpacity={0.5} strokeWidth={g * 0.2} strokeDasharray={[g * 0.16, g * 0.2]}>
          <Line x1={a} y1={hoja} x2={W - a} y2={hoja} />
          <Line x1={a} y1={H - hoja} x2={W - a} y2={H - hoja} />
          <Line x1={hoja} y1={a} x2={hoja} y2={H - a} />
          <Line x1={W - hoja} y1={a} x2={W - hoja} y2={H - a} />
        </G>
        <G stroke={color.oroClaro} strokeWidth={g * 0.13} strokeLinecap="round" strokeDasharray={[0.1, g * 0.22]}>
          <Line x1={a} y1={perla} x2={W - a} y2={perla} />
          <Line x1={a} y1={H - perla} x2={W - a} y2={H - perla} />
          <Line x1={perla} y1={a} x2={perla} y2={H - a} />
          <Line x1={W - perla} y1={a} x2={W - perla} y2={H - a} />
        </G>

        {/* Cantoneras */}
        {[
          [0, 0, 0],
          [W, 0, 90],
          [W, H, 180],
          [0, H, 270],
        ].map(([x, y, giro]) => (
          <G key={giro} transform={`translate(${x} ${y}) rotate(${giro}) scale(${g / 20})`}>
            <Path
              d="M1 1H34C33 9 26 12 19 12.5C18.5 12.5 12.5 18.5 12.5 19C12 26 9 33 1 34Z"
              fill={giro === 180 ? color.oro : color.oroClaro}
              stroke={color.bronce}
              strokeWidth={0.8}
            />
            <Path d="M4 4C12 4 20 5 27 4M4 4C4 12 5 20 4 27M4 4L13 13" stroke={color.oroOscuro} strokeWidth={1.3} fill="none" />
          </G>
        ))}
        <Rect x={g - 1.5} y={g - 1.5} width={ancho + 3} height={alto + 3} fill="#0c0805" />
      </Svg>
      <View style={{ position: 'absolute', left: g, top: g, width: ancho, height: alto }}>{children}</View>
    </View>
  );
}

const estilos = StyleSheet.create({
  adorno: { pointerEvents: 'none' },
  fondo: { backgroundColor: '#0c0805' },
  marco: { boxShadow: '0px 18px 26px rgba(3, 8, 16, 0.62), 0px 3px 6px rgba(3, 8, 16, 0.5)' },
});
