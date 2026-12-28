import { Image, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useReducedMotion } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { MOTAS, useAmbiental } from '@/ui/ambiental';
import { useIdentificador } from '@/ui/identificador';
import { Capa } from '@/ui/recorrido';
import { Textura } from '@/ui/textura';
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
        style={{ width: ancho + LOSA, height: alto }}>
        <Image source={require('@/assets/ambiente/pared.png')} resizeMode="repeat" style={estilos.lleno} accessible={false} />
      </Capa>
      <View style={estilos.sombra}>
        <Textura fuente={require('@/assets/ambiente/sombra-pared.png')} />
      </View>
    </View>
  );
}

/** Suelo o techo en perspectiva real: un plano tumbado que se desliza con la sala. */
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
        ]}>
        <Image source={require('@/assets/ambiente/suelo.png')} resizeMode="repeat" style={estilos.lleno} accessible={false} />
      </Capa>
      <View style={estilos.sombra}>
        <Textura fuente={techo ? require('@/assets/ambiente/sombra-techo.png') : require('@/assets/ambiente/sombra-suelo.png')} />
      </View>
    </View>
  );
}

/** Alto de la vela desde el platillo hasta la mecha, y sitio que ocupa la llama por encima. */
const VELA = { ancho: 15, alto: 46 };

