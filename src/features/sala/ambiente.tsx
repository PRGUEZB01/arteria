import type { ReactNode } from 'react';
import { PixelRatio, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useReducedMotion } from 'react-native-reanimated';

import { MOTAS } from '@/ui/ambiental';
import type { Geometria } from '@/ui/geometria';
import { AHORRO, Capa } from '@/ui/recorrido';
import { Repetida } from '@/ui/repetida';
import { Textura } from '@/ui/textura';
import { color } from '@/ui/tema';

import { COLUMNA_TUMBADA } from './medidas';
import { Vela } from './vela';

type Valor = SharedValue<number>;

const LOSA = 160;
const CORNISA = 26;
const RODAPIE = 28;
/** Lo que mide en el suelo el dibujo del parqué, y en el techo cada casetón. En una pantalla ancha, un tercio más. */
const PARQUE = [540, 192];
const CASETON = [67.5, 54];
/** Un número entero de dibujos en `largo`, lo más parecido posible a `medida`. */
const encaja = (largo: number, medida: number) => largo / Math.max(1, Math.round(largo / medida));

/** El parqué y el techo de casetones, en perspectiva. */
export function SueloYTecho({ x, g }: { x: Valor; g: Geometria }) {
  const { vista, alto, lejos, horizonte, paradas } = g;
  const k = vista >= 900 ? 4 / 3 : 1;
  const mitad = AHORRO;
  const ancho = (vista * 2 + 8) / mitad;
  const capa = (techo: boolean) => {
    const [aLaPared, alBorde] = techo ? [g.arriba, horizonte] : [g.abajo, alto - horizonte];
    const fondo = (lejos - (lejos * aLaPared) / Math.max(alBorde, aLaPared + 1) + 8) / mitad;
    const [ideal, alta] = techo ? CASETON : PARQUE;
    const w = encaja(vista, ideal * k);
    const h = (w * alta) / ideal;
    return (
      <Capa
        key={String(techo)}
        x={x}
        mueve={techo ? 'techo' : 'suelo'}
        segun="sala"
        veces={paradas - 1}
        calcular={(v) => {
          'worklet';
          const f = (v / vista) % 1;
          return {
            transform: [
              { perspective: lejos },
              { translateY: techo ? -aLaPared : aLaPared },
              { rotateX: techo ? '-90deg' : '90deg' },
              { translateX: (0.5 - f) * vista },
              { scale: mitad },
            ],
          };
        }}
        style={{ position: 'absolute', left: (vista - ancho) / 2, width: ancho, top: techo ? horizonte - fondo : horizonte, height: fondo, transformOrigin: techo ? 'bottom' : 'top' }}
      >
        {techo ? (
          <Repetida fuente={require('@/assets/ambiente/techo.webp')} ancho={(w * 8) / mitad} alto={(h * 2) / mitad} style={[StyleSheet.absoluteFill, estilos.desdeAbajo]} />
        ) : (
          <Repetida fuente={require('@/assets/ambiente/suelo.webp')} ancho={w / mitad} alto={h / mitad} style={StyleSheet.absoluteFill} />
        )}
      </Capa>
    );
  };
  return (
    <View style={[estilos.fondo, { overflow: 'hidden' }]}>
      {capa(false)}
      {capa(true)}
      {/* La penumbra de cerca no se mueve: es la que hay alrededor de quien mira. */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: (alto - g.techo - g.altoPared) * 0.8 }}>
        <Textura fuente={require('@/assets/ambiente/cerca-suelo.png')} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: g.techo }}>
        <Textura fuente={require('@/assets/ambiente/sombra-techo.png')} />
      </View>
    </View>
  );
}

/** Con el móvil en horizontal, del suelo solo se ve el filo. */
export const FiloDeSuelo = ({ alto }: { alto: number }) => <View style={[estilos.franja, { height: alto }]} />;

/** La pared de una obra, con su cornisa y su rodapié. */
export function Pared({ g }: { g: Geometria }) {
  const { vista, altoPared, techo, alto } = g;
  return (
    <>
      {/* Un punto de más: en la unión con la siguiente no debe quedar una raya. */}
      <View style={{ position: 'absolute', left: 0, width: vista + 1, top: 0, height: altoPared, overflow: 'hidden', backgroundColor: color.pared }}>
        <Repetida fuente={require('@/assets/ambiente/pared.webp')} ancho={encaja(vista, LOSA)} alto={240} style={StyleSheet.absoluteFill} />
        <View style={[estilos.sombraCornisa, { top: CORNISA }]}>
          <Textura fuente={require('@/assets/ambiente/sombra-cornisa.png')} />
        </View>
        <Repetida fuente={require('@/assets/ambiente/cornisa.webp')} ancho={encaja(vista, LOSA)} alto={CORNISA} style={[estilos.moldura, { top: 0, height: CORNISA }]} />
        <Repetida fuente={require('@/assets/ambiente/rodapie.webp')} ancho={encaja(vista, LOSA)} alto={RODAPIE} style={[estilos.moldura, { bottom: 0, height: RODAPIE }]} />
        <View style={[estilos.sombra, { top: CORNISA, bottom: RODAPIE }]}>
          <Textura fuente={require('@/assets/ambiente/sombra-pared.png')} />
        </View>
      </View>
      <View style={{ position: 'absolute', left: 0, width: vista + 1, top: altoPared, height: (alto - techo - altoPared) * 0.34 }}>
        <Textura fuente={require('@/assets/ambiente/pie-pared.png')} />
      </View>
    </>
  );
}

