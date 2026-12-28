import { Image, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { caer, LLUVIA, useAmbiental } from '@/ui/ambiental';
import { useIdentificador } from '@/ui/identificador';
import { Capa } from '@/ui/recorrido';
import { color } from '@/ui/tema';

import type { Colocacion } from './medidas';

/** Salas con una ventana a cada lado de la obra. Para ponerlas en otra, basta con añadirla aquí. */
const CON_VENTANAS = ['retratos'];
export const tieneVentanas = (sala: string) => CON_VENTANAS.includes(sala);

/** Ancho libre, a cada lado, a partir del que la ventana cabe de frente. Con menos va en la pared lateral, en ángulo. */
const DE_FRENTE = 150;
/** Mitad de la pilastra que separa dos obras cuando las ventanas van en ángulo. */
const PILASTRA = 7;
/** Aire entre el marco del cuadro y la pared lateral. */
const AIRE = 5;
const ANGULO = 58;
const LEJANIA = 460;

export interface MedidasVentana {
  /** Espacio entre el borde de la sala y la obra más ancha. */
  lado: number;
  ancho: number;
  alto: number;
  arriba: number;
  /** Pared lateral en la que va la ventana, o nada si va de frente. */
  pared: { ancho: number; escala: number } | null;
}

/** Todas las ventanas de una sala son iguales, así que se miden con la obra que menos sitio deja. */
export function medirVentanas(sitios: Colocacion[], vista: number, altoPared: number): MedidasVentana {
  const lado = Math.floor(Math.min(...sitios.map((s) => vista / 2 - s.ocupa)));
  const rad = (ANGULO * Math.PI) / 180;
  if (lado >= DE_FRENTE) {
    const alto = Math.round(Math.min(altoPared * 0.7, lado * 0.62 * 2.3, 640));
    return { lado, ancho: Math.round(Math.min(lado * 0.62, alto / 2)), alto, arriba: Math.round(altoPared * 0.47 - alto / 2), pared: null };
  }
  // Se mete un poco bajo la pilastra para que no quede ninguna rendija.
  const visto = lado - AIRE - PILASTRA + 2;
  // Lo que tiene que medir la pared para que, girada, ocupe justo el hueco.
  const ancho = (visto * LEJANIA) / (LEJANIA * Math.cos(rad) + visto * Math.sin(rad));
  const alto = Math.round(altoPared * (altoPared < 330 ? 0.74 : 0.62));
  return {
    lado: lado - AIRE,
    ancho: Math.round(ancho * 0.9),
    alto,
    arriba: Math.round((altoPared - alto) * 0.44),
    pared: { ancho, escala: LEJANIA / (LEJANIA - ancho * Math.sin(rad)) },
  };
}

/**
 * Rayas de lluvia que encajan consigo mismas cada `LLUVIA.trozo`, para que caigan sin fin. El dibujo mide lo que la
 * ventana y poco más: uno grande para todas llenaba la memoria del móvil y la sala parpadeaba en negro.
 */
const rayas = (ancho: number, veces: number, cada: number, semilla: number, largo: number) =>
  Array.from({ length: Math.ceil(ancho / cada) }, (_, i) => {
    const azar = (n: number) => (((Math.sin((i + 1) * 57.3 + n * 31.7 + semilla) * 43758.5) % 1) + 1) % 1;
    const x = azar(1) * ancho;
    const y = azar(2) * LLUVIA.trozo;
    const l = largo * (0.55 + azar(3) * 0.9);
    const dx = ((-LLUVIA.viento * l) / LLUVIA.trozo).toFixed(1);
    return Array.from(
      { length: veces },
      (__, v) => `M${(x - v * LLUVIA.viento).toFixed(1)} ${(y + v * LLUVIA.trozo).toFixed(1)}l${dx} ${l.toFixed(1)}`,
    ).join('');
  }).join('');

function Cortina({ ancho, alto, cerca }: { ancho: number; alto: number; cerca?: boolean }) {
  const cae = useAmbiental(cerca ? 'lluviaCerca' : 'lluviaLejos');
  const veces = Math.ceil(alto / LLUVIA.trozo) + 1;
  const w = ancho + LLUVIA.viento * veces;
  const [fina, gruesa] = cerca
    ? [rayas(w, veces, 26, 21, 40), rayas(w, veces, 48, 34, 58)]
    : [rayas(w, veces, 11, 3, 17), rayas(w, veces, 15, 8, 24)];
  return (
    <Animated.View style={[estilos.cortina, cae]}>
      <Svg width={w} height={LLUVIA.trozo * veces}>
        <Path d={fina} stroke="#cfe0f7" strokeWidth={cerca ? 0.9 : 0.6} strokeOpacity={cerca ? 0.34 : 0.3} strokeLinecap="round" />
        <Path d={gruesa} stroke="#e6f0ff" strokeWidth={cerca ? 1.3 : 0.8} strokeOpacity={cerca ? 0.4 : 0.36} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** Gotas que resbalan por el cristal: dónde, cada cuánto y con qué retraso. */
const REGUEROS = [
  { x: 0.22, dura: 9400, espera: 400 },
  { x: 0.86, dura: 10800, espera: 7200 },
];

function Reguero({ x, dura, espera, ancho, alto }: { x: number; dura: number; espera: number; ancho: number; alto: number }) {
  const id = useIdentificador();
  const quieta = !useAmbiental('lluviaLejos');
  if (quieta) return null;
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: ancho * x, top: -46, opacity: 0 },
        { ...caer(alto + 46), animationDuration: dura, animationDelay: espera },
      ]}>
      <Svg width={5} height={46}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#d9e8ff" stopOpacity={0} />
            <Stop offset="1" stopColor="#d9e8ff" stopOpacity={0.5} />
          </LinearGradient>
        </Defs>
        <Rect x={1.7} y={0} width={1.6} height={40} fill={`url(#${id})`} />
        <Path d="M2.5 36C4 39 4.6 40.6 4.4 42.6C4.2 44.6 3.4 45.4 2.5 45.4C1.6 45.4 0.8 44.6 0.6 42.6C0.4 40.6 1 39 2.5 36Z" fill="#e6f0ff" fillOpacity={0.78} />
      </Svg>
    </Animated.View>
  );
}

