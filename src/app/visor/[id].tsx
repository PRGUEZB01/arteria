import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { obraPorId, paraVisor } from '@/data/catalogo';
import { anotarVisita } from '@/data/guardado';
import { ImagenAmpliable } from '@/features/visor/imagen-ampliable';
import { BotonRedondo } from '@/ui/boton-redondo';
import { useDialogo } from '@/ui/dialogo';
import { IconoCerrar } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

/** Ventana flotante para ver una obra de cerca. */
export default function Visor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const vista = paraVisor(id);

  const cerrar = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const dialogo = useDialogo(vista?.pieza.titulo ?? 'Imagen ampliada', cerrar);

  // Ampliar una obra cuenta como visita. Los retratos de artistas no se anotan.
  useEffect(() => {
    if (obraPorId(id)) anotarVisita(id);
  }, [id]);

  const lateral = width >= 640 && width > height;
  const bajo = height < 480;
  const hueco = width < 600 || bajo ? 10 : 32;

  return (
    <View
      style={[
        estilos.fondo,
        {
          paddingTop: margen.top + hueco,
          paddingBottom: margen.bottom + hueco,
          paddingLeft: margen.left + hueco,
          paddingRight: margen.right + hueco,
        },
      ]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={cerrar} aria-hidden tabIndex={-1} />
      <Animated.View {...dialogo} entering={ZoomIn.duration(320)} style={[estilos.ventana, lateral && estilos.ventanaLateral]}>
        {vista ? (
          <>
            <ImagenAmpliable
              alCerrar={cerrar}
              fuente={vista.pieza.fuente}
              miniatura={vista.pieza.miniatura}
              proporcion={vista.pieza.proporcion}
              descripcion={`${vista.pieza.titulo}, ${vista.autor}`}
            />
            <ScrollView
              style={[estilos.datos, lateral && estilos.datosLateral, lateral && bajo && { width: 300 }]}
              contentContainerStyle={lateral ? estilos.contenidoLateral : estilos.contenido}>
              <Text style={estilos.titulo} accessibilityRole="header">
                {vista.pieza.titulo}
              </Text>
              <Text style={estilos.artista}>{vista.autor}</Text>
              {vista.lineas.filter(Boolean).map((l) => (
                <Text key={l} style={estilos.linea}>
                  {l}
                </Text>
              ))}
              <View style={estilos.enlaces}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.dismissTo(vista.ficha)}
                  style={[estilos.enlace, estilos.principal]}>
                  <Text style={[estilos.enlaceTexto, { color: color.tinta }]}>Leer la ficha completa</Text>
                </Pressable>
                <Link href={vista.derechos.web_origen as `https://${string}`} target="_blank" style={[estilos.enlace, estilos.enlaceTexto]}>
                  Ver la web de origen de la foto
                </Link>
                {vista.fichaMuseo && (
                  <Link href={vista.fichaMuseo as `https://${string}`} target="_blank" style={[estilos.enlace, estilos.enlaceTexto]}>
                    Ver la página del museo
                  </Link>
                )}
              </View>
              <Text style={estilos.credito}>
                Obra auténtica. {vista.derechos.autor_fotografia ? `Foto: ${vista.derechos.autor_fotografia}. ` : ''}
                {vista.derechos.institucion_origen},{' '}
                <Link href={vista.derechos.url_licencia as `https://${string}`} target="_blank" style={estilos.licencia}>
                  {vista.derechos.licencia}
                </Link>
                .
              </Text>
            </ScrollView>
          </>
        ) : (
          <View style={estilos.contenido}>
            <Text style={estilos.titulo}>Esta obra no está en la colección</Text>
          </View>
        )}
        <View style={estilos.cerrar}>
          <BotonRedondo etiqueta="Cerrar" alPulsar={cerrar}>
            <IconoCerrar tinta={color.oroClaro} />
          </BotonRedondo>
        </View>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(5, 10, 19, 0.82)' },
  ventana: {
    flex: 1,
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
    backgroundColor: '#0f1c30',
    borderWidth: 1,
    borderColor: color.oroOscuro,
    overflow: 'hidden',
    boxShadow: '0px 24px 60px rgba(0, 0, 0, 0.6)',
  },
  ventanaLateral: { flexDirection: 'row' },
  datos: { flexGrow: 0, flexShrink: 0, maxHeight: '55%', borderTopWidth: 1, borderTopColor: color.oroOscuro },
  datosLateral: { width: 340, maxHeight: '100%', borderTopWidth: 0, borderLeftWidth: 1, borderLeftColor: color.oroOscuro },
  contenido: { padding: 18 },
  contenidoLateral: { padding: 24, paddingTop: 66 },
  titulo: { fontFamily: letra.titulo, fontSize: 27, lineHeight: 29, color: color.oroClaro },
  artista: { fontFamily: letra.textoFuerte, fontSize: 17, lineHeight: 24, color: color.marfil, marginTop: 3 },
  linea: { fontFamily: letra.texto, fontSize: 15, lineHeight: 21, color: color.beige },
  enlaces: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  enlace: { borderWidth: 1, borderColor: color.oro, paddingHorizontal: 14, paddingVertical: 11 },
  enlaceTexto: { fontFamily: letra.textoFuerte, fontSize: 15, lineHeight: 20, color: color.oroClaro, textDecorationLine: 'none' },
  principal: { backgroundColor: color.oro },
  credito: { fontFamily: letra.texto, fontSize: 13, lineHeight: 18, color: color.beige, marginTop: 14 },
  licencia: { color: color.oroClaro, textDecorationLine: 'underline' },
  cerrar: { position: 'absolute', top: 10, right: 10 },
});
