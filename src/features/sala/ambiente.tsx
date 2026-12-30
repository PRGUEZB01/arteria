import { PixelRatio, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useReducedMotion } from 'react-native-reanimated';

import { MOTAS } from '@/ui/ambiental';
import { AVANCE, type Geometria } from '@/ui/geometria';
import { AHORRO, Capa } from '@/ui/recorrido';
import { Repetida } from '@/ui/repetida';
import { Textura } from '@/ui/textura';
import { color } from '@/ui/tema';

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

/** El parqué y el techo de casetones, en perspectiva. Se anda por encima del uno y por debajo del otro. */
export function SueloYTecho({ x, g }: { x: Valor; g: Geometria }) {
  const { vista, alto, paso, hondo, lejos, horizonte, paradas } = g;
  const k = vista >= 900 ? 4 / 3 : 1;
  const mitad = AHORRO;
  // Al fondo se ve hasta la pared siguiente; por los lados, lo que cabe en la pantalla a esa distancia más lo que se anda.
  const ancho = (vista * (1 + AVANCE) + paso + 8) / mitad;
  const capa = (techo: boolean) => {
    const [aLaPared, alBorde] = techo ? [g.arriba, horizonte] : [g.abajo, alto - horizonte];
    const fondo = (lejos + hondo - (lejos * aLaPared) / Math.max(alBorde, aLaPared + 1) + 8) / mitad;
    const [w, h] = techo ? [encaja(paso, CASETON[0] * k), encaja(hondo, CASETON[1] * k)] : [encaja(paso, PARQUE[0] * k), encaja(hondo, PARQUE[1] * k)];
    return (
      <Capa
        key={String(techo)}
        x={x}
        mueve={techo ? 'techo' : 'suelo'}
        segun="sala"
        veces={paradas - 1}
        // Sin animaciones ligadas al deslizamiento, solo pasa de lado.
        calcular={(v) => {
          'worklet';
          const f = (v / vista) % 1;
          return {
            transform: [
              { perspective: lejos },
              { translateY: techo ? -aLaPared : aLaPared },
              { rotateX: techo ? '-90deg' : '90deg' },
              { translateX: (0.5 - f) * paso },
              { translateY: techo ? hondo : -hondo },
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

/** Lo que la pared sigue por detrás de la columna de la izquierda, para que al pasar no se vea ningún hueco. */
export const SIGUE = 0.2;

/** La pared de una obra, con su cornisa y su rodapié. Va quieta dentro de lo que se mueve: así todo es un solo dibujo. */
export function Pared({ g }: { g: Geometria }) {
  const { vista, altoPared, paso, techo, alto } = g;
  const izquierda = (vista - paso) / 2;
  const sigue = Math.ceil(paso * SIGUE);
  const altoSuelo = alto - techo - altoPared;
  return (
    <>
      <View style={{ position: 'absolute', left: izquierda - sigue, width: paso + sigue, top: 0, height: altoPared, overflow: 'hidden', backgroundColor: color.pared }}>
        <Repetida fuente={require('@/assets/ambiente/pared.webp')} ancho={LOSA} alto={240} style={StyleSheet.absoluteFill} />
        <View style={[estilos.sombraCornisa, { top: CORNISA }]}>
          <Textura fuente={require('@/assets/ambiente/sombra-cornisa.png')} />
        </View>
        <Repetida fuente={require('@/assets/ambiente/cornisa.webp')} ancho={LOSA} alto={CORNISA} style={[estilos.moldura, { top: 0, height: CORNISA }]} />
        <Repetida fuente={require('@/assets/ambiente/rodapie.webp')} ancho={LOSA} alto={RODAPIE} style={[estilos.moldura, { bottom: 0, height: RODAPIE }]} />
        <View style={[estilos.sombra, { left: sigue, top: CORNISA, bottom: RODAPIE }]}>
          <Textura fuente={require('@/assets/ambiente/sombra-pared.png')} />
        </View>
        {/* La pared anterior le da sombra en el rincón. */}
        <View style={{ position: 'absolute', left: 0, width: sigue + 60, top: 0, bottom: 0, transform: [{ scaleX: -1 }] }}>
          <Textura fuente={require('@/assets/ambiente/rincon.png')} />
        </View>
      </View>
      <View style={{ position: 'absolute', left: izquierda - sigue, width: paso + sigue, top: altoPared, height: altoSuelo * 0.34 }}>
        <Textura fuente={require('@/assets/ambiente/pie-pared.png')} />
      </View>
    </>
  );
}

/** Oscurece la pared cuando está al fondo. Es un color liso, que no gasta memoria. */
export function Penumbra({ x, indice, g }: { x: Valor; indice: number; g: Geometria }) {
  const { vista, paso, altoPared } = g;
  const sigue = Math.ceil(paso * SIGUE);
  return (
    <Capa
      x={x}
      mueve="penumbra"
      segun="parada"
      calcular={(v) => {
        'worklet';
        return { opacity: Math.max(0, Math.min(0.8, (indice - v / vista) * 0.8)) };
      }}
      style={{ position: 'absolute', left: (vista - paso) / 2 - sigue, width: paso + sigue, top: 0, height: altoPared, backgroundColor: '#050b16', pointerEvents: 'none' }}
    />
  );
}

/** Medidas de las piezas que talla `scripts/sala.py`. */
const COLUMNA = { ancho: 116, capitel: 104, basa: 96, reflejo: 34, luz: 330 };
const APLIQUE = { ancho: 132, alto: 170, platillo: 62, brazo: 42 };
/** De la llama al platillo donde se apoya su vela. */
const LLAMA = 66;

/** Columna de nogal con capitel dorado y, casi siempre, un aplique de dos velas. Está quieta: solo se mueve el fuego. */
function Columna({ centro, arriba, alto, velas }: { centro: number; arriba: number; alto: number; velas: boolean }) {
  // Las piezas encajan justas, en puntos enteros de la pantalla: si se pisan o dejan hueco, se ve una raya en la unión.
  const justo = PixelRatio.roundToNearestPixel;
  const h = justo(alto);
  // Altura del platillo donde se apoyan las velas.
  const y = platillo(h);
  const { ancho, capitel, basa, reflejo, luz } = COLUMNA;
  const pieza = (fuente: number, style: ViewStyle) => (
    <View style={[{ position: 'absolute', left: 0, width: ancho }, style]}>
      <Textura fuente={fuente} />
    </View>
  );
  return (
    <View style={{ position: 'absolute', left: Math.round(centro - ancho / 2), top: arriba, width: ancho, height: h + reflejo }}>
      {pieza(require('@/assets/ambiente/columna-fuste.webp'), { top: justo(capitel), height: h + reflejo - justo(capitel) - justo(basa + reflejo) })}
      {pieza(require('@/assets/ambiente/columna-capitel.webp'), { top: 0, height: justo(capitel) })}
      {pieza(require('@/assets/ambiente/columna-basa.webp'), { top: h + reflejo - justo(basa + reflejo), height: justo(basa + reflejo) })}
      {velas && (
        <>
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
        </>
      )}
    </View>
  );
}
const platillo = (h: number) => Math.round(PixelRatio.roundToNearestPixel(h) * 0.43);

interface ColumnasProps {
  g: Geometria;
  /** Con luz propia en la obra, las velas sobran. */
  velas: boolean;
  /** El fuego solo se dibuja en las obras que se pueden llegar a ver. */
  fuego: boolean;
}

/** Las dos columnas de una pared: la de la izquierda asoma al llegar, y la de la derecha pasa por delante al irse. */
export function Columnas({ g, velas, fuego }: ColumnasProps) {
  const { vista, paso, alto, techo, altoPared } = g;
  const altoSala = alto - techo;
  const [arriba, h] = [-10, altoSala + 10 - (altoSala - altoPared) * 0.34];
  const centros = [vista / 2 - paso / 2, vista / 2 + paso / 2];
  const y = arriba + platillo(h);
  return (
    <>
      {centros.map((centro) => (
        <Columna key={centro} centro={centro} arriba={arriba} alto={h} velas={velas} />
      ))}
      {/* Las llamas, al final y juntas: así el navegador no parte en trozos el resto del dibujo. */}
      {velas &&
        fuego &&
        centros.flatMap((centro, c) =>
          // En el móvil, de la columna de la izquierda solo llega a verse la vela de dentro.
          (c || vista >= 900 ? [-1, 1] : [1]).map((lado, i) => (
            <View key={`${c}${lado}`} style={{ position: 'absolute', left: Math.round(centro) + lado * APLIQUE.brazo, top: y }}>
              <Vela n={c * 2 + i} />
            </View>
          )),
        )}
    </>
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
  moldura: { position: 'absolute', left: 0, right: 0 },
  sombraCornisa: { position: 'absolute', left: 0, right: 0, height: 34 },
  /** Los casetones empiezan a contarse desde la pared. */
  desdeAbajo: Platform.OS === 'web' ? ({ backgroundPosition: '0 100%' } as ViewStyle) : {},
  sombra: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  capa: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  mota: { position: 'absolute', opacity: 0, backgroundColor: '#ffe9bd' },
});