/** Ventana de medio punto, de nogal con filetes dorados. Al otro lado llueve sobre un jardín. */
function Ventana({ ancho, alto, espejo }: { ancho: number; alto: number; espejo?: boolean }) {
  const id = useIdentificador();
  const g = Math.round(Math.min(15, Math.max(6, ancho * 0.075)));
  const w = ancho - g * 2;
  const h = alto - g * 2;
  const r = w / 2;
  // Vista en ángulo es muy estrecha: sin el barrote del centro se ve mucha más lluvia.
  const estrecha = ancho < 110;
  const filas = estrecha ? 3 : Math.max(2, Math.round((h - r) / (w * 0.72)));
  const paso = (h - r) / filas;
  const hueco = `M${g} ${g + h}V${g + r}A${r} ${r} 0 0 1 ${g + w} ${g + r}V${g + h}Z`;
  const barra = Math.max(2.4, g * 0.34);
  const travesanos = Array.from({ length: filas }, (_, i) => `M${g} ${g + r + i * paso}H${g + w}`).join('');
  const rayo = (a: number) => `M${ancho / 2} ${g + r}L${ancho / 2 + Math.cos(a) * r} ${g + r - Math.sin(a) * r}`;
  const palillos = travesanos + (estrecha ? '' : `M${ancho / 2} ${g}V${g + h}${rayo(Math.PI / 4)}${rayo((Math.PI * 3) / 4)}`);
  return (
    <View style={{ width: ancho, height: alto }}>
      <View style={{ position: 'absolute', left: g, top: g, width: w, height: h, overflow: 'hidden', backgroundColor: '#24354d' }}>
        <Image
          source={require('@/assets/ambiente/cristal.jpg')}
          resizeMode="cover"
          style={[estilos.cristal, espejo && { transform: [{ scaleX: -1 }] }]}
          accessible={false}
        />
        <Cortina ancho={w} alto={h} />
        <Cortina ancho={w} alto={h} cerca />
        {REGUEROS.map((q) => (
          <Reguero key={q.x} dura={q.dura} espera={q.espera + (espejo ? 5200 : 0)} x={espejo ? 0.92 - q.x : q.x} ancho={w} alto={h} />
        ))}
      </View>
      <Svg width={ancho} height={alto + 8} style={estilos.arriba}>
        <Defs>
          <LinearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#6d4427" />
            <Stop offset="0.12" stopColor="#4a2b17" />
            <Stop offset="0.88" stopColor="#5a371f" />
            <Stop offset="1" stopColor="#2a170c" />
          </LinearGradient>
          <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#050a13" stopOpacity={0.7} />
            <Stop offset="0.3" stopColor="#050a13" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={hueco} fill={`url(#${id}s)`} />
        <Path d={palillos} stroke="#1c0f07" strokeWidth={barra + 1.4} fill="none" />
        <Path d={palillos} stroke="#5d3920" strokeWidth={barra - 0.4} fill="none" />
        <Path d={`M0 0H${ancho}V${alto}H0Z${hueco}`} fillRule="evenodd" fill={`url(#${id}m)`} />
        <Path d={hueco} stroke="#120804" strokeWidth={2.6} fill="none" />
        <Path d={hueco} stroke={color.oro} strokeWidth={1.1} fill="none" />
        <Rect x={0.6} y={0.6} width={ancho - 1.2} height={alto - 1.2} stroke={color.oroOscuro} strokeWidth={1.2} fill="none" />
        {!estrecha && (
          <>
            <Rect x={g * 0.42} y={g * 0.42} width={ancho - g * 0.84} height={alto - g * 0.84} stroke="#1c0f07" strokeOpacity={0.6} strokeWidth={1} fill="none" />
            {/* Clave del arco y rosetas de las esquinas. */}
            <Path
              d={`M${ancho / 2 - 9} 1H${ancho / 2 + 9}L${ancho / 2 + 6} ${g + 9}H${ancho / 2 - 6}Z`}
              fill={color.oro}
              stroke={color.bronce}
              strokeWidth={1}
            />
            {[g + r * 0.17, ancho - g - r * 0.17].map((cx) => (
              <Path
                key={cx}
                d={`M${cx} ${g + r * 0.17 - 7}L${cx + 7} ${g + r * 0.17}L${cx} ${g + r * 0.17 + 7}L${cx - 7} ${g + r * 0.17}Z`}
                fill={color.oro}
                stroke={color.bronce}
                strokeWidth={1}
              />
            ))}
          </>
        )}
        <Path d={`M0 ${alto - 4}H${ancho}V${alto + 8}H0Z`} fill="#6d4427" />
        <Rect x={0} y={alto - 4} width={ancho} height={1.6} fill={color.oro} />
        <Rect x={0} y={alto + 5} width={ancho} height={3} fill="#1c0f07" />
      </Svg>
    </View>
  );
}

