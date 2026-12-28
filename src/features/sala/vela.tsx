import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useAmbiental } from '@/ui/ambiental';
import { useIdentificador } from '@/ui/identificador';
import { Textura } from '@/ui/textura';

const VELA = { ancho: 15, alto: 46 };

/** Vela encendida de la app instalada (la de la web está en `vela.web.tsx`): cera con sus goterones, clara por arriba porque la llama la atraviesa. */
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

const estilos = StyleSheet.create({
  /** Se coloca por el centro de su base. */
  vela: { position: 'absolute', left: -VELA.ancho / 2, top: -VELA.alto, width: VELA.ancho, height: VELA.alto },
  halo: { position: 'absolute', left: VELA.ancho / 2 - 92, top: -108, width: 184, height: 184 },
  cera: { position: 'absolute', left: 0, top: 0 },
  fuego: { position: 'absolute', left: VELA.ancho / 2 - 9, top: -33, transformOrigin: 'bottom' },
});
