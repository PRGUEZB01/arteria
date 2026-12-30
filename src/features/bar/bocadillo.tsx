import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useDialogo } from '@/ui/dialogo';
import { IconoCerrar } from '@/ui/iconos';
import { TOPE_LETRA } from '@/ui/tema';

import { estilosPapel, papel } from './papel';

export const NOMBRE = 'Don Víctor Quintanar';
/** Cada cuánto dice otro poquito, y cuántas letras. Algo más rápido que hablando, para que no haya que esperarle. */
const RITMO = { cada: 40, letras: 2 };

/** Las letras que lleva dichas. Se para un instante en los puntos y las comas, como quien toma aire. */
function useDicho(texto: string, alAcabar: () => void) {
  const quieto = useReducedMotion();
  const [dicho, setDicho] = useState(quieto ? texto.length : 0);
  const falta = dicho < texto.length;
  useEffect(() => {
    if (!falta) {
      alAcabar();
      return;
    }
    const ultima = texto[dicho - 1] ?? '';
    const pausa = /[.!?…]/.test(ultima) && texto[dicho] === ' ' ? 330 : /[,;:]/.test(ultima) ? 130 : 0;
    // Avanza hasta después del siguiente signo, sin saltárselo: así la pausa cae en su sitio.
    const trozo = texto.slice(dicho, dicho + RITMO.letras);
    const signo = trozo.search(/[.,;:!?…]/);
    const t = setTimeout(() => setDicho(dicho + (signo >= 0 ? signo + 1 : RITMO.letras)), RITMO.cada + pausa);
    return () => clearTimeout(t);
  }, [dicho, falta, texto, alAcabar]);
  return [dicho, () => setDicho(texto.length)] as const;
}

/** Lo que va diciendo. El texto está entero desde el principio, pero transparente: ni salta de línea ni se lo pierde un lector de pantalla. */
function Dicho({ texto, letra, alAcabar }: { texto: string; letra: number; alAcabar: () => void }) {
  const [dicho, deGolpe] = useDicho(texto, alAcabar);
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={estilos.centro} showsVerticalScrollIndicator={false}>
      <Pressable onPress={deGolpe} style={estilos.todo} aria-hidden={dicho >= texto.length} tabIndex={-1} />
      <Text style={[estilosPapel.texto, { fontSize: letra, lineHeight: Math.round(letra * 1.36), pointerEvents: 'none' }]}>
        {texto.slice(0, dicho)}
        <Text style={{ color: 'transparent' }}>{texto.slice(dicho)}</Text>
      </Text>
    </ScrollView>
  );
}

interface Props {
  texto: string;
  medidas: { ancho: number; altura: number };
  /** Por qué parte de la historia va. Sin él, aún no ha empezado ninguna. */
  parte?: { va: number; de: number };
  boton: string;
  abajo: number;
  alPulsar: () => void;
  alAcabar: () => void;
  alCerrar: () => void;
}

/** El bocadillo de don Víctor: su nombre, lo que cuenta y un botón para seguir. */
export function Bocadillo({ texto, medidas, parte, boton, abajo, alPulsar, alAcabar, alCerrar }: Props) {
  const dialogo = useDialogo(`Conversación con ${NOMBRE}`, alCerrar);
  const bajo = medidas.altura < 260;
  const cuerpo = bajo ? 16 : medidas.ancho > 800 ? 24 : medidas.ancho > 600 ? 20 : 18.5;
  return (
    <Animated.View entering={FadeInDown.duration(320)} {...dialogo} style={[estilos.sitio, { bottom: abajo, width: medidas.ancho, height: medidas.altura }]}>
      <View style={[estilosPapel.hoja, estilos.hoja]} />
      {/* El pico, que señala a quien habla. */}
      <Svg width={46} height={30} viewBox="0 0 46 30" style={estilos.pico}>
        <Path d="M13 30C16 20 13 11 4 2C20 8 33 18 41 30Z" fill={papel.hoja} />
        <Path d="M12.5 28.5C16 20 13 11 4 2C20 8 33 18 41.5 28.5" fill="none" stroke={papel.tinta} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
      <View style={estilos.nombre}>
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilosPapel.fuerte, { fontSize: 16, lineHeight: 20 }]} accessibilityRole="header">
          {NOMBRE}
        </Text>
      </View>
      <View style={estilos.cerrar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar la conversación" onPress={alCerrar} style={({ pressed }) => [estilos.aspa, pressed && { opacity: 0.5 }]}>
          <IconoCerrar tinta={papel.tinta} />
        </Pressable>
      </View>
      <Animated.View key={texto} entering={FadeIn.duration(180)} style={[estilos.dentro, bajo && { paddingTop: 20 }]} aria-live="polite">
        <Dicho texto={texto} letra={cuerpo} alAcabar={alAcabar} />
      </Animated.View>
      <View style={[estilos.pie, bajo && { paddingBottom: 6 }]}>
        {parte && (
          <View style={estilos.puntos} role="img" accessibilityLabel={`Parte ${parte.va} de ${parte.de}`}>
            {Array.from({ length: parte.de }, (_, i) => (
              <View key={i} style={[estilos.punto, i < parte.va && { backgroundColor: papel.teja }]} />
            ))}
          </View>
        )}
        <Pressable accessibilityRole="button" onPress={alPulsar} style={({ pressed }) => [estilos.boton, pressed && { transform: [{ translateY: 2 }], opacity: 0.9 }]}>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilosPapel.fuerte, { fontSize: 17, lineHeight: 22 }]}>
            {boton}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  sitio: { position: 'absolute', alignSelf: 'center' },
  hoja: { ...StyleSheet.absoluteFill, borderTopLeftRadius: 26, borderTopRightRadius: 34, borderBottomLeftRadius: 36, borderBottomRightRadius: 24 },
  pico: { position: 'absolute', top: -26, left: '50%', marginLeft: 88 },
  nombre: {
    position: 'absolute',
    top: -17,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 6,
    backgroundColor: papel.ocre,
    borderWidth: 3,
    borderColor: papel.tinta,
    borderTopLeftRadius: 13,
    borderTopRightRadius: 9,
    borderBottomLeftRadius: 9,
    borderBottomRightRadius: 14,
    zIndex: 1,
  },
  cerrar: { position: 'absolute', top: 5, right: 7, zIndex: 2 },
  aspa: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dentro: { flex: 1, paddingTop: 28, paddingHorizontal: 22 },
  centro: { flexGrow: 1, justifyContent: 'center', paddingVertical: 4, width: '100%', maxWidth: 720, alignSelf: 'center' },
  todo: { ...StyleSheet.absoluteFill },
  pie: { alignItems: 'center', gap: 9, paddingTop: 6, paddingBottom: 15 },
  puntos: { flexDirection: 'row', gap: 7 },
  punto: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(43, 19, 10, 0.22)' },
  boton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 22,
    backgroundColor: papel.ocre,
    borderWidth: 2.5,
    borderColor: papel.tinta,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 11,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 17,
    boxShadow: '0px 3px 0px #2b130a',
  },
});