/** Pared lateral con su cornisa y su rodapié, vista en ángulo. */
function ParedLateral({ m, altoPared, derecha }: { m: MedidasVentana; altoPared: number; derecha?: boolean }) {
  const id = useIdentificador();
  const { ancho } = m.pared!;
  return (
    <View
      style={{
        position: 'absolute',
        [derecha ? 'right' : 'left']: m.lado - ancho,
        top: 0,
        width: ancho,
        height: altoPared,
        backgroundColor: '#0d1a2e',
        transformOrigin: derecha ? 'left center' : 'right center',
        transform: [{ perspective: LEJANIA }, { rotateY: `${derecha ? -ANGULO : ANGULO}deg` }],
      }}>
      <Svg width={ancho} height={altoPared} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1={derecha ? '0' : '1'} y1="0" x2={derecha ? '1' : '0'} y2="0">
            <Stop offset="0" stopColor="#040912" stopOpacity={0.9} />
            <Stop offset="0.2" stopColor="#1b3152" stopOpacity={0.75} />
            <Stop offset="1" stopColor="#0a1424" stopOpacity={0.9} />
          </LinearGradient>
        </Defs>
        <Rect width={ancho} height={altoPared} fill={`url(#${id})`} />
        <Rect width={ancho} height={7} fill="#4a2b17" />
        <Rect width={ancho} height={1} fill={color.oro} />
        <Rect y={altoPared - 7} width={ancho} height={7} fill={color.nogal} />
        <Rect y={altoPared - 8} width={ancho} height={1.6} fill="#8a5c36" />
      </Svg>
      <View style={{ position: 'absolute', left: (ancho - m.ancho) / 2, top: m.arriba }}>
        <Ventana ancho={m.ancho} alto={m.alto} espejo={derecha} />
      </View>
    </View>
  );
}

