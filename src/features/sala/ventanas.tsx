import { Image, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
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
/**
 * La cornisa y el rodapié de la pared del fondo siguen por las laterales: dónde empieza y acaba cada moldura y su tono
 * medio, sacados de los dibujos de `scripts/sala.py`.
 */
const CORNISA: [number, number, string][] = [
  [0, 3, '#7c4d27'],
  [3, 5, '#33190b'],
  [5, 7, '#cba45c'],
  [7, 14.2, '#2a1509'],
  [14.2, 15.8, '#b08c4b'],
  [15.8, 23.2, '#5f4111'],
  [23.2, 25, '#cca75c'],
  [25, 26, '#3a1f0e'],
];
const RODAPIE: [number, number, string][] = [
  [0, 2, '#885a34'],
  [2, 3, '#321603'],
  [3, 5, '#d2b674'],
  [5, 6.2, '#4a2a0c'],
  [6.2, 10, '#8c5a30'],
  [10, 22, '#744724'],
  [22, 23.2, '#351b0e'],
  [23.2, 26.4, '#8f5d32'],
  [26.4, 28, '#3f220f'],
];
const ANGULO = 58;
const LEJANIA = 460;
const SENO = Math.sin((ANGULO * Math.PI) / 180);
const COSENO = Math.cos((ANGULO * Math.PI) / 180);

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
  if (lado >= DE_FRENTE) {
    const cabe = lado * (sitios[0].amplia ? 0.7 : 0.62);
    const alto = Math.round(Math.min(altoPared * 0.7, cabe * 2.3, 640));
    return { lado, ancho: Math.round(Math.min(cabe, alto / 2)), alto, arriba: Math.round(altoPared * 0.47 - alto / 2), pared: null };
  }
  // Se mete un poco bajo la pilastra para que no quede ninguna rendija.
  const visto = lado - AIRE - PILASTRA + 2;
  // Lo que tiene que medir la pared para que, girada, ocupe justo el hueco.
  const ancho = (visto * LEJANIA) / (LEJANIA * COSENO + visto * SENO);
  const alto = Math.round(altoPared * (altoPared < 330 ? 0.74 : 0.62));
  return {
    lado: lado - AIRE,
    ancho: Math.round(ancho * 0.9),
    alto,
    arriba: Math.round((altoPared - alto) * 0.44),
    pared: { ancho, escala: LEJANIA / (LEJANIA - ancho * SENO) },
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
    return Array.from({ length: veces }, (__, v) => `M${(x - v * LLUVIA.viento).toFixed(1)} ${(y + v * LLUVIA.trozo).toFixed(1)}l${dx} ${l.toFixed(1)}`).join(
      '',
    );
  }).join('');

type Lluvia = 'lejos' | 'cerca' | 'junta';

