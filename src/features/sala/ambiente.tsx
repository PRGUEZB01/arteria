import { PixelRatio, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useReducedMotion } from 'react-native-reanimated';

import { MOTAS } from '@/ui/ambiental';
import { Capa } from '@/ui/recorrido';
import { Repetida } from '@/ui/repetida';
import { Textura } from '@/ui/textura';
import { color } from '@/ui/tema';

import { Vela } from './vela';

type Valor = SharedValue<number>;

const LOSA = 160;
const TARIMA = 720;
const CORNISA = 26;
const RODAPIE = 28;
/** Cada columna en su propia capa, del tamaño justo: juntas formaban una tan grande como la pantalla. */
const SUELTA = Platform.OS === 'web' ? ({ willChange: 'transform' } as ViewStyle) : null;

interface Plano {
  x: Valor;
  ancho: number;
  alto: number;
  /** Lo que se recorre de punta a punta de la sala. */
  largoSala: number;
}

/** Pared del fondo, con su cornisa y su rodapié. Se mueve más despacio que las obras. */
export function ParedFondo({ x, ancho, alto, largoSala }: Plano) {
  return (
    <View style={{ width: ancho, height: alto, overflow: 'hidden', backgroundColor: color.pared }}>
      <Capa
        x={x}
        mueve="pared"
        segun="sala"
        veces={(largoSala * 0.45) / LOSA}
        calcular={(v) => {
          'worklet';
          return { transform: [{ translateX: -((v * 0.45) % LOSA) }] };
        }}
        style={{ width: ancho + LOSA, height: alto }}
      >
        <Repetida fuente={require('@/assets/ambiente/pared.webp')} ancho={LOSA} alto={240} style={StyleSheet.absoluteFill} />
        <View style={[estilos.sombraCornisa, { top: CORNISA }]}>
          <Textura fuente={require('@/assets/ambiente/sombra-cornisa.png')} />
        </View>
        <Repetida fuente={require('@/assets/ambiente/cornisa.webp')} ancho={LOSA} alto={CORNISA} style={[estilos.moldura, { top: 0, height: CORNISA }]} />
        <Repetida fuente={require('@/assets/ambiente/rodapie.webp')} ancho={LOSA} alto={RODAPIE} style={[estilos.moldura, { bottom: 0, height: RODAPIE }]} />
      </Capa>
      <View style={[estilos.sombra, { top: CORNISA, bottom: RODAPIE }]}>
        <Textura fuente={require('@/assets/ambiente/sombra-pared.png')} />
      </View>
    </View>
  );
}

/** Parqué o techo de casetones en perspectiva real: un plano tumbado que se desliza con la sala. */
export function Tarima({ x, ancho, alto, largoSala, techo }: Plano & { techo?: boolean }) {
  // Solo se dibuja la parte del plano que llega a verse. Con uno mayor, el móvil se quedaba sin memoria.
  const largo = ancho + TARIMA + 40;
  const fondo = Math.ceil((420 * alto) / (420 * 0.438 + alto * 0.899)) + 12;
  const grados = techo ? '-64deg' : '64deg';
  return (
    <View style={{ width: ancho, height: alto, overflow: 'hidden', backgroundColor: '#1c0f07' }}>
      <Capa
        x={x}
        mueve={techo ? 'techo' : 'suelo'}
        segun="sala"
        veces={(largoSala * 0.9) / TARIMA}
        calcular={(v) => {
          'worklet';
          return { transform: [{ perspective: 420 }, { rotateX: grados }, { translateX: TARIMA / 2 - ((v * 0.9) % TARIMA) }] };
        }}
        style={[
          { position: 'absolute', left: (ancho - largo) / 2, width: largo, height: fondo, transformOrigin: techo ? 'bottom' : 'top' },
          techo ? { bottom: 0 } : { top: 0 },
        ]}
      >
        {techo ? (
          <Repetida fuente={require('@/assets/ambiente/techo.webp')} ancho={TARIMA} alto={144} style={[StyleSheet.absoluteFill, estilos.desdeAbajo]} />
        ) : (
          <Repetida fuente={require('@/assets/ambiente/suelo.webp')} ancho={TARIMA} alto={256} style={StyleSheet.absoluteFill} />
        )}
      </Capa>
      <View style={estilos.sombra}>
        <Textura fuente={techo ? require('@/assets/ambiente/sombra-techo.png') : require('@/assets/ambiente/sombra-suelo.png')} />
      </View>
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

interface ColumnasProps {
  velas?: Velas;
  x: Valor;
  vista: number;
  arriba: number;
  alto: number;
  paradas: number;
  ordenador?: boolean;
}

/** Columnas en primer plano, una entre cada dos obras. Pasan por delante, un poco más deprisa. */
export function Columnas({ velas = 'encendidas', x, vista, arriba, alto, paradas, ordenador }: ColumnasProps) {
  // Tres columnas bastan para toda la sala: al salir una por la izquierda, vuelve a entrar por la derecha.
  // En reposo asoma media por cada borde. En una pantalla ancha y baja no caben junto a la cartela, salvo en el ordenador.
  const paso = ordenador ? vista + 44 : vista * 1.13;
  return (
    <Capa
      x={x}
      mueve="columnas"
      segun="sala"
      veces={paradas - 1}
      calcular={(v) => {
        'worklet';
        return { transform: [{ translateX: -(((v * paso) / vista) % paso) }] };
      }}
      style={{ position: 'absolute', left: 0, top: arriba, width: paso, height: alto }}
    >
      {[-0.5, 0.5, 1.5].map((k, n) => (
        <Columna key={k} izquierda={vista / 2 + k * paso} h={alto} n={n} velas={velas} />
      ))}
    </Capa>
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
  moldura: { position: 'absolute', left: 0, right: 0 },
  sombraCornisa: { position: 'absolute', left: 0, right: 0, height: 34 },
  /** Los casetones empiezan a contarse desde la pared. */
  desdeAbajo: Platform.OS === 'web' ? ({ backgroundPosition: '0 100%' } as ViewStyle) : {},
  sombra: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  capa: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  mota: { position: 'absolute', opacity: 0, backgroundColor: '#ffe9bd' },
});