/** Pilastra entre dos obras, en la arista donde se juntan dos paredes laterales. */
function Pilastra({ x, altoPared, escala }: { x: number; altoPared: number; escala: number }) {
  const id = useIdentificador();
  const h = Math.ceil(altoPared * escala) + 4;
  const w = PILASTRA * 2;
  return (
    <Svg width={w} height={h} style={{ position: 'absolute', left: x - PILASTRA, top: (altoPared - h) / 2 }}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#1c0f07" />
          <Stop offset="0.3" stopColor="#6d4427" />
          <Stop offset="0.7" stopColor="#5d3920" />
          <Stop offset="1" stopColor="#1c0f07" />
        </LinearGradient>
      </Defs>
      <Rect width={w} height={h} fill={`url(#${id})`} />
      <Rect x={PILASTRA - 0.9} width={1.8} height={h} fill="#120804" fillOpacity={0.55} />
      <Rect y={9} width={w} height={2} fill={color.oro} />
      <Rect y={h - 14} width={w} height={2} fill={color.oro} />
    </Svg>
  );
}

/** Ventana de frente, con su resplandor en la pared y en el suelo. */
function DeFrente({ m, altoPared, altoSala, derecha }: { m: MedidasVentana; altoPared: number; altoSala: number; derecha?: boolean }) {
  const id = useIdentificador();
  const suelo = altoSala - altoPared;
  const vuelo = m.ancho * 0.34;
  const w = m.ancho + vuelo * 2;
  return (
    <View style={{ position: 'absolute', [derecha ? 'right' : 'left']: Math.round((m.lado - m.ancho) * 0.52), top: m.arriba, width: m.ancho }}>
      <View style={{ boxShadow: '0px 0px 70px 6px rgba(126, 166, 214, 0.26)' }}>
        <Ventana ancho={m.ancho} alto={m.alto} espejo={derecha} />
      </View>
      <Svg width={w} height={suelo * 0.8} style={{ position: 'absolute', left: -vuelo, top: altoPared - m.arriba + 8 }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#a9c8ee" stopOpacity={0.13} />
            <Stop offset="1" stopColor="#a9c8ee" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        {[0, 1].map((k) => {
          const [a, b] = [vuelo + 14 + (k * m.ancho) / 2, vuelo + (k * m.ancho) / 2 + m.ancho / 2 - 14];
          const abre = (x: number) => (x - w / 2) * 1.55 + w / 2;
          return <Path key={k} d={`M${a} 0H${b}L${abre(b)} ${suelo * 0.8}H${abre(a)}Z`} fill={`url(#${id})`} />;
        })}
      </Svg>
    </View>
  );
}

interface Props {
  x: SharedValue<number>;
  m: MedidasVentana;
  vista: number;
  altoPared: number;
  altoSala: number;
  arriba: number;
  paradas: number;
}

/**
 * Las ventanas de la sala, una a cada lado de cada obra. Son todas iguales, así que con las de dos paradas basta para
 * toda la sala: al pasar de obra vuelven a su sitio, como las columnas.
 */
export function Ventanas({ x, m, vista, altoPared, altoSala, arriba, paradas }: Props) {
  return (
    <Capa
      x={x}
      mueve="columnas"
      segun="sala"
      veces={paradas - 1}
      calcular={(v) => {
        'worklet';
        return { transform: [{ translateX: -(v % vista) }] };
      }}
      style={{ position: 'absolute', left: 0, top: arriba, width: vista, height: altoSala, pointerEvents: 'none' }}>
      {[0, 1].map((k) => (
        <View key={k} style={{ position: 'absolute', left: k * vista, top: 0, width: vista, height: altoSala }}>
          {[false, true].map((derecha) =>
            m.pared ? (
              <ParedLateral key={String(derecha)} m={m} altoPared={altoPared} derecha={derecha} />
            ) : (
              <DeFrente key={String(derecha)} m={m} altoPared={altoPared} altoSala={altoSala} derecha={derecha} />
            ),
          )}
        </View>
      ))}
      {m.pared && [0, 1, 2].map((k) => <Pilastra key={k} x={k * vista} altoPared={altoPared} escala={m.pared!.escala} />)}
    </Capa>
  );
}

const estilos = StyleSheet.create({
  arriba: { position: 'absolute', left: 0, top: 0 },
  cristal: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  cortina: { position: 'absolute', left: 0, top: 0 },
});
