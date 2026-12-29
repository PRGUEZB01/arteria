import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ARTISTAS_PARA_FILTRAR, ARTISTAS_POR_MOVIMIENTO, type FiltrosArtista, filtrarArtistas } from '@/data/catalogo';
import { Filtro } from '@/ui/filtro';
import { IconoBajar, IconoSubir } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

type Campo = keyof FiltrosArtista;
type Opcion = { id: string; nombre: string };

const usadas = (campo: 'letra' | 'siglo') => new Set(ARTISTAS_PARA_FILTRAR.flatMap((a) => a[campo] as string[]));
const CAMPOS: Record<Campo, { nombre: string; todos: string; opciones: Opcion[] }> = {
  letra: { nombre: 'Letra', todos: 'Todas', opciones: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((l) => usadas('letra').has(l)).map((l) => ({ id: l, nombre: l })) },
  siglo: { nombre: 'Siglo', todos: 'Todos', opciones: ['XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'].filter((s) => usadas('siglo').has(s)).map((s) => ({ id: s, nombre: s })) },
  movimiento: { nombre: 'Movimiento', todos: 'Todos', opciones: ARTISTAS_POR_MOVIMIENTO.map((m) => ({ id: m.id, nombre: m.nombre })) },
};

interface Props {
  filtros: FiltrosArtista;
  alElegir: (f: FiltrosArtista) => void;
}

/** Tres botones: letra, siglo y movimiento. Al tocar uno, sus opciones salen debajo; al elegir, se recogen. */
export function FiltrosDeArtista({ filtros, alElegir }: Props) {
  const [abierto, setAbierto] = useState<Campo | null>(null);
  const elegir = (campo: Campo, id?: string) => {
    alElegir({ ...filtros, [campo]: id });
    setAbierto(null);
  };
  /** Solo se ofrecen las opciones que, con los otros filtros puestos, llevan a alguien. */
  const conAlguien = (campo: Campo) => {
    const quedan = new Set(filtrarArtistas(filtros, campo));
    const valen = new Set(ARTISTAS_PARA_FILTRAR.filter((a) => quedan.has(a.artista)).flatMap((a) => a[campo] as string[]));
    return CAMPOS[campo].opciones.filter((o) => valen.has(o.id));
  };
  return (
    <View style={estilos.bloque}>
      <View style={estilos.fila}>
        {(Object.keys(CAMPOS) as Campo[]).map((c) => {
          const elegida = CAMPOS[c].opciones.find((o) => o.id === filtros[c]);
          const suyo = abierto === c;
          const tinta = elegida || suyo ? color.luz : color.bruma;
          return (
            <Pressable
              key={c}
              accessibilityRole="button"
              accessibilityState={{ expanded: suyo }}
              accessibilityLabel={`${CAMPOS[c].nombre}: ${elegida?.nombre ?? CAMPOS[c].todos}. Cambiar`}
              onPress={() => setAbierto(suyo ? null : c)}
              style={[estilos.boton, c === 'movimiento' && { flex: 1.5 }, suyo && { borderBottomColor: color.luz }]}>
              <Text style={estilos.nombre}>{CAMPOS[c].nombre}</Text>
              <View style={estilos.elegido}>
                <Text style={[estilos.valor, elegida && { color: color.luz }]} numberOfLines={1}>
                  {elegida?.nombre ?? CAMPOS[c].todos}
                </Text>
                {suyo ? <IconoSubir tinta={tinta} medida={16} /> : <IconoBajar tinta={tinta} medida={16} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      {abierto && (
        <Animated.View key={abierto} entering={FadeIn.duration(220)} style={estilos.opciones}>
          <Filtro texto={CAMPOS[abierto].todos} activo={!filtros[abierto]} alPulsar={() => elegir(abierto)} />
          {conAlguien(abierto).map((o) =>
            abierto === 'letra' ? (
              <Pressable
                key={o.id}
                accessibilityRole="button"
                accessibilityLabel={`Letra ${o.nombre}`}
                accessibilityState={{ selected: filtros.letra === o.id }}
                onPress={() => elegir('letra', o.id)}
                style={({ pressed }) => [estilos.tecla, pressed && { opacity: 0.6 }]}>
                <Text style={[estilos.letra, filtros.letra === o.id && { color: color.luz }]}>{o.nombre}</Text>
              </Pressable>
            ) : (
              <Filtro key={o.id} texto={o.nombre} activo={filtros[abierto] === o.id} alPulsar={() => elegir(abierto, o.id)} />
            ),
          )}
        </Animated.View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: { marginTop: 12, width: '100%', maxWidth: 760, alignSelf: 'center' },
  fila: { flexDirection: 'row', columnGap: 18 },
  boton: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', minHeight: 54, borderBottomWidth: 1, borderBottomColor: color.linea },
  elegido: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 5 },
  nombre: { fontFamily: letra.texto, fontSize: 14, lineHeight: 17, color: color.bruma, textAlign: 'center' },
  valor: { flexShrink: 1, fontFamily: letra.titulo, fontSize: 18, lineHeight: 23, letterSpacing: -0.2, color: color.cal, textAlign: 'center' },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 22, rowGap: 2, paddingTop: 12 },
  tecla: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  letra: { fontFamily: letra.titulo, fontSize: 27, lineHeight: 32, color: color.cal, textAlign: 'center' },
});
