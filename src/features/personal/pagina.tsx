import { useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedRef, useScrollViewOffset } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoAnterior } from '@/ui/iconos';
import { Pared } from '@/ui/pared';
import { color, letra } from '@/ui/tema';

export interface Hueco {
  /** Ancho útil, sin márgenes. */
  contenido: number;
  alto: number;
  scroll: SharedValue<number>;
  /** Donde termina la cabecera de la página. */
  arriba: number;
}

interface Props {
  titulo: string;
  /** Pantalla a la que se vuelve si no hay ninguna anterior. Sin ella no hay botón de volver. */
  volverA?: '/coleccion' | '/favoritos' | '/artistas';
  derecha?: ReactNode;
  /** Va entre el título y el contenido, y cuenta para medir dónde empieza el muro. */
  cabecera?: (contenido: number) => ReactNode;
  children: (hueco: Hueco) => ReactNode;
}

/** Página con la pared azul y un título, para todo lo que guarda cada persona. */
export function Pagina({ titulo, volverA, derecha, cabecera, children }: Props) {
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const lista = useAnimatedRef<Animated.ScrollView>();
  const scroll = useScrollViewOffset(lista);
  const [hueco, setHueco] = useState({ ancho: 0, alto: 0 });
  const [altoCabecera, setAltoCabecera] = useState(120);
  const contenido = Math.min(hueco.ancho, 1100) - 28;
  return (
    <View style={estilos.pagina} onLayout={(e) => setHueco({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}>
      <Pared style={StyleSheet.absoluteFill} />
      {hueco.ancho > 0 && (
        <Animated.ScrollView
          ref={lista}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: margen.top + 8, paddingBottom: margen.bottom + 110, paddingHorizontal: 14 }}>
          <View style={{ width: contenido, alignSelf: 'center' }}>
            <View onLayout={(e) => setAltoCabecera(e.nativeEvent.layout.height)} style={{ paddingBottom: 14 }}>
              <View style={estilos.barra}>
                <View style={estilos.lado}>
                  {volverA && (
                    <BotonRedondo etiqueta="Volver" alPulsar={() => (router.canGoBack() ? router.back() : router.replace(volverA))}>
                      <IconoAnterior tinta={color.oroClaro} />
                    </BotonRedondo>
                  )}
                </View>
                <Text style={estilos.titulo} accessibilityRole="header" numberOfLines={2}>
                  {titulo}
                </Text>
                <View style={estilos.lado}>{derecha}</View>
              </View>
              {cabecera?.(contenido)}
            </View>
            {children({ contenido, alto: hueco.alto, scroll, arriba: altoCabecera + margen.top + 8 })}
          </View>
        </Animated.ScrollView>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: color.noche },
  barra: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  lado: { width: 44 },
  titulo: { flex: 1, fontFamily: letra.titulo, fontSize: 30, lineHeight: 34, color: color.oroClaro, textAlign: 'center' },
});

/** Textos comunes de estas páginas. */
export const personalEstilos = StyleSheet.create({
  cuenta: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.beige },
  subtitulo: { fontFamily: letra.titulo, fontSize: 25, lineHeight: 29, color: color.oroClaro },
  botones: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  nota: { fontFamily: letra.texto, fontSize: 14, lineHeight: 20, color: color.beige },
});
