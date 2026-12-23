import { Image, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useReducedMotion } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { MOTAS, useAmbiental } from '@/ui/ambiental';
import { useIdentificador } from '@/ui/identificador';
import { Capa } from '@/ui/recorrido';
import { color } from '@/ui/tema';

type Valor = SharedValue<number>;

const LOSA = 160;
const TARIMA = 720;

interface Plano {
  x: Valor;
  ancho: number;
  alto: number;
  /** Lo que se recorre de punta a punta de la sala. */
  largoSala: number;
}

/** Pared del fondo. Se mueve más despacio que las obras. */
export function ParedFondo({ x, ancho, alto, largoSala }: Plano) {
  const id = useIdentificador();
  return (
    <View style={{ width: ancho, height: alto, overflow: 'hidden', backgroundColor: color.pared }}>
      <Capa
        x={x}
        mueve="pared"
        segun="sala"
        veces={(largoSala * 0.45) / LOSA}
        calcular={(v) => {
          'worklet';
          return { transform: [{ translateX: -((v * 0.45) % LOSA) - LOSA }] };
        }}
        style={{ width: ancho + LOSA * 2, height: alto }}>
        <Image source={require('@/assets/ambiente/pared.png')} resizeMode="repeat" style={estilos.lleno} accessible={false} />
      </Capa>
      <Svg width={ancho} height={alto} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="46%" rx="75%" ry="62%">
            <Stop offset="0" stopColor="#050b16" stopOpacity={0.22} />
            <Stop offset="1" stopColor="#030710" stopOpacity={0.86} />
          </RadialGradient>
        </Defs>
        <Rect width={ancho} height={alto} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Suelo o techo en perspectiva real: un plano tumbado que se desliza con la sala. */
export function Tarima({ x, ancho, alto, largoSala, techo }: Plano & { techo?: boolean }) {
  // Solo se dibuja la parte del plano que llega a verse. Con uno mayor, el móvil se quedaba sin memoria.
  const largo = ancho + TARIMA + 40;
  const fondo = Math.ceil((420 * alto) / (420 * 0.438 + alto * 0.899)) + 12;
  const id = useIdentificador();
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
        ]}>
        <Image source={require('@/assets/ambiente/suelo.png')} resizeMode="repeat" style={estilos.lleno} accessible={false} />
      </Capa>
      <Svg width={ancho} height={alto} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#060302" stopOpacity={techo ? 0.86 : 0.7} />
            <Stop offset="0.45" stopColor="#060302" stopOpacity={techo ? 0.74 : 0.1} />
            <Stop offset="1" stopColor="#060302" stopOpacity={techo ? 0.6 : 0.45} />
          </LinearGradient>
        </Defs>
        <Rect width={ancho} height={alto} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

function Llama({ retraso }: { retraso: number }) {
  const id = useIdentificador();
  const llama = useAmbiental('llama');
  const halo = useAmbiental('halo');
  const espera = { animationDelay: retraso };
  return (
    <View style={estilos.vela}>
      <Animated.View style={[estilos.halo, halo, halo && espera]}>
        <Svg width={130} height={130}>
          <Defs>
            <RadialGradient id={id} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#ffd27a" stopOpacity={0.75} />
              <Stop offset="0.35" stopColor="#ffb454" stopOpacity={0.26} />
              <Stop offset="1" stopColor="#ffb454" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={65} cy={65} rx={65} ry={65} fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
      <Animated.View style={[{ transformOrigin: 'bottom' }, llama, llama && espera]}>
        <Svg width={12} height={24} viewBox="0 0 12 24">
          <Path d="M6 0C10 8 12 12 11 17C10 22 8 24 6 24C4 24 2 22 1 17C0 12 3 8 6 0Z" fill="#ffc65c" />
          <Path d="M6 9C8 14 9 16 8.4 19.5C8 22 7 23.4 6 23.4C5 23.4 4 22 3.6 19.5C3 16 4.4 14 6 9Z" fill="#fff6d8" />
        </Svg>
      </Animated.View>
      <View style={estilos.cera} />
    </View>
  );
}

const ANCHO_COLUMNA = 92;

/** Columna con dos velas. */
function Columna({ izquierda, h, n }: { izquierda: number; h: number; n: number }) {
  const id = useIdentificador();
  const yVela = h * 0.4;
  return (
    <View style={{ position: 'absolute', left: izquierda - ANCHO_COLUMNA / 2, top: 0, width: ANCHO_COLUMNA, height: h }}>
      <Svg width={ANCHO_COLUMNA} height={h}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#120804" />
            <Stop offset="0.22" stopColor="#6d4427" />
            <Stop offset="0.5" stopColor="#3a2112" />
            <Stop offset="0.8" stopColor="#5d3920" />
            <Stop offset="1" stopColor="#0f0703" />
          </LinearGradient>
        </Defs>
        <Rect x={12} y={0} width={68} height={h} fill={`url(#${id})`} />
        {[24, 34, 44, 54, 64].map((e) => (
          <Rect key={e} x={e} y={34} width={2.4} height={h - 78} rx={1.2} fill="#120804" fillOpacity={0.55} />
        ))}
        <Path d={`M2 0H90V9H84C84 18 78 22 78 30H14C14 22 8 18 8 9H2Z`} fill="#5a371f" />
        <Rect x={10} y={28} width={72} height={3} fill={color.oro} />
        <Path d={`M12 ${h - 40}H80V${h - 24}H86V${h - 12}H92V${h}H0V${h - 12}H6V${h - 24}H12Z`} fill="#4a2b17" />
        <Rect x={12} y={h - 42} width={68} height={3} fill={color.oro} />
        <Path
          d={`M46 ${yVela + 58}V${yVela + 34}M46 ${yVela + 46}C26 ${yVela + 54} 6 ${yVela + 46} 4 ${yVela + 28}M46 ${yVela + 46}C66 ${yVela + 54} 86 ${yVela + 46} 88 ${yVela + 28}`}
          stroke={color.oro}
          strokeWidth={4}
          fill="none"
          strokeLinecap="round"
        />
        <Path d={`M46 ${yVela + 24}L54 ${yVela + 38}L46 ${yVela + 62}L38 ${yVela + 38}Z`} fill={color.oroClaro} stroke={color.bronce} />
      </Svg>
      <View style={{ position: 'absolute', left: -2, top: yVela - 14 }}>
        <Llama retraso={n * 130 + 60} />
      </View>
      <View style={{ position: 'absolute', left: 82, top: yVela - 14 }}>
        <Llama retraso={n * 170 + 240} />
      </View>
    </View>
  );
}

interface ColumnasProps {
  x: Valor;
  vista: number;
  arriba: number;
  alto: number;
  paradas: number;
}

/** Columnas en primer plano, una entre cada dos obras. Pasan por delante, un poco más deprisa. */
export function Columnas({ x, vista, arriba, alto, paradas }: ColumnasProps) {
  const vaiven = useAmbiental('columna');
  // Tres columnas bastan para toda la sala: al salir una por la izquierda, vuelve a entrar por la derecha.
  const paso = vista * 1.13;
  return (
    <Capa
      x={x}
      mueve="columnas"
      segun="sala"
      veces={paradas - 1}
      calcular={(v) => {
        'worklet';
        return { transform: [{ translateX: -((v * 1.13) % paso) }] };
      }}
      style={{ position: 'absolute', left: 0, top: arriba, width: paso, height: alto }}>
      <Animated.View style={[StyleSheet.absoluteFill, vaiven]}>
        {[-0.5, 0.5, 1.5].map((k, n) => (
          <Columna key={k} izquierda={vista / 2 + k * paso} h={alto} n={n} />
        ))}
      </Animated.View>
    </Capa>
  );
}

/** Polvo suspendido en la luz de los focos. */
export function Polvo({ ancho, alto }: { ancho: number; alto: number }) {
  const quieto = useReducedMotion();
  if (quieto) return null;
  return (
    <View style={estilos.capa}>
      {Array.from({ length: 12 }, (_, i) => {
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
  lleno: { width: '100%', height: '100%' },
  capa: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  mota: { position: 'absolute', opacity: 0, backgroundColor: '#ffe9bd' },
  vela: { width: 12, alignItems: 'center' },
  halo: { position: 'absolute', left: -59, top: -52 },
  cera: { width: 8, height: 20, backgroundColor: '#efe2c4', borderTopLeftRadius: 2, borderTopRightRadius: 2 },
});