function Cortina({ ancho, alto, lluvia }: { ancho: number; alto: number; lluvia: Lluvia }) {
  const cae = useAmbiental(lluvia === 'lejos' ? 'lluviaLejos' : lluvia === 'cerca' ? 'lluviaCerca' : 'lluviaJunta');
  const veces = Math.ceil(alto / LLUVIA.trozo) + 1;
  const w = ancho + LLUVIA.viento * veces;
  return (
    <Animated.View style={[estilos.cortina, cae]}>
      <Svg width={w} height={LLUVIA.trozo * veces}>
        {lluvia !== 'cerca' && (
          <>
            <Path d={rayas(w, veces, 11, 3, 17)} stroke="#cfe0f7" strokeWidth={0.6} strokeOpacity={0.32} />
            <Path d={rayas(w, veces, 15, 8, 24)} stroke="#e6f0ff" strokeWidth={0.8} strokeOpacity={0.38} />
          </>
        )}
        {lluvia !== 'lejos' && (
          <>
            <Path d={rayas(w, veces, 26, 21, 40)} stroke="#cfe0f7" strokeWidth={0.9} strokeOpacity={0.34} />
            <Path d={rayas(w, veces, 48, 34, 58)} stroke="#e6f0ff" strokeWidth={1.3} strokeOpacity={0.4} />
          </>
        )}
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
      ]}
    >
      <Svg width={5} height={46}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#d9e8ff" stopOpacity={0} />
            <Stop offset="1" stopColor="#d9e8ff" stopOpacity={0.5} />
          </LinearGradient>
        </Defs>
        <Rect x={1.7} y={0} width={1.6} height={40} fill={`url(#${id})`} />
        <Path
          d="M2.5 36C4 39 4.6 40.6 4.4 42.6C4.2 44.6 3.4 45.4 2.5 45.4C1.6 45.4 0.8 44.6 0.6 42.6C0.4 40.6 1 39 2.5 36Z"
          fill="#e6f0ff"
          fillOpacity={0.78}
        />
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
  const filas = Math.max(2, Math.round((h - r) / (w * 0.72)));
  const paso = (h - r) / filas;
  const hueco = `M${g} ${g + h}V${g + r}A${r} ${r} 0 0 1 ${g + w} ${g + r}V${g + h}Z`;
  const barra = Math.max(2.4, g * 0.34);
  const travesanos = Array.from({ length: filas }, (_, i) => `M${g} ${g + r + i * paso}H${g + w}`).join('');
  const rayo = (a: number) => `M${ancho / 2} ${g + r}L${ancho / 2 + Math.cos(a) * r} ${g + r - Math.sin(a) * r}`;
  const palillos = `${travesanos}M${ancho / 2} ${g}V${g + h}${rayo(Math.PI / 4)}${rayo((Math.PI * 3) / 4)}`;
  return (
    <View style={{ width: ancho, height: alto }}>
      <View style={{ position: 'absolute', left: g, top: g, width: w, height: h, overflow: 'hidden', backgroundColor: '#24354d' }}>
        <Image
          source={require('@/assets/ambiente/cristal.jpg')}
          resizeMode="cover"
          style={[estilos.cristal, espejo && { transform: [{ scaleX: -1 }] }]}
          accessible={false}
        />
        <Cortina ancho={w} alto={h} lluvia="lejos" />
        <Cortina ancho={w} alto={h} lluvia="cerca" />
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
        <Rect x={g * 0.42} y={g * 0.42} width={ancho - g * 0.84} height={alto - g * 0.84} stroke="#1c0f07" strokeOpacity={0.6} strokeWidth={1} fill="none" />
        {/* Clave del arco y rosetas de las esquinas. */}
        <Path d={`M${ancho / 2 - 9} 1H${ancho / 2 + 9}L${ancho / 2 + 6} ${g + 9}H${ancho / 2 - 6}Z`} fill={color.oro} stroke={color.bronce} strokeWidth={1} />
        {[g + r * 0.17, ancho - g - r * 0.17].map((cx) => (
          <Path
            key={cx}
            d={`M${cx} ${g + r * 0.17 - 7}L${cx + 7} ${g + r * 0.17}L${cx} ${g + r * 0.17 + 7}L${cx - 7} ${g + r * 0.17}Z`}
            fill={color.oro}
            stroke={color.bronce}
            strokeWidth={1}
          />
        ))}
        <Path d={`M0 ${alto - 4}H${ancho}V${alto + 8}H0Z`} fill="#6d4427" />
        <Rect x={0} y={alto - 4} width={ancho} height={1.6} fill={color.oro} />
        <Rect x={0} y={alto + 5} width={ancho} height={3} fill="#1c0f07" />
      </Svg>
    </View>
  );
}

/**
 * Pared lateral con su ventana, vista en ángulo. La perspectiva se calcula y se dibuja plana: girarla de verdad obligaba
 * al móvil a pintar la sala tres veces por fotograma, y al pasar deprisa se quedaba atrás.
 */
