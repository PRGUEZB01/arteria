import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { aniosDe, artistaPorId, caraDe } from '@/data/catalogo';
import type { Artista, Relacion, TipoRelacion } from '@/data/tipos';
import { Cuadro } from '@/ui/cuadro';
import { useIdentificador } from '@/ui/identificador';
import { color, letra, TOPE_LETRA } from '@/ui/tema';

import { CENTRO, dibujar, type Nodo } from './dibujo';

const MINIMO = 332;

/** Trato directo, línea continua. Influencia a distancia, a rayas. Contemporáneos, a puntos. */
const TRAZO: Record<TipoRelacion, string | undefined> = {
  maestro: undefined,
  discipulo: undefined,
  influencia: '7 6',
  influyo: '7 6',
  contemporaneo: '1 7',
};

function Pieza({ nodo, elegido, alPulsar }: { nodo: Nodo; elegido: boolean; alPulsar: () => void }) {
  const { relacion } = nodo;
  const artista = relacion.artista ? artistaPorId(relacion.artista) : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: elegido }}
      accessibilityLabel={`Qué lo une con ${relacion.nombre}`}
      onPress={alPulsar}
      style={artista ? estilos.retrato : [estilos.placa, { height: nodo.alto }, elegido && estilos.placaElegida]}>
      {artista && (
        <View style={estilos.cuadro}>
          {elegido && <View style={estilos.halo} />}
          <Cuadro pieza={caraDe(artista)} ancho={76} alto={82} grosor={7} />
        </View>
      )}
      <Text
        maxFontSizeMultiplier={TOPE_LETRA}
        style={[artista ? estilos.nombre : estilos.nombrePlaca, elegido && { color: color.oroClaro }]}
        numberOfLines={artista ? 2 : 4}>
        {relacion.nombre}
      </Text>
    </Pressable>
  );
}

interface Props {
  artista: Artista;
  relaciones: Relacion[];
  ancho: number;
  elegida: Relacion | null;
  alElegir: (r: Relacion) => void;
  alCentro: () => void;
}

/** Árbol de un artista: arriba, de quién aprendió; a los lados, su tiempo; abajo, a quién influyó. */
export function Arbol({ artista, relaciones, ancho: disponible, elegida, alElegir, alCentro }: Props) {
  // En pantallas muy estrechas el árbol se dibuja a su medida mínima y se reduce entero.
  const ancho = Math.max(MINIMO, disponible);
  const escala = disponible / ancho;
  const { alto, centro, nodos, troncos, rotulos } = dibujar(relaciones, ancho, artista.nombre);
  const id = useIdentificador();
  const suyo = nodos.find((n) => n.relacion === elegida);
  const dibujo = (
    <View style={{ width: ancho, height: alto, transform: [{ scale: escala }], transformOrigin: 'top left' }}>
      <Animated.View entering={FadeIn.duration(700).delay(150)} style={StyleSheet.absoluteFill}>
        <Svg width={ancho} height={alto}>
          <Defs>
            <RadialGradient id={id} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color.luz} stopOpacity={0.42} />
              <Stop offset="0.5" stopColor={color.paredIluminada} stopOpacity={0.26} />
              <Stop offset="1" stopColor={color.paredIluminada} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={centro.x} cy={centro.y + CENTRO.cuadro / 2} rx={170} ry={150} fill={`url(#${id})`} />
          {troncos.map((d) => (
            <Path key={d} d={d} fill="none" stroke={color.oro} strokeOpacity={elegida ? 0.35 : 0.9} strokeWidth={2} strokeLinecap="round" />
          ))}
          {nodos.map((n) => (
            <Path
              key={n.relacion.nombre + n.relacion.tipo}
              d={n.linea}
              fill="none"
              stroke={color.oro}
              strokeOpacity={elegida ? 0.35 : 0.9}
              strokeWidth={n.relacion.tipo === 'contemporaneo' ? 2.4 : 1.6}
              strokeDasharray={TRAZO[n.relacion.tipo]}
              strokeLinecap="round"
            />
          ))}
          {suyo && (
            <Path
              d={suyo.camino}
              fill="none"
              stroke={color.oroClaro}
              strokeWidth={3}
              strokeDasharray={TRAZO[suyo.relacion.tipo]}
              strokeLinecap="round"
            />
          )}
        </Svg>
      </Animated.View>
      {rotulos.map((r) => (
        <Text maxFontSizeMultiplier={TOPE_LETRA} key={r.texto + r.x} style={[estilos.rotulo, { left: r.x - 110, top: r.y }]}>
          {r.texto}
        </Text>
      ))}
      <Animated.View entering={ZoomIn.duration(420)} style={[estilos.centro, { left: centro.x - CENTRO.ancho / 2, top: centro.y }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Ficha de ${artista.nombre}`} onPress={alCentro} style={estilos.retrato}>
          <View style={[estilos.cuadro, { height: CENTRO.cuadro }]}>
            <Cuadro pieza={caraDe(artista)} ancho={104} alto={CENTRO.cuadro} grosor={10} />
          </View>
          <Text
            maxFontSizeMultiplier={TOPE_LETRA}
            style={[estilos.nombreCentro, artista.nombre.length > 20 && { fontSize: 18 }]}
            numberOfLines={2}>
            {artista.nombre}
          </Text>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.anios}>
            {aniosDe(artista)}
          </Text>
        </Pressable>
      </Animated.View>
      {nodos.map((n, i) => (
        <Animated.View
          key={n.relacion.nombre + n.relacion.tipo}
          entering={FadeIn.duration(420).delay(220 + i * 45)}
          style={{ position: 'absolute', left: n.x - n.ancho / 2, top: n.y, width: n.ancho, height: n.alto }}>
          <Pieza nodo={n} elegido={n.relacion === elegida} alPulsar={() => alElegir(n.relacion)} />
        </Animated.View>
      ))}
    </View>
  );
  return <View style={{ width: disponible, height: alto * escala }}>{dibujo}</View>;
}

const estilos = StyleSheet.create({
  retrato: { alignItems: 'center' },
  cuadro: { height: 82, justifyContent: 'flex-end', alignItems: 'center' },
  halo: { position: 'absolute', left: 8, right: 8, top: 8, bottom: 8, boxShadow: '0px 0px 22px 8px rgba(255, 223, 159, 0.55)' },
  nombre: { fontFamily: letra.textoFuerte, fontSize: 14, lineHeight: 17, color: color.marfil, textAlign: 'center', marginTop: 6 },
  placa: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    backgroundColor: '#1a2c47',
    borderWidth: 1,
    borderColor: color.oroOscuro,
  },
  placaElegida: { borderColor: color.oroClaro, backgroundColor: '#3a2a12' },
  nombrePlaca: { fontFamily: letra.texto, fontSize: 14, lineHeight: 16, color: color.marfil, textAlign: 'center' },
  centro: { position: 'absolute', width: CENTRO.ancho },
  nombreCentro: { fontFamily: letra.titulo, fontSize: 20, lineHeight: 21, color: color.oroClaro, textAlign: 'center', marginTop: 7 },
  anios: { fontFamily: letra.texto, fontSize: 14, lineHeight: 18, color: color.beige },
  rotulo: {
    position: 'absolute',
    width: 220,
    height: 24,
    fontFamily: letra.texto,
    fontSize: 14,
    lineHeight: 20,
    color: color.beige,
    textAlign: 'center',
  },
});
