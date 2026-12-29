import type { ReactNode } from 'react';
import { PixelRatio, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useReducedMotion } from 'react-native-reanimated';

import { MOTAS } from '@/ui/ambiental';
import { fondoVisible, type Geometria } from '@/ui/geometria';
import { Capa, POR_CSS } from '@/ui/recorrido';
import { Repetida } from '@/ui/repetida';
import { Textura } from '@/ui/textura';
import { color } from '@/ui/tema';

import { Vela } from './vela';

type Valor = SharedValue<number>;

const LOSA = 160;
const CORNISA = 26;
const RODAPIE = 28;
/** Lo que mide en el suelo y en el techo cada dibujo que se repite. En una pantalla ancha, un tercio más. */
const PARQUE = [540, 192];
const CASETONES = [540, 108];
/** Cada columna en su propia capa, del tamaño justo: juntas formaban una tan grande como la pantalla. */
const SUELTA = Platform.OS === 'web' ? ({ willChange: 'transform' } as ViewStyle) : null;

interface MurosProps {
  x: Valor;
  g: Geometria;
  /** Lo que va colgado en cada pared, como las ventanas. */
  colgado?: ReactNode;
}

/**
 * Las paredes de la sala, cada una con su trozo de suelo y de techo. Son dos juegos que se turnan: el de la obra que se mira y
 * el de la siguiente. Todo gira alrededor de quien mira (ver `recorrido.tsx`).
 */
export function Muros({ x, g, colgado }: MurosProps) {
  const { vista, alto, techo, altoPared, paso, lejos, horizonte, paradas } = g;
  const izquierda = (vista - paso) / 2;
  const k = vista >= 900 ? 4 / 3 : 1;
  const fondoSuelo = fondoVisible(g, g.abajo, alto - horizonte);
  const fondoTecho = fondoVisible(g, g.arriba, horizonte);
  /** Cada trozo es un gajo: acaba en las rayas que van de quien mira a las dos esquinas. */
  const gajo = (fondo: number, haciaArriba: boolean) => {
    const q = (fondo / lejos) * 50 - 0.12;
    const [pared, cerca] = haciaArriba ? ['100%', '0%'] : ['0%', '100%'];
    return POR_CSS ? ({ clipPath: `polygon(0% ${pared},100% ${pared},${100 - q}% ${cerca},${q}% ${cerca})` } as ViewStyle) : null;
  };
  const juegos = paradas > 1 ? [0, 1] : [0];
  const capa = (n: number, mueve: 'pared' | 'suelo' | 'techo', style: ViewStyle, contenido: ReactNode) => {
    const [abajo, arriba] = [g.abajo, g.arriba];
    return (
      <Capa
        key={`${mueve}${n}`}
        x={x}
        mueve={`${mueve}${n ? 'Impar' : 'Par'}`}
        segun="sala"
        veces={(paradas - 1) / 2}
        // Sin animaciones ligadas al deslizamiento, la pared pasa de lado, sin girar.
        calcular={(v) => {
          'worklet';
          const s = v / vista;
          const corre = (2 * Math.round((s - n) / 2) + n - s) * paso;
          if (mueve === 'pared') return { transform: [{ translateX: corre }] };
          return {
            transform: [{ perspective: lejos }, { translateX: corre }, { translateY: mueve === 'suelo' ? abajo : -arriba }, { rotateX: mueve === 'suelo' ? '90deg' : '-90deg' }],
          };
        }}
        style={[{ position: 'absolute', left: izquierda, width: paso }, style]}
      >
        {contenido}
      </Capa>
    );
  };
  return (
    <View style={estilos.fondo}>
      {juegos.map((n) =>
        capa(
          n,
          'suelo',
          { top: horizonte, height: fondoSuelo, transformOrigin: 'top' },
          <View style={[estilos.plano, gajo(fondoSuelo, false)]}>
            <Repetida fuente={require('@/assets/ambiente/suelo.webp')} ancho={PARQUE[0] * k} alto={PARQUE[1] * k} style={StyleSheet.absoluteFill} />
            <View style={estilos.sombra}>
              <Textura fuente={require('@/assets/ambiente/sombra-suelo.png')} />
            </View>
          </View>,
        ),
      )}
      {juegos.map((n) =>
        capa(
          n,
          'techo',
          { top: horizonte - fondoTecho, height: fondoTecho, transformOrigin: 'bottom' },
          <View style={[estilos.plano, gajo(fondoTecho, true)]}>
            <Repetida fuente={require('@/assets/ambiente/techo.webp')} ancho={CASETONES[0] * k} alto={CASETONES[1] * k} style={[StyleSheet.absoluteFill, estilos.desdeAbajo]} />
            <View style={estilos.sombra}>
              <Textura fuente={require('@/assets/ambiente/sombra-techo.png')} />
            </View>
          </View>,
        ),
      )}
      {juegos.map((n) =>
        capa(
          n,
          'pared',
          { top: techo, height: altoPared, transformOrigin: `50% ${g.arriba}px` },
          <>
            <View style={[estilos.plano, { backgroundColor: color.pared }]}>
              <Repetida fuente={require('@/assets/ambiente/pared.webp')} ancho={LOSA} alto={240} style={StyleSheet.absoluteFill} />
              <View style={[estilos.sombraCornisa, { top: CORNISA }]}>
                <Textura fuente={require('@/assets/ambiente/sombra-cornisa.png')} />
              </View>
              <Repetida fuente={require('@/assets/ambiente/cornisa.webp')} ancho={LOSA} alto={CORNISA} style={[estilos.moldura, { top: 0, height: CORNISA }]} />
              <Repetida fuente={require('@/assets/ambiente/rodapie.webp')} ancho={LOSA} alto={RODAPIE} style={[estilos.moldura, { bottom: 0, height: RODAPIE }]} />
              <View style={[estilos.sombra, { top: CORNISA, bottom: RODAPIE }]}>
                <Textura fuente={require('@/assets/ambiente/sombra-pared.png')} />
              </View>
            </View>
            {colgado && <View style={{ position: 'absolute', left: -izquierda, width: vista, top: 0, height: altoPared }}>{colgado}</View>}
          </>,
        ),
      )}
    </View>
  );
}