function ParedLateral({ m, altoPared, derecha }: { m: MedidasVentana; altoPared: number; derecha?: boolean }) {
  const id = useIdentificador();
  const { ancho, escala } = m.pared!;
  const H = Math.ceil(altoPared * escala) + 4;
  const medio = altoPared / 2;
  /** La pared derecha es la misma, reflejada. */
  const reflejo = (x: number) => (derecha ? m.lado - x : x);
  /** Un punto de la pared (`u` desde el rincón, `v` desde el centro) allí donde se ve. */
  const ver = (u: number, v: number) => {
    const s = LEJANIA / (LEJANIA - u * SENO);
    return [reflejo(m.lado - u * COSENO * s), H / 2 + v * s] as const;
  };
  const punto = (u: number, v: number) =>
    ver(u, v)
      .map((n) => n.toFixed(1))
      .join(' ');
  const panel = (u0: number, u1: number, v0: number, v1: number) => `M${punto(u0, v0)}L${punto(u1, v0)}L${punto(u1, v1)}L${punto(u0, v1)}Z`;
  /** Dientes y óvalos: una pieza de medio ancho `g` cada `p`. */
  const cada = (p: number, g: number, v0: number, v1: number) =>
    Array.from({ length: Math.floor(ancho / p) }, (_, i) => panel(i * p + p / 2 - g, i * p + p / 2 + g, v0, v1)).join('');
  const raya = (v: number, u0 = 0, u1 = ancho) => `M${punto(u0, v)}L${punto(u1, v)}`;

  const g = Math.max(6, m.ancho * 0.075);
  const [u0, v0] = [(ancho - m.ancho) / 2, m.arriba - medio];
  const [u1, v1] = [u0 + m.ancho, v0 + m.alto];
  const r = (m.ancho - g * 2) / 2;
  const cu = (u0 + u1) / 2;
  const [arranque, pie] = [v0 + g + r, v1 - g];
  const arco = Array.from({ length: 15 }, (_, i) => punto(cu + Math.cos((i * Math.PI) / 14) * r, arranque - Math.sin((i * Math.PI) / 14) * r));
  const hueco = `M${punto(cu + r, pie)}L${arco.join('L')}L${punto(cu - r, pie)}Z`;
  const travesanos = [0, 1, 2].map((i) => raya(arranque + ((pie - arranque) * i) / 3, cu - r, cu + r)).join('');
  const [fuera, arriba] = ver(cu + r, arranque - r);
  const [dentro] = ver(cu - r, 0);
  const abajo = ver(cu + r, pie)[1];
  const caja = {
    left: Math.floor(Math.min(fuera, dentro)),
    top: Math.floor(arriba),
    width: Math.ceil(Math.abs(dentro - fuera)) + 1,
    height: Math.ceil(abajo - arriba) + 1,
  };
  return (
    <View style={[estilos.suelta, { position: 'absolute', [derecha ? 'right' : 'left']: 0, top: (altoPared - H) / 2, width: m.lado, height: H }]}>
      <View style={[estilos.cielo, caja]}>
        <Image source={require('@/assets/ambiente/cristal.jpg')} resizeMode="cover" style={estilos.cristal} accessible={false} />
        <Cortina ancho={caja.width} alto={caja.height} lluvia="junta" />
      </View>
      <Svg width={m.lado} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`${id}p`} x1={derecha ? '0' : '1'} y1="0" x2={derecha ? '1' : '0'} y2="0">
            <Stop offset="0" stopColor="#060c17" />
            <Stop offset="0.22" stopColor="#182b48" />
            <Stop offset="1" stopColor="#0b1628" />
          </LinearGradient>
          <LinearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#6d4427" />
            <Stop offset="0.2" stopColor="#4a2b17" />
            <Stop offset="1" stopColor="#3a2112" />
          </LinearGradient>
          <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#050a13" stopOpacity={0.7} />
            <Stop offset="0.3" stopColor="#050a13" stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#02060d" stopOpacity={0.6} />
            <Stop offset="1" stopColor="#02060d" stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={`${id}r`} x1={derecha ? '0' : '1'} y1="0" x2={derecha ? '1' : '0'} y2="0">
            <Stop offset="0" stopColor="#060201" stopOpacity={0.55} />
            <Stop offset="0.5" stopColor="#060201" stopOpacity={0.3} />
            <Stop offset="1" stopColor="#060201" stopOpacity={0.5} />
          </LinearGradient>
          <LinearGradient id={`${id}l`} x1={derecha ? '1' : '0'} y1="0" x2={derecha ? '0' : '1'} y2="0">
            <Stop offset="0" stopColor="#1c0f07" />
            <Stop offset="0.22" stopColor="#6d4427" />
            <Stop offset="1" stopColor="#1c0f07" />
          </LinearGradient>
        </Defs>
        <Path d={hueco} fill={`url(#${id}s)`} />
        <Path d={travesanos} stroke="#1c0f07" strokeWidth={3.6} />
        <Path d={travesanos} stroke="#5d3920" strokeWidth={2} />
        <Path d={panel(0, ancho, -medio, medio) + hueco} fillRule="evenodd" fill={`url(#${id}p)`} />
        {CORNISA.map(([a, b, tono]) => (
          <Path key={a} d={panel(0, ancho, a - medio, b + 0.2 - medio)} fill={tono} />
        ))}
        <Path d={cada(8, 2.7, 8.4 - medio, 13.8 - medio)} fill="#6b4222" />
        <Path d={cada(16, 4.4, 17 - medio, 22.6 - medio)} fill="#8f6a26" />
        <Path d={panel(0, ancho, 26 - medio, 46 - medio)} fill={`url(#${id}b)`} />
        {RODAPIE.map(([a, b, tono]) => (
          <Path key={a} d={panel(0, ancho, medio - 28 + a, medio - 28 + b + 0.2)} fill={tono} />
        ))}
        {/* El rincón queda en penumbra. */}
        <Path d={panel(0, ancho, -medio, 26 - medio) + panel(0, ancho, medio - 28, medio)} fill={`url(#${id}r)`} />
        <Path d={panel(u0, u1, v0, v1) + hueco} fillRule="evenodd" fill={`url(#${id}m)`} />
        <Path d={hueco} stroke="#120804" strokeWidth={2.4} fill="none" />
        <Path d={hueco} stroke={color.oro} strokeWidth={1.1} fill="none" />
        <Path d={panel(u0, u1, v0, v1)} stroke={color.oroOscuro} strokeWidth={1.1} fill="none" />
        <Path d={panel(u0 - 1, u1 + 1, v1 - 4, v1 + 8)} fill="#6d4427" />
        <Path d={raya(v1 - 4, u0 - 1, u1 + 1)} stroke={color.oro} strokeWidth={1.4} />
        <Path d={raya(v1 + 7, u0 - 1, u1 + 1)} stroke="#1c0f07" strokeWidth={2.4} />
        {/* Media pilastra: la otra media la pone la pared de la obra de al lado. */}
        <Rect x={derecha ? m.lado - PILASTRA : 0} width={PILASTRA} height={H} fill={`url(#${id}l)`} />
        <Rect x={derecha ? m.lado - PILASTRA : 0} y={9} width={PILASTRA} height={2} fill={color.oro} />
        <Rect x={derecha ? m.lado - PILASTRA : 0} y={H - 14} width={PILASTRA} height={2} fill={color.oro} />
      </Svg>
    </View>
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
      style={{ position: 'absolute', left: 0, top: arriba, width: vista, height: altoSala, pointerEvents: 'none' }}
    >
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
    </Capa>
  );
}

const estilos = StyleSheet.create({
  arriba: { position: 'absolute', left: 0, top: 0 },
  cristal: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  // Cada pared en su propia capa, del tamaño justo: juntas formaban una tan grande como la pantalla.
  suelta: Platform.OS === 'web' ? ({ willChange: 'transform' } as ViewStyle) : {},
  cielo: { position: 'absolute', overflow: 'hidden', backgroundColor: '#24354d' },
  cortina: { position: 'absolute', left: 0, top: 0 },
});
