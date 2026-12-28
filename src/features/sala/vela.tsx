import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useAmbiental } from '@/ui/ambiental';
import { useIdentificador } from '@/ui/identificador';
import { Textura } from '@/ui/textura';

const VELA = { ancho: 15, alto: 46 };

/** Fuego de una vela en la app instalada; el de la web está en `vela.web.tsx`. La cera va en el dibujo del aplique. */
export function Vela({ n }: { n: number }) {
  const id = useIdentificador();
  const llama = useAmbiental('llama');
  const halo = useAmbiental('halo');
  const espera = { animationDelay: n * 150 + 60 };
  return (
    <View style={estilos.vela}>
      <Animated.View style={[estilos.halo, halo, halo && espera]}>
        <Textura fuente={require('@/assets/ambiente/luz-vela.png')} />
      </Animated.View>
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

const estilos = StyleSheet.create({
  /** Se coloca por el centro de su base. */
  vela: { position: 'absolute', left: -VELA.ancho / 2, top: -VELA.alto, width: VELA.ancho, height: VELA.alto },
  halo: { position: 'absolute', left: VELA.ancho / 2 - 92, top: -108, width: 184, height: 184 },
  fuego: { position: 'absolute', left: VELA.ancho / 2 - 9, top: -33, transformOrigin: 'bottom' },
});