/** Medidas de las piezas que talla `scripts/sala.py`. */
const COLUMNA = { ancho: 116, capitel: 104, basa: 96, reflejo: 34, luz: 330 };
const APLIQUE = { ancho: 132, alto: 170, platillo: 62, brazo: 42 };
/** De la llama al platillo donde se apoya su vela. */
const LLAMA = 66;

/** `apagadas` las esconde poco a poco, en la sala que tiene obras con velas y obras sin ellas. */
export type Velas = 'encendidas' | 'apagadas' | 'ninguna';

interface ColumnaProps {
  g: Geometria;
  /** Dónde cae su centro. */
  centro: number;
  velas: Velas;
  /** El fuego solo se dibuja en las que se pueden llegar a ver. */
  fuego: boolean;
  /** Envuelve las velas, para que se vayan apagando al pasar. */
  capa?: (velas: ReactNode) => ReactNode;
}

/** Dónde se apoya una columna: algo por delante de la pared, lo que le toca por pasar más deprisa que ella. */
export const pieColumna = ({ arriba, abajo, altoPared, paso, vista }: Geometria) => Math.max(altoPared + 20, arriba + (abajo * paso) / vista);

/** Columna de nogal con capitel dorado y, casi siempre, un aplique de dos velas. Está quieta: solo se mueve el fuego. */
export function Columna({ g, centro, velas, fuego, capa = (c) => c }: ColumnaProps) {
  // Las piezas encajan justas, en puntos enteros de la pantalla: si se pisan o dejan hueco, se ve una raya en la unión.
  const justo = PixelRatio.roundToNearestPixel;
  const arriba = -10;
  const h = justo(pieColumna(g) - arriba);
  // Altura del platillo donde se apoyan las velas.
  const y = Math.round(h * 0.45);
  const { ancho, capitel, basa, reflejo, luz } = COLUMNA;
  const pieza = (fuente: number, style: ViewStyle) => (
    <View style={[{ position: 'absolute', left: 0, width: ancho }, style]}>
      <Textura fuente={fuente} />
    </View>
  );
  return (
    <View style={{ position: 'absolute', left: Math.round(centro - ancho / 2), top: arriba, width: ancho, height: h + reflejo, pointerEvents: 'none' }}>
      {pieza(require('@/assets/ambiente/columna-fuste.webp'), { top: justo(capitel), height: h + reflejo - justo(capitel) - justo(basa + reflejo) })}
      {pieza(require('@/assets/ambiente/columna-capitel.webp'), { top: 0, height: justo(capitel) })}
      {pieza(require('@/assets/ambiente/columna-basa.webp'), { top: h + reflejo - justo(basa + reflejo), height: justo(basa + reflejo) })}
      {velas !== 'ninguna' && capa(
        <View style={[StyleSheet.absoluteFill, estilos.velas, { opacity: velas === 'encendidas' ? 1 : 0 }]}>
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
          {fuego &&
            [-1, 1].map((lado, i) => (
              <View key={lado} style={{ position: 'absolute', left: ancho / 2 + lado * APLIQUE.brazo, top: y }}>
                <Vela n={i} />
              </View>
            ))}
        </View>,
      )}
    </View>
  );
}

/** Con el móvil en horizontal, la columna es algo más pequeña y va pegada a la pared. */
export function ColumnaTumbada({ g, centro, ...resto }: ColumnaProps) {
  const { escala } = COLUMNA_TUMBADA;
  const suya = { ...g, arriba: 0, abajo: 0, altoPared: (g.altoPared + 4) / escala - 20 };
  return (
    <View style={{ position: 'absolute', left: centro - (COLUMNA.ancho / 2) * escala, top: 0, width: COLUMNA.ancho, height: 10, transform: [{ scale: escala }], transformOrigin: '0 0', pointerEvents: 'none' }}>
      <Columna g={suya} centro={COLUMNA.ancho / 2} {...resto} />
    </View>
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
  franja: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#3a1f10', pointerEvents: 'none' },
  velas: Platform.OS === 'web' ? ({ transition: 'opacity .5s' } as ViewStyle) : {},
  moldura: { position: 'absolute', left: 0, right: 0 },
  sombraCornisa: { position: 'absolute', left: 0, right: 0, height: 34 },
  /** Los casetones empiezan a contarse desde la pared. */
  desdeAbajo: Platform.OS === 'web' ? ({ backgroundPosition: '0 100%' } as ViewStyle) : {},
  sombra: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  capa: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  mota: { position: 'absolute', opacity: 0, backgroundColor: '#ffe9bd' },
});
