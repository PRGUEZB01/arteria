import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Dimensions, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHueco } from '@/ui/hueco';
import { TOPE_LETRA } from '@/ui/tema';
import { Textura } from '@/ui/textura';

import { Bocadillo, NOMBRE } from './bocadillo';
import DIBUJO from './dibujo.json';
import { BARRA, FONDO, pedirBar } from './dibujos';
import { ensena, saludo, VUELTA } from './frases';
import { bocadillo, encuadrar } from './medidas';
import { otraHistoria } from './memoria';
import { estilosPapel, papel } from './papel';
import { Reloj } from './reloj';
import { parlamentos } from './turno';
import { Vapor } from './vapor';
import { type Gesto, Victor } from './victor';

const CONTAR = 'Cuéntame algo curioso';

/** `nada`: solo se ve el bar. `invita`: se ha tocado a don Víctor. `charla`: está abierto el bocadillo, y lo último que dice va con sus `obras`, si las hay. */
type Momento = { es: 'nada' } | { es: 'invita' } | { es: 'charla'; dice: string[]; va: number; cuenta: boolean; obras: string[] };

/** El bar de don Víctor: la escena, el reloj en hora, el vapor y la conversación. */
export function Bar() {
  const [{ ancho, alto }, medir] = useHueco(true);
  const margen = useSafeAreaInsets();
  const visible = useIsFocused();
  const [momento, setMomento] = useState<Momento>({ es: 'nada' });
  const [callado, setCallado] = useState(false);
  const alAcabar = useCallback(() => setCallado(true), []);

  const { k, x, y, movil } = encuadrar({ ancho, alto, margen: margen.top });
  const panel = bocadillo({ ancho, alto });
  const abajo = Math.max(margen.bottom, 0) + (alto < 480 ? 8 : 14);
  const charla = momento.es === 'charla';

  const sube = useSharedValue(0);
  useEffect(() => {
    sube.set(withTiming(charla ? -panel.sube : 0, { duration: 480 }));
  }, [charla, panel.sube, sube]);
  // La escena aparece de una vez, cuando han llegado todos sus dibujos. Si alguno se retrasa, no se le espera más.
  const visto = useSharedValue(0);
  useEffect(() => {
    const abrir = () => visto.set(withTiming(1, { duration: 420 }));
    const t = setTimeout(abrir, 4000);
    const { width, height } = Dimensions.get('window');
    pedirBar({ ancho: width, alto: height }).then(abrir);
    return () => clearTimeout(t);
  }, [visto]);
  const escena = useAnimatedStyle(() => ({ opacity: visto.get(), transform: [{ translateY: sube.get() }] }));

  const decir = (dice: string[], cuenta: boolean, obras: string[] = []) => {
    setCallado(false);
    setMomento({ es: 'charla', dice, va: 0, cuenta, obras });
  };
  const contar = () => {
    const { historia, vuelta } = otraHistoria();
    const obras = historia.obras ?? [];
    decir([...(vuelta ? [VUELTA] : []), ...parlamentos(historia), ...(obras.length ? [ensena(obras.length)] : [])], true, obras);
  };
  const ultimo = charla && momento.va === momento.dice.length - 1;
  const seguir = () => {
    if (!charla || ultimo) return contar();
    setCallado(false);
    setMomento({ ...momento, va: momento.va + 1 });
  };

  const [desde, hasta] = movil ? DIBUJO.movil : [0, DIBUJO.ancho];
  const capa = (arriba: number, hastaY: number) => ({ position: 'absolute', left: x + desde * k, top: y + arriba * k, width: (hasta - desde) * k, height: (hastaY - arriba) * k }) as const;
  const en = (p: number[]) => ({ x: x + p[0] * k, y: y + p[1] * k });
  // Ríe al rematar la historia, que es lo último que dice antes de enseñar las obras.
  const remata = charla && momento.va === momento.dice.length - (momento.obras.length ? 2 : 1);
  const gesto: Gesto = !charla || callado ? 'escucha' : remata ? 'rie' : 'habla';
  const caja = Victor.caja;
  const figura = { left: x + caja.x * k, top: y + caja.y * k };
  // Para el dedo cuenta lo que asoma por encima de la barra.
  const asoma = (DIBUJO.canto - 130 - caja.y) * k;

  return (
    <View style={estilos.todo} onLayout={medir}>
      <Animated.View style={[StyleSheet.absoluteFill, escena]}>
        <View style={[capa(0, DIBUJO.tapa), estilos.quieta]}>
          <Textura fuente={movil ? FONDO.movil : FONDO.ancho} />
        </View>
        <Reloj {...en(DIBUJO.reloj)} radio={DIBUJO.reloj[2] * k} />
        <Vapor {...en(DIBUJO.vapor[0])} k={k * 1.05} />
        <View style={[estilos.figura, figura]}>
          <Victor k={k} gesto={gesto} />
        </View>
        <View style={[capa(DIBUJO.arriba, DIBUJO.alto), estilos.quieta]}>
          <Textura fuente={movil ? BARRA.movil : BARRA.ancho} />
        </View>
        {DIBUJO.tazas.map((t, i) => (
          <Vapor key={i} {...en(t)} k={k * 0.62} fuerza={0.75} retraso={900 + i * 700} />
        ))}
        {!charla && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${NOMBRE}, el camarero`}
            aria-expanded={momento.es === 'invita'}
            onPress={() => setMomento({ es: momento.es === 'invita' ? 'nada' : 'invita' })}
            style={[estilos.figura, figura, { width: caja.ancho * k, height: asoma }]}
          />
        )}
        {momento.es === 'invita' && (
          <Animated.View entering={FadeInDown.duration(260)} style={[estilos.invita, { top: y + 1442 * k }]}>
            <Pressable accessibilityRole="button" onPress={() => decir([saludo()], false)} style={({ pressed }) => [estilosPapel.hoja, estilos.pregunta, pressed && { opacity: 0.85 }]}>
              <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilosPapel.fuerte, { fontSize: 20, lineHeight: 26 }]}>
                ¿Charlamos un rato?
              </Text>
            </Pressable>
          </Animated.View>
        )}
      </Animated.View>
      {momento.es === 'nada' && alto >= 480 && (
        // Bajo el canto de la barra, donde no pisa el rótulo del café.
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilosPapel.texto, estilos.aviso, { top: y + (DIBUJO.canto + 78) * k }]}>
          Toca a don Víctor para hablar con él
        </Text>
      )}
      {charla && (
        <Bocadillo
          texto={momento.dice[momento.va]}
          obras={ultimo ? momento.obras : []}
          atento={visible}
          medidas={panel}
          parte={momento.cuenta ? { va: momento.va + 1, de: momento.dice.length } : undefined}
          boton={ultimo ? CONTAR : 'Siga, siga…'}
          abajo={abajo}
          alPulsar={seguir}
          alAcabar={alAcabar}
          alCerrar={() => setMomento({ es: 'nada' })}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  // «clip» y no «hidden»: el dibujo sigue por debajo de la pantalla y, al enfocar un botón, el navegador lo desplazaba.
  todo: { flex: 1, overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden', backgroundColor: papel.noche },
  quieta: { pointerEvents: 'none' },
  figura: { position: 'absolute' },
  invita: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'box-none' },
  pregunta: { paddingHorizontal: 24, paddingVertical: 12, borderTopLeftRadius: 20, borderTopRightRadius: 26, borderBottomLeftRadius: 27, borderBottomRightRadius: 19 },
  aviso: { position: 'absolute', left: 24, right: 24, fontSize: 16, lineHeight: 21, color: '#f3dfa8', pointerEvents: 'none' },
});
