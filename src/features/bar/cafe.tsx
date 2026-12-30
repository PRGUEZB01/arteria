import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Ellipse, G, Path } from 'react-native-svg';

import { compositorDe } from '@/data/musica';
import { useMusica } from '@/features/musica/reproductor';
import { TOPE_LETRA } from '@/ui/tema';
import { Textura } from '@/ui/textura';

import { Boton } from './boton';
import type { Opcion } from './bocadillo';
import { colorDe, CUANDO, type Pedido, SORBOS, type Toca } from './comanda';
import { PLATILLO, TAZA, TERRON } from './dibujos';
import { estilosPapel, papel } from './papel';
import { sonarTaza } from './sonido';
import { Vapor } from './vapor';

/** El lienzo de `scripts/bar/cafe.py` y, dentro, por dónde se ve el interior de la taza. */
const LIENZO = { ancho: 400, alto: 260, apoyo: 244 };
const HUECO = { x: 200, y: 64, rx: 91, ry: 19.5 };
const TERRONES = [
  { x: 40, y: 164 },
  { x: 86, y: 176 },
  { x: 62, y: 146 },
];

const llevaOido = (segundo: number, toca: Toca | null) => (toca ? Math.max(0, segundo - toca.desde) : 0);

/** Llega poco a poco de un valor a otro. */
function useHacia(meta: number, ms: number) {
  const [valor, setValor] = useState(meta);
  const ahora = useRef(meta);
  useEffect(() => {
    const desde = ahora.current;
    if (desde === meta) return;
    const t0 = Date.now();
    let id = 0;
    const paso = () => {
      const t = Math.min(1, (Date.now() - t0) / ms);
      ahora.current = desde + (meta - desde) * t;
      setValor(ahora.current);
      if (t < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [meta, ms]);
  return valor;
}

/** El café, del color que se ha pedido. `bebido` va de 0, llena, a 1, vacía. */
function Liquido({ pedido, bebido }: { pedido: Pedido; bebido: number }) {
  const nivel = useHacia(bebido, 620);
  const baja = 5 + nivel * 40;
  const rx = HUECO.rx * (0.97 - nivel * 0.22);
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${LIENZO.ancho} ${LIENZO.alto}`} style={StyleSheet.absoluteFill}>
      <Defs>
        <ClipPath id="boca">
          <Ellipse cx={HUECO.x} cy={HUECO.y} rx={HUECO.rx} ry={HUECO.ry} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#boca)">
        <Ellipse cx={HUECO.x} cy={HUECO.y + baja} rx={rx} ry={HUECO.ry} fill={colorDe(pedido.cafe, pedido.leche)} stroke={papel.tinta} strokeWidth={4} />
        <Path d={`M${HUECO.x - rx * 0.66} ${HUECO.y + baja - 6}Q${HUECO.x - rx * 0.4} ${HUECO.y + baja - 14} ${HUECO.x - 4} ${HUECO.y + baja - 14.5}`} fill="none" stroke="#fff2d6" strokeWidth={4} strokeLinecap="round" opacity={0.45} />
      </G>
    </Svg>
  );
}

/** Lo que tarda un sorbo: levantar la taza, beber y dejarla. */
const SORBO = { sube: 460, bebe: 700, baja: 420 };

/** La taza servida sobre la barra. Cada toque es un sorbo: se levanta del platillo, se acerca, baja el café y vuelve a su sitio. */
export function Taza({ x, y, k, pedido, sorbos, alBeber }: { x: number; y: number; k: number; pedido: Pedido; sorbos: number; alBeber: () => void }) {
  const quieto = useReducedMotion();
  const alza = useSharedValue(0);
  const enMano = useAnimatedStyle(() => {
    const a = alza.get();
    return { transform: [{ translateY: -a * 118 * k }, { scale: 1 + a * 0.5 }, { rotateZ: `${-a * 13}deg` }] };
  });
  const relojes = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => relojes.current.forEach(clearTimeout), []);
  const vacia = sorbos >= SORBOS;
  const beber = () => {
    // Hasta que no se deja en el platillo no se puede dar otro.
    if (vacia || relojes.current.length) return;
    const { sube, bebe, baja } = quieto ? { sube: 0, bebe: 0, baja: 0 } : SORBO;
    if (!quieto)
      alza.set(withSequence(withTiming(1, { duration: sube, easing: Easing.out(Easing.cubic) }), withTiming(1, { duration: bebe }), withTiming(0, { duration: baja, easing: Easing.in(Easing.quad) })));
    relojes.current = [
      setTimeout(alBeber, sube + 60),
      setTimeout(() => {
        relojes.current = [];
        sonarTaza();
      }, sube + bebe + baja),
    ];
  };
  const [w, h] = [LIENZO.ancho * k, LIENZO.alto * k];
  return (
    <Animated.View entering={FadeInDown.duration(420)} style={{ position: 'absolute', left: x - w / 2, top: y - LIENZO.apoyo * k, width: w, height: h }}>
      <Textura fuente={PLATILLO} />
      {TERRONES.slice(0, pedido.azucar).map((t, i) => (
        <View key={i} style={{ position: 'absolute', left: t.x * k, top: t.y * k, width: 60 * k, height: 45 * k }}>
          <Textura fuente={TERRON} />
        </View>
      ))}
      <Animated.View style={[StyleSheet.absoluteFill, enMano]}>
        <Textura fuente={TAZA} />
        <Liquido pedido={pedido} bebido={sorbos / SORBOS} />
        {!vacia && <Vapor x={HUECO.x * k} y={(HUECO.y + 6) * k} k={k * 0.95} fuerza={1 - (sorbos / SORBOS) * 0.6} />}
      </Animated.View>
      <Pressable accessibilityRole="button" accessibilityLabel={vacia ? 'Taza vacía' : 'Dar un sorbo'} disabled={vacia} onPress={beber} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

const pose = (opacity: number, x: number, y: number, scale: number, giro: number) => ({ opacity, transform: [{ translateX: x }, { translateY: y }, { scale }, { rotateZ: `${giro}deg` }] });

/** Un comentario que sale de don Víctor, se queda el tiempo de leerlo y se va flotando. */
function Suelto({ texto, sitio, sube }: { texto: string; sitio: Sitio; sube: number }) {
  const quieto = useReducedMotion();
  const { lado } = sitio;
  const nace = -lado * 46;
  return (
    <Animated.View
      aria-live="polite"
      style={[
        estilos.suelto,
        { left: sitio.x, width: sitio.ancho, bottom: sitio.abajo, transformOrigin: lado > 0 ? 'left bottom' : lado < 0 ? 'right bottom' : 'bottom' },
        {
          animationName: quieto
            ? { '0%': { opacity: 0 }, '6%': { opacity: 1 }, '92%': { opacity: 1 }, '100%': { opacity: 0 } }
            : { '0%': pose(0, nace, 46, 0.35, lado * -4), '7%': pose(1, 0, 0, 1, 0), '45%': pose(1, lado * 4, -sube * 0.2, 1, 0.7), '80%': pose(1, lado * 2, -sube * 0.42, 1, -0.5), '100%': pose(0, lado * 12, -sube, 0.96, 2) },
          animationDuration: 4600 + texto.length * 62,
          animationTimingFunction: 'ease-in-out',
          animationFillMode: 'both',
        } as object,
      ]}>
      <View style={[estilosPapel.hoja, estilos.nube]}>
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilosPapel.texto, { fontSize: 16, lineHeight: 21 }]}>
          {texto}
        </Text>
      </View>
      {/* Va por encima de la hoja, para que se abra en ella y no le caiga su sombra. */}
      <Svg width={26} height={18} viewBox="0 0 26 18" style={{ alignSelf: lado > 0 ? 'flex-start' : lado < 0 ? 'flex-end' : 'center', marginHorizontal: 26, marginTop: -3, position: 'relative', zIndex: 1 }}>
        <Path d={lado < 0 ? 'M4 0C6 7 12 13 23 16C16 11 16 5 17 0Z' : 'M22 0C20 7 14 13 3 16C10 11 10 5 9 0Z'} fill={papel.hoja} />
        <Path d={lado < 0 ? 'M4 1C6 7 12 13 23 16C16 11 16 5 17 1' : 'M22 1C20 7 14 13 3 16C10 11 10 5 9 1'} fill="none" stroke={papel.tinta} strokeWidth={3} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

/** Dónde se lee un comentario: a un lado de don Víctor (`lado` -1 o 1) o, si no cabe, encima (0). */
export interface Sitio {
  x: number;
  ancho: number;
  abajo: number;
  lado: -1 | 0 | 1;
}

/** Algo que dice don Víctor fuera de turno, por lo que hace quien toma el café. */
export interface Aviso {
  texto: string;
}

/** Va soltando comentarios según avanza la música: si se pausa, se calla. Un `aviso` nuevo pasa por delante. */
export function Comentarios({ dice, toca, aviso, sitios, sube, alHablar, alDecir }: { dice: string[]; toca: Toca | null; aviso?: Aviso; sitios: Sitio[]; sube: number; alHablar: (habla: boolean) => void; alDecir: (texto: string) => void }) {
  const va = useMusica((m) => CUANDO.filter((s) => s <= llevaOido(m.segundo, toca)).length);
  // Se dice lo último que haya llegado, sea lo que toca por la música o un aviso.
  const [antes, setAntes] = useState({ va, aviso, avisa: Boolean(aviso), n: 0 });
  if (antes.va !== va || antes.aviso !== aviso) setAntes({ va, aviso, avisa: Boolean(aviso) && antes.aviso !== aviso, n: antes.n + 1 });
  const texto = antes.avisa ? antes.aviso?.texto : dice[antes.va];
  const { n } = antes;
  useEffect(() => {
    if (!texto) return;
    alHablar(true);
    alDecir(texto);
    const t = setTimeout(() => alHablar(false), 900 + texto.length * 42);
    return () => clearTimeout(t);
  }, [texto, n, alHablar, alDecir]);
  return texto ? <Suelto key={n} texto={texto} sitio={sitios[n % sitios.length]} sube={sube} /> : null;
}

/** Qué suena y lo que se puede hacer: levantarse y, con la taza vacía, pedir otra. */
export function Cuenta({ toca, ancho, abajo, bajo, opciones }: { toca: Toca | null; ancho: number; abajo: number; bajo: boolean; opciones: Opcion[] }) {
  const lineas = toca ? [toca.pieza.obra, toca.parte === 'Completo' ? compositorDe(toca.pieza).nombre : `${compositorDe(toca.pieza).corto}. ${toca.parte}`, toca.pieza.interprete.startsWith('Grabación') ? toca.pieza.interprete : `Toca: ${toca.pieza.interprete}`] : ['Hoy no hay música', 'Sin conexión no llega. El café, sí.'];
  return (
    <Animated.View entering={FadeInDown.duration(320)} style={[estilosPapel.hoja, estilos.cuenta, bajo && estilos.cuentaBaja, { bottom: abajo, width: Math.min(ancho - 20, bajo ? 640 : 400) }]}>
      <View style={bajo && { flex: 1 }}>
        {lineas.map((t, i) => (
          <Text key={i} maxFontSizeMultiplier={TOPE_LETRA} numberOfLines={bajo ? 1 : 2} style={[i ? estilosPapel.texto : estilosPapel.fuerte, i ? { fontSize: 14, lineHeight: 18 } : { fontSize: 16, lineHeight: 21 }]}>
            {t}
          </Text>
        ))}
      </View>
      <View style={estilos.opciones}>
        {opciones.map((o) => (
          <Boton key={o.texto} {...o} menudo={opciones.length > 1 && ancho < 480} />
        ))}
      </View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  suelto: { position: 'absolute', pointerEvents: 'none' },
  nube: { paddingHorizontal: 16, paddingVertical: 11, borderTopLeftRadius: 22, borderTopRightRadius: 28, borderBottomLeftRadius: 27, borderBottomRightRadius: 20 },
  cuenta: { position: 'absolute', alignSelf: 'center', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 14, borderTopLeftRadius: 20, borderTopRightRadius: 26, borderBottomLeftRadius: 27, borderBottomRightRadius: 19 },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  cuentaBaja: { flexDirection: 'row', paddingTop: 7, paddingBottom: 9 },
});