/** Medidas de las piezas que talla `scripts/sala.py`. */
const COLUMNA = { ancho: 116, capitel: 104, basa: 96, reflejo: 34, luz: 330 };
const APLIQUE = { ancho: 132, alto: 170, platillo: 62, brazo: 42 };
/** De la llama al platillo donde se apoya su vela. */
const LLAMA = 66;

/** Columna de nogal con capitel dorado y, casi siempre, un aplique de dos velas. Está quieta: solo se mueve el fuego. */
function Columna({ izquierda, h: alto, n, velas }: { izquierda: number; h: number; n: number; velas: Velas }) {
  // Las piezas encajan justas, en puntos enteros de la pantalla: si se pisan o dejan hueco, se ve una raya en la unión.
  const justo = PixelRatio.roundToNearestPixel;
  const h = justo(alto);
  // Altura del platillo donde se apoyan las velas.
  const y = Math.round(h * 0.43);
  const { ancho, capitel, basa, reflejo, luz } = COLUMNA;
  const pieza = (fuente: number, style: ViewStyle) => (
    <View style={[{ position: 'absolute', left: 0, width: ancho }, style]}>
      <Textura fuente={fuente} />
    </View>
  );
  return (
    <View style={[{ position: 'absolute', left: Math.round(izquierda - ancho / 2), top: 0, width: ancho, height: h + reflejo }, SUELTA]}>
      {pieza(require('@/assets/ambiente/columna-fuste.webp'), { top: justo(capitel), height: h + reflejo - justo(capitel) - justo(basa + reflejo) })}
      {pieza(require('@/assets/ambiente/columna-capitel.webp'), { top: 0, height: justo(capitel) })}
      {pieza(require('@/assets/ambiente/columna-basa.webp'), { top: h + reflejo - justo(basa + reflejo), height: justo(basa + reflejo) })}
      {velas !== 'ninguna' && (
        <Animated.View style={[estilos.capa, { opacity: velas === 'encendidas' ? 1 : 0, transitionProperty: 'opacity', transitionDuration: 700 }]}>
          {/* Lo que las velas alumbran en la madera, sin salirse del fuste. */}
          <View style={{ position: 'absolute', left: 0, width: ancho, top: capitel - 22, bottom: basa + reflejo - 38, overflow: 'hidden' }}>
            {pieza(require('@/assets/ambiente/columna-luz.webp'), { top: y - LLAMA - luz / 2 - capitel + 22, height: luz })}
          </View>
          {pieza(require('@/assets/ambiente/aplique.webp'), {
            left: (ancho - APLIQUE.ancho) / 2,
            width: APLIQUE.ancho,
            top: y - APLIQUE.platillo,
            height: APLIQUE.alto,
          })}
          {[-1, 1].map((lado, i) => (
            <View key={lado} style={{ position: 'absolute', left: ancho / 2 + lado * APLIQUE.brazo, top: y }}>
              <Vela n={n * 2 + i} />
            </View>
          ))}
        </Animated.View>
      )}
    </View>
  );
}

