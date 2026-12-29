import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue } from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { useAmbiental } from '@/ui/ambiental';
import { Capa } from '@/ui/recorrido';
import { color } from '@/ui/tema';
import { Textura } from '@/ui/textura';

import DIBUJO from './altavoz.json';
import { useMusica } from './reproductor';

interface Hueco {
  alto: number;
  altoSuelo: number;
  /** Espacio de abajo que ocupa el propio móvil. */
  abajo: number;
  ancha: boolean;
  /** Ancho de las paredes laterales, en la sala que las tiene. */
  lateral?: number;
}

/** Dónde se apoya en el suelo, a la izquierda de la obra: medidas de la caja y distancia de sus patas al borde de abajo. */
export function sitioAltavoz({ alto, altoSuelo, abajo, ancha, lateral = 0 }: Hueco) {
  // En pantallas bajas no cabe entre el suelo y los botones: se pone al lado.
  const baja = alto < 430;
  const pie = baja ? abajo + 16 : Math.max(abajo + 76, altoSuelo - (ancha ? 88 : 80));
  // De pie no sube más allá del rodapié: con poco suelo, tapaba la cartela.
  const altura = Math.round(baja ? 74 : ancha ? 118 : Math.min(96, Math.max(64, altoSuelo + 26 - pie)));
  return {
    izquierda: baja ? 78 : ancha ? 40 : Math.max(20, lateral - 10),
    abajo: pie,
    ancho: Math.round(altura * 0.5),
    alto: altura,
  };
}

interface Props extends Hueco {
  x: SharedValue<number>;
  indice: number;
  vista: number;
  activa: boolean;
  /** El altavoz ya se ve en 3D: aquí solo queda la zona que se toca y lo que se enciende con la música. */
  soloToque: boolean;
}

/**
 * Altavoz de suelo. Al tocarlo se elige la música. Son dibujos del mismo modelo en 3D visto en veintiuna posturas
 * (`scripts/altavoz`): al pasar de obra se va girando, como si se pasara por delante. Cuando suena, los conos laten.
 */
export function Altavoz({ x, indice, vista, activa, soloToque, ...hueco }: Props) {
  const router = useRouter();
  const suena = useMusica((m) => m.suena) && activa;
  const cono = useAmbiental('cono');
  const nota = useAmbiental('nota');
  const sitio = sitioAltavoz(hueco);
  const k = sitio.alto / DIBUJO.altavoz;
  const [w, h] = [DIBUJO.ancho * k, DIBUJO.alto * k];
  const n = DIBUJO.dibujos;
  // La caja del dibujo es mayor que el altavoz, para que quepan su sombra y sus giros.
  const caja = { left: (sitio.ancho - w) / 2, bottom: -DIBUJO.pie * k, width: w, height: h };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={suena ? 'Música: está sonando. Abrir' : 'Poner música'}
      // Los de las otras obras no cuentan: solo se toca el que se tiene delante.
      aria-hidden={!activa}
      tabIndex={activa ? 0 : -1}
      disabled={!activa}
      onPress={() => router.push('/musica')}
      hitSlop={6}
      style={({ pressed }) => [estilos.altavoz, { left: sitio.izquierda, bottom: sitio.abajo, width: sitio.ancho, height: sitio.alto }, pressed && !soloToque && { opacity: 0.85 }]}>
      {!soloToque && (
        <View style={[estilos.dibujo, caja]}>
          <Capa
            x={x}
            mueve="altavoz"
            segun="parada"
            calcular={(v) => {
              'worklet';
              const i = Math.min(n - 1, Math.max(0, Math.round((v / vista - indice + 1) * ((n - 1) / 2))));
              return { transform: [{ translateX: -w * i }] };
            }}
            style={{ width: w * n, height: h }}>
            <Textura fuente={require('@/assets/ambiente/altavoz.webp')} />
          </Capa>
        </View>
      )}
      {suena && !soloToque && (
        <Animated.View style={[estilos.dibujo, caja, cono]}>
          <Textura fuente={require('@/assets/ambiente/altavoz-golpe.webp')} />
        </Animated.View>
      )}
      {suena && (
        <>
          <Animated.View style={[estilos.nota, nota]}>
            <Svg width={16} height={18} viewBox="0 0 16 18">
              <Ellipse cx={4.6} cy={14} rx={3.6} ry={2.8} fill={color.oroClaro} />
              <Path d="M7.6 14V2.5Q9 5.5 13 6.5" fill="none" stroke={color.oroClaro} strokeWidth={1.6} strokeLinecap="round" />
            </Svg>
          </Animated.View>
          <View style={[estilos.piloto, { left: caja.left + DIBUJO.piloto.x * k - 1.5, top: sitio.alto + DIBUJO.pie * k - h + DIBUJO.piloto.y * k - 1.5 }]} />
        </>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  altavoz: { position: 'absolute' },
  dibujo: { position: 'absolute', overflow: 'hidden', pointerEvents: 'none' },
  nota: { position: 'absolute', right: -8, top: -16 },
  piloto: { position: 'absolute', width: 3, height: 3, borderRadius: 2, backgroundColor: color.luz, boxShadow: '0px 0px 6px 2px rgba(255, 223, 159, 0.8)' },
});
