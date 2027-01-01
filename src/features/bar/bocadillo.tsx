import { Link } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { obraPorId, piezaDeObra } from '@/data/catalogo';
import { Cuadro } from '@/ui/cuadro';
import { useDialogo } from '@/ui/dialogo';
import { IconoCerrar } from '@/ui/iconos';
import { TOPE_LETRA } from '@/ui/tema';

import { Boton } from './boton';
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
function Dicho({ texto, letra, alAcabar, children }: { texto: string; letra: number; alAcabar: () => void; children?: ReactNode }) {
  const [dicho, deGolpe] = useDicho(texto, alAcabar);
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={estilos.centro} showsVerticalScrollIndicator={false}>
      <Pressable onPress={deGolpe} style={estilos.todo} aria-hidden={dicho >= texto.length} tabIndex={-1} />
      <Text style={[estilosPapel.texto, { fontSize: letra, lineHeight: Math.round(letra * 1.36), pointerEvents: 'none' }]}>
        {texto.slice(0, dicho)}
        <Text style={{ color: 'transparent' }}>{texto.slice(dicho)}</Text>
      </Text>
      {children}
    </ScrollView>
  );
}

/**
 * Las obras de las que ha hablado, con su marco. Al tocar una se abre su ficha, y al volver sigue la charla.
 * `alLado`: con el móvil en horizontal no caben debajo de la frase, y van a su derecha con el título al lado.
 */
function Obras({ ids, medidas, alLado }: { ids: string[]; medidas: { ancho: number; altura: number }; alLado: boolean }) {
  const obras = ids.flatMap((id) => obraPorId(id) ?? []);
  const w = alLado ? (obras.length > 1 ? 104 : 150) : Math.floor(Math.min((medidas.ancho - 56) / obras.length - 12, 190));
  // Lo que ocupan la frase (una línea si es ancho), el título, los puntos y el botón.
  const h = Math.max(62, medidas.altura - (alLado ? 92 : medidas.ancho > 600 ? 206 : 232));
  return (
    <Animated.View entering={FadeInDown.delay(250).duration(420)} style={[estilos.obras, alLado && estilos.obrasAlLado]}>
      {obras.map((obra) => (
        // `asChild` no pasa los estilos que son una función: por eso este es fijo.
        <Link key={obra.id} href={{ pathname: '/obra/[id]', params: { id: obra.id } }} asChild>
          <Pressable accessibilityLabel={`Ver ${obra.titulo}`} style={alLado ? estilos.enLinea : { width: w, alignItems: 'center', justifyContent: 'flex-end' }}>
            <Cuadro pieza={piezaDeObra(obra)} ancho={w} alto={h} grosor={9} />
            <Text maxFontSizeMultiplier={TOPE_LETRA} numberOfLines={alLado ? 4 : 2} style={[estilosPapel.fuerte, estilos.titulo, alLado && { marginTop: 0, maxWidth: obras.length > 1 ? 84 : 130 }]}>
              {obra.titulo_corto ?? obra.titulo}
            </Text>
          </Pressable>
        </Link>
      ))}
    </Animated.View>
  );
}

/** Lo que se le puede contestar. `claro`: menos importante, o ya visto. */
export interface Opcion {
  texto: string;
  alPulsar: () => void;
  claro?: boolean;
  icono?: ReactNode;
  etiqueta?: string;
}

interface Props {
  texto: string;
  /** Obras de la app que se enseñan debajo de lo que dice. */
  obras: string[];
  medidas: { ancho: number; altura: number };
  /** Falso cuando otra pantalla tapa el bar. */
  atento: boolean;
  /** Por qué parte de la historia va. Sin él, aún no ha empezado ninguna. */
  parte?: { va: number; de: number };
  opciones: Opcion[];
  abajo: number;
  alAcabar: () => void;
  alCerrar: () => void;
}

/** El bocadillo de don Víctor: su nombre, lo que cuenta y lo que se le puede contestar. */
export function Bocadillo({ texto, obras, atento, medidas, parte, opciones, abajo, alAcabar, alCerrar }: Props) {
  const dialogo = useDialogo(`Conversación con ${NOMBRE}`, alCerrar, atento);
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
      <Animated.View key={texto} entering={FadeIn.duration(180)} style={[estilos.dentro, bajo && { paddingTop: 20 }, bajo && obras.length > 0 && estilos.fila]} aria-live="polite">
        <Dicho texto={texto} letra={obras.length && !bajo ? Math.min(cuerpo, 19) : cuerpo} alAcabar={alAcabar}>
          {obras.length > 0 && !bajo && <Obras ids={obras} medidas={medidas} alLado={false} />}
        </Dicho>
        {obras.length > 0 && bajo && <Obras ids={obras} medidas={medidas} alLado />}
      </Animated.View>
      <View style={[estilos.pie, bajo && { paddingBottom: 6 }]}>
        {parte && (
          <View style={estilos.puntos} role="img" accessibilityLabel={`Parte ${parte.va} de ${parte.de}`}>
            {Array.from({ length: parte.de }, (_, i) => (
              <View key={i} style={[estilos.punto, i < parte.va && { backgroundColor: papel.teja }]} />
            ))}
          </View>
        )}
        <View style={estilos.opciones}>
          {opciones.map((o) => (
            <Boton key={o.texto} {...o} menudo={opciones.length > 5 && medidas.altura < 340 && medidas.ancho < 600} />
          ))}
        </View>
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
  obras: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 12, marginTop: 10 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingRight: 46 },
  obrasAlLado: { marginTop: 0, alignItems: 'center', gap: 18 },
  enLinea: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titulo: { fontSize: 15, lineHeight: 18, marginTop: 6, textAlign: 'center', textDecorationLine: 'underline' },
  pie: { alignItems: 'center', gap: 9, paddingTop: 6, paddingBottom: 15 },
  puntos: { flexDirection: 'row', gap: 7 },
  punto: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(43, 19, 10, 0.22)' },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 9, paddingHorizontal: 10 },
});