/** Vela encendida: cera con sus goterones, clara por arriba porque la llama la atraviesa. */
function Vela({ retraso }: { retraso: number }) {
  const id = useIdentificador();
  const llama = useAmbiental('llama');
  const halo = useAmbiental('halo');
  const espera = { animationDelay: retraso };
  return (
    <View style={estilos.vela}>
      <Animated.View style={[estilos.halo, halo, halo && espera]}>
        <Textura fuente={require('@/assets/ambiente/luz-vela.png')} />
      </Animated.View>
      <Svg width={VELA.ancho} height={VELA.alto} viewBox="0 0 15 46" style={estilos.cera}>
        <Defs>
          <LinearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#b8925c" />
            <Stop offset="0.28" stopColor="#f3e2bd" />
            <Stop offset="0.5" stopColor="#fff6e0" />
            <Stop offset="0.8" stopColor="#dcc293" />
            <Stop offset="1" stopColor="#9c7743" />
          </LinearGradient>
          <LinearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#ffb84f" stopOpacity={0.85} />
            <Stop offset="0.4" stopColor="#ffc870" stopOpacity={0.28} />
            <Stop offset="1" stopColor="#6d4a20" stopOpacity={0.42} />
          </LinearGradient>
        </Defs>
        {/* El borde se ha derretido más por un lado, y por ahí ha chorreado */}
        <Path
          d="M1.6 5.4C2.4 4 3.6 3.6 4.8 4.2C6.4 5 8.4 5 10 4C11.4 3.2 12.8 3.4 13.4 5V18C14.6 19 14.8 22.4 13.4 23.2V46H1.6V31C0.2 30 0 26 1.2 24.6Z"
          fill={`url(#${id}c)`}
        />
        <Path d="M1.6 5.4C2.4 4 3.6 3.6 4.8 4.2C6.4 5 8.4 5 10 4C11.4 3.2 12.8 3.4 13.4 5V46H1.6Z" fill={`url(#${id}t)`} />
        <Path d="M4.4 7V20.5C4.4 22.6 2.6 22.6 2.6 20.5" stroke="#fff8e6" strokeOpacity={0.75} strokeWidth={1.1} fill="none" strokeLinecap="round" />
        <Path d="M10.8 6.4V14C10.8 15.8 12.4 15.8 12.4 14" stroke="#8a6331" strokeOpacity={0.5} strokeWidth={0.9} fill="none" strokeLinecap="round" />
        <Path d="M7.5 6.2C7.6 4 7.2 2.4 7.9 0.6" stroke="#2a1608" strokeWidth={1.3} fill="none" strokeLinecap="round" />
      </Svg>
      <Animated.View style={[estilos.fuego, llama, llama && espera]}>
        <Svg width={18} height={38} viewBox="0 0 18 38">
          <Defs>
            <LinearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ff8a1e" stopOpacity={0.15} />
              <Stop offset="0.35" stopColor="#ffa531" stopOpacity={0.95} />
              <Stop offset="0.78" stopColor="#ffc95f" />
              <Stop offset="1" stopColor="#5b7fd6" stopOpacity={0.75} />
            </LinearGradient>
            <LinearGradient id={`${id}n`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffe08a" />
              <Stop offset="0.5" stopColor="#fffbe9" />
              <Stop offset="1" stopColor="#ffd27a" stopOpacity={0.5} />
            </LinearGradient>
          </Defs>
          <Path d="M9.6 0C10.4 7 16.4 14 16.6 23.4C16.8 31 13.4 37 9 37C4.6 37 1.4 31.4 1.6 24.2C1.8 15 8.4 9.6 9.6 0Z" fill={`url(#${id}f)`} />
          <Path d="M9.4 10.4C10 15.4 13.2 19.4 13.3 25.4C13.4 30.6 11.6 34 9 34C6.4 34 4.7 30.8 4.8 26C4.9 20 8.6 16.6 9.4 10.4Z" fill={`url(#${id}n)`} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const ANCHO_COLUMNA = 92;

/** Columna con un aplique de latón de dos brazos. */
function Columna({ izquierda, h, n }: { izquierda: number; h: number; n: number }) {
  const id = useIdentificador();
  // Altura del platillo donde se apoyan las velas.
  const y = Math.round(h * 0.43);
  const brazo = (s: number) => {
    const p = (dx: number) => 46 + dx * s;
    return `M${p(0)} ${y + 34}C${p(10)} ${y + 50} ${p(34)} ${y + 46} ${p(42)} ${y + 24}C${p(44)} ${y + 18} ${p(43)} ${y + 12} ${p(42)} ${y + 7}`;
  };
  const voluta = (s: number) => {
    const p = (dx: number) => 46 + dx * s;
    return `M${p(16)} ${y + 43}C${p(12)} ${y + 33} ${p(20)} ${y + 28} ${p(24)} ${y + 33}C${p(27)} ${y + 37} ${p(21)} ${y + 40} ${p(20)} ${y + 36}`;
  };
  const platillo = (cx: number) => (
    <G key={cx}>
      <Path d={`M${cx - 3.4} ${y + 3}H${cx + 3.4}C${cx + 3.2} ${y + 7} ${cx + 2} ${y + 9} ${cx} ${y + 11}C${cx - 2} ${y + 9} ${cx - 3.2} ${y + 7} ${cx - 3.4} ${y + 3}Z`} fill={`url(#${id}o)`} />
      <Path d={`M${cx - 13} ${y - 1}C${cx - 11} ${y + 4} ${cx - 5} ${y + 5.4} ${cx} ${y + 5.4}C${cx + 5} ${y + 5.4} ${cx + 11} ${y + 4} ${cx + 13} ${y - 1}Z`} fill={`url(#${id}o)`} />
      <Ellipse cx={cx} cy={y - 1} rx={13} ry={2.7} fill="#5a4118" />
      <Ellipse cx={cx} cy={y - 1.2} rx={11.6} ry={2} fill="#ffd98c" fillOpacity={0.55} />
    </G>
  );
  return (
    <View style={{ position: 'absolute', left: izquierda - ANCHO_COLUMNA / 2, top: 0, width: ANCHO_COLUMNA, height: h }}>
      <Svg width={ANCHO_COLUMNA + 20} height={h} viewBox={`-10 0 ${ANCHO_COLUMNA + 20} ${h}`} style={{ marginLeft: -10 }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#120804" />
            <Stop offset="0.22" stopColor="#6d4427" />
            <Stop offset="0.5" stopColor="#3a2112" />
            <Stop offset="0.8" stopColor="#5d3920" />
            <Stop offset="1" stopColor="#0f0703" />
          </LinearGradient>
          <LinearGradient id={`${id}o`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#5a4118" />
            <Stop offset="0.3" stopColor="#e9cd88" />
            <Stop offset="0.55" stopColor="#c29a52" />
            <Stop offset="1" stopColor="#4d3714" />
          </LinearGradient>
          {/* La luz de las velas sobre la madera */}
          <RadialGradient id={`${id}l`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#ffb95c" stopOpacity={0.42} />
            <Stop offset="1" stopColor="#ff9a38" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={12} y={0} width={68} height={h} fill={`url(#${id})`} />
        {[24, 34, 44, 54, 64].map((e) => (
          <Rect key={e} x={e} y={34} width={2.4} height={h - 78} rx={1.2} fill="#120804" fillOpacity={0.55} />
        ))}
        <Rect x={12} y={y - 130} width={68} height={230} fill={`url(#${id}l)`} />
        <Path d={`M2 0H90V9H84C84 18 78 22 78 30H14C14 22 8 18 8 9H2Z`} fill="#5a371f" />
        <Rect x={10} y={28} width={72} height={3} fill={color.oro} />
        <Path d={`M12 ${h - 40}H80V${h - 24}H86V${h - 12}H92V${h}H0V${h - 12}H6V${h - 24}H12Z`} fill="#4a2b17" />
        <Rect x={12} y={h - 42} width={68} height={3} fill={color.oro} />

        {/* Sombra del aplique, brazos torneados y volutas */}
        <Path d={brazo(-1) + brazo(1)} transform="translate(2 4)" stroke="#080402" strokeOpacity={0.5} strokeWidth={6} fill="none" strokeLinecap="round" />
        <Path d={brazo(-1) + brazo(1) + voluta(-1) + voluta(1)} stroke="#4d3714" strokeWidth={5.4} fill="none" strokeLinecap="round" />
        <Path d={brazo(-1) + brazo(1) + voluta(-1) + voluta(1)} stroke="#c29a52" strokeWidth={3.6} fill="none" strokeLinecap="round" />
        <Path d={brazo(-1) + brazo(1) + voluta(-1) + voluta(1)} transform="translate(-0.5 -0.8)" stroke="#fbe9bd" strokeWidth={1.1} fill="none" strokeLinecap="round" />
        {/* Escudo del centro */}
        <Path
          d={`M46 ${y + 2}C52 ${y + 8} 56 ${y + 14} 55 ${y + 24}C54.4 ${y + 36} 50 ${y + 46} 46 ${y + 58}C42 ${y + 46} 37.6 ${y + 36} 37 ${y + 24}C36 ${y + 14} 40 ${y + 8} 46 ${y + 2}Z`}
          fill={`url(#${id}o)`}
          stroke="#4d3714"
          strokeWidth={1}
        />
        <Path d={`M46 ${y + 9}V${y + 49}M46 ${y + 30}C42.6 ${y + 26} 41.4 ${y + 21} 41.8 ${y + 16}M46 ${y + 30}C49.4 ${y + 26} 50.6 ${y + 21} 50.2 ${y + 16}`} stroke="#6d5222" strokeWidth={1} fill="none" />
        <Ellipse cx={46} cy={y + 33} rx={3.6} ry={3.6} fill="#fbe9bd" stroke="#6d5222" strokeWidth={0.8} />
        {[4, 88].map(platillo)}
      </Svg>
      {[4, 88].map((cx, i) => (
        <View key={cx} style={{ position: 'absolute', left: cx - VELA.ancho / 2, top: y - VELA.alto - 0.5 }}>
          <Vela retraso={i ? n * 170 + 240 : n * 130 + 60} />
        </View>
      ))}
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
  lleno: { width: '100%', height: '100%' },
  sombra: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  capa: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  mota: { position: 'absolute', opacity: 0, backgroundColor: '#ffe9bd' },
  vela: { width: VELA.ancho, height: VELA.alto },
  halo: { position: 'absolute', left: VELA.ancho / 2 - 92, top: -108, width: 184, height: 184 },
  cera: { position: 'absolute', left: 0, top: 0 },
  fuego: { position: 'absolute', left: VELA.ancho / 2 - 9, top: -33, transformOrigin: 'bottom' },
});
