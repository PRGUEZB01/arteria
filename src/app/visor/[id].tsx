import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { obraPorId, paraVisor } from '@/data/catalogo';
import { anotarVisita } from '@/data/guardado';
import { ImagenAmpliable } from '@/features/visor/imagen-ampliable';
import { Boton } from '@/ui/boton';
import { BotonRedondo } from '@/ui/boton-redondo';
import { useDialogo } from '@/ui/dialogo';
import { IconoBajar, IconoCerrar } from '@/ui/iconos';
import { esTumbado } from '@/ui/ordenador';
import { Placa } from '@/ui/placa';
import { color, letra } from '@/ui/tema';

const web = (estilo: object) => (Platform.OS === 'web' ? (estilo as ViewStyle) : null);

/** Ventana flotante para ver una obra de cerca. Con el móvil en horizontal, la obra ocupa toda la pantalla y sus datos están debajo (decisión de Pablo). */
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
  const tumbado = Platform.OS === 'web' && esTumbado(width, height);
  const pagina = useRef<ComponentRef<typeof ScrollView>>(null);

  const foto = vista && (
    <ImagenAmpliable
      fuente={vista.pieza.fuente}
      miniatura={vista.pieza.miniatura}
      proporcion={vista.pieza.proporcion}
      descripcion={`${vista.pieza.titulo}, ${vista.autor}`}
      arco={vista.pieza.arco}
      deslizable={tumbado}
    />
  );
  const datos = vista && (
    <>
      <Placa dentro={estilos.placa}>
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
          <Boton texto="Leer ficha" principal alPulsar={() => router.dismissTo(vista.ficha)} />
          {vista.fichaMuseo && (
            <Link href={vista.fichaMuseo as `https://${string}`} target="_blank" style={estilos.enlace}>
              Ver la página del museo
            </Link>
          )}
        </View>
      </Placa>
      {vista.derechos.autor_fotografia && <Text style={estilos.credito}>Fotografía: {vista.derechos.autor_fotografia}</Text>}
    </>
  );

  return (
    <View
      style={[
        estilos.fondo,
        !tumbado && {
          paddingTop: margen.top + hueco,
          paddingBottom: margen.bottom + hueco,
          paddingLeft: margen.left + hueco,
          paddingRight: margen.right + hueco,
        },
      ]}
    >
      <Pressable style={StyleSheet.absoluteFill} onPress={cerrar} aria-hidden tabIndex={-1} />
      <Animated.View {...dialogo} entering={ZoomIn.duration(320)} style={[estilos.ventana, tumbado ? estilos.ventanaEntera : lateral && estilos.ventanaLateral]}>
        {vista ? (
          tumbado ? (
            <ScrollView ref={pagina} style={[{ flex: 1 }, web({ scrollSnapType: 'y mandatory' })]} showsVerticalScrollIndicator={false}>
              <View style={[{ height }, web({ scrollSnapAlign: 'start' })]}>
                {foto}
                <View style={[estilos.baja, { left: margen.left + 10 }]}>
                  <Boton compacto texto="Desliza" icono={IconoBajar} alPulsar={() => pagina.current?.scrollToEnd({ animated: true })} />
                </View>
              </View>
              <View style={[estilos.contenidoTumbado, { minHeight: height * 0.8 }, web({ scrollSnapAlign: 'end' })]}>{datos}</View>
            </ScrollView>
          ) : (
            <>
              {foto}
              <ScrollView
                style={[estilos.datos, lateral && estilos.datosLateral, lateral && bajo && { width: 300 }]}
                contentContainerStyle={lateral ? estilos.contenidoLateral : estilos.contenido}
              >
                {datos}
              </ScrollView>
            </>
          )
        ) : (
          <View style={estilos.contenido}>
            <Text style={estilos.titulo}>Esta obra no está en la colección</Text>
          </View>
        )}
        <View style={estilos.cerrar}>
          <BotonRedondo etiqueta="Cerrar" alPulsar={cerrar} sobreFoto>
            <IconoCerrar tinta={color.cal} />
          </BotonRedondo>
        </View>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(5, 10, 19, 0.86)' },
  ventana: { flex: 1, width: '100%', maxWidth: 1280, alignSelf: 'center', backgroundColor: color.hoja, overflow: 'hidden' },
  ventanaLateral: { flexDirection: 'row' },
  ventanaEntera: { maxWidth: undefined },
  baja: { position: 'absolute', bottom: 14 },
  contenidoTumbado: { justifyContent: 'center', width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 24 },
  datos: { flexGrow: 0, flexShrink: 0, maxHeight: '55%' },
  datosLateral: { width: 360, maxHeight: '100%' },
  contenido: { padding: 14 },
  contenidoLateral: { flexGrow: 1, justifyContent: 'center', padding: 22, paddingVertical: 66 },
  placa: { padding: 14, paddingBottom: 12 },
  titulo: { fontFamily: letra.titulo, fontSize: 28, lineHeight: 30, letterSpacing: -0.7, color: color.cal, textAlign: 'center' },
  artista: { fontFamily: letra.titulo, fontSize: 19, lineHeight: 25, letterSpacing: -0.2, color: color.cal, marginTop: 6, textAlign: 'center' },
  linea: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, color: color.bruma, textAlign: 'center' },
  enlaces: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 24, rowGap: 4, marginTop: 16 },
  enlace: {
    fontFamily: letra.textoFuerte,
    fontSize: 16,
    lineHeight: 21,
    paddingVertical: 12,
    color: color.cal,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  credito: { fontFamily: letra.texto, fontSize: 14, lineHeight: 19, color: color.bruma, marginTop: 8, textAlign: 'center' },
  cerrar: { position: 'absolute', top: 10, right: 10 },
});