/** «Ninguna» si ninguna obra de la sala las lleva: entonces ni se dibujan. */
export type Velas = 'encendidas' | 'apagadas' | 'ninguna';

interface EsquinasProps {
  x: Valor;
  g: Geometria;
  /** Lo que hay en cada esquina, con su centro en el cero. `n` es cuál de las tres. */
  children: (n: number) => ReactNode;
}

/**
 * Lo que hay entre pared y pared: una columna o, en Retratos, el muro de las ventanas. Con tres basta para toda la sala: la que
 * se va, la que cruza y la que llega. Al acabar cada paso, cada una ocupa el sitio de la anterior.
 */
export function Esquinas({ x, g, children }: EsquinasProps) {
  const { vista, paso, horizonte, paradas } = g;
  return (
    <View style={estilos.fondo}>
      {(['esquinaSale', 'esquinaCruza', 'esquinaLlega'] as const).map((mueve, n) => (
        <Capa
          key={mueve}
          x={x}
          mueve={mueve}
          segun="sala"
          veces={paradas - 1}
          calcular={(v) => {
            'worklet';
            const s = v / vista;
            return { transform: [{ translateX: (n - 0.5 - (s - Math.floor(s))) * paso }] };
          }}
          style={{ position: 'absolute', left: vista / 2, top: 0, width: 0, height: g.alto, transformOrigin: `0px ${horizonte}px` }}
        >
          {children(n)}
        </Capa>
      ))}
    </View>
  );
}

/** Columnas de las esquinas, con sus velas. */
export function Columnas({ velas = 'encendidas', x, g, arriba, alto }: { velas?: Velas; x: Valor; g: Geometria; arriba: number; alto: number }) {
  return (
    <Esquinas x={x} g={g}>
      {(n) => (
        <View style={{ position: 'absolute', left: 0, top: arriba }}>
          <Columna izquierda={0} h={alto} n={n} velas={velas} />
        </View>
      )}
    </Esquinas>
  );
}

/** Polvo suspendido en la luz de los focos. */
export function Polvo({ ancho, alto }: { ancho: number; alto: number }) {
  const quieto = useReducedMotion();
  if (quieto) return null;
  return (
    <View style={estilos.capa}>
      {Array.from({ length: 8 }, (_, i) => {
        const azar = (n: number) => (((Math.sin((i + 1) * 91.7 + n * 47.3) * 43758.5) % 1) + 1) % 1;
        const medida = 1.6 + azar(4) * 2.6;
        return (
          <Animated.View
            key={i}
            style={[
              estilos.mota,
              { left: azar(1) * ancho, top: alto * (0.3 + azar(2) * 0.6), width: medida, height: medida, borderRadius: medida },
              {
                animationName: MOTAS[i % MOTAS.length],
                animationDuration: Math.round(7000 + azar(5) * 8000),
                animationDelay: Math.round(azar(6) * 5000),
                animationIterationCount: 'infinite',
                animationTimingFunction: 'linear',
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  plano: { ...StyleSheet.absoluteFill, overflow: 'hidden', backgroundColor: '#1c0f07' },
  moldura: { position: 'absolute', left: 0, right: 0 },
  sombraCornisa: { position: 'absolute', left: 0, right: 0, height: 34 },
  /** Los casetones empiezan a contarse desde la pared. */
  desdeAbajo: Platform.OS === 'web' ? ({ backgroundPosition: '0 100%' } as ViewStyle) : {},
  sombra: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  capa: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  mota: { position: 'absolute', opacity: 0, backgroundColor: '#ffe9bd' },
});
