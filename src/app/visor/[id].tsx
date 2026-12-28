import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { obraPorId, paraVisor } from '@/data/catalogo';
import { anotarVisita } from '@/data/guardado';
import { EsculturaGirable } from '@/features/escultura/girable';
import { modeloDe } from '@/features/escultura/modelos';
import { ImagenAmpliable } from '@/features/visor/imagen-ampliable';
import { Boton } from '@/ui/boton';
import { BotonRedondo } from '@/ui/boton-redondo';
import { useDialogo } from '@/ui/dialogo';
import { Filtro } from '@/ui/filtro';
import { IconoCerrar } from '@/ui/iconos';
import { Placa } from '@/ui/placa';
import { color, letra } from '@/ui/tema';

/** Ventana flotante para ver una obra de cerca. */
export default function Visor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const vista = paraVisor(id);
  const modelo = modeloDe(id);
  const [en3D, setEn3D] = useState(true);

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
      ]}
    >
      <Pressable style={StyleSheet.absoluteFill} onPress={cerrar} aria-hidden tabIndex={-1} />
      <Animated.View {...dialogo} entering={ZoomIn.duration(320)} style={[estilos.ventana, lateral && estilos.ventanaLateral]}>
        {vista ? (
          <>
            {modelo && en3D ? (
              <EsculturaGirable modelo={modelo} descripcion={`${vista.pieza.titulo}, ${vista.autor}`} />
            ) : (
              <ImagenAmpliable
                alCerrar={cerrar}
                fuente={vista.pieza.fuente}
                miniatura={vista.pieza.miniatura}
                proporcion={vista.pieza.proporcion}
                descripcion={`${vista.pieza.titulo}, ${vista.autor}`}
              />
            )}
            <ScrollView
              style={[estilos.datos, lateral && estilos.datosLateral, lateral && bajo && { width: 300 }]}
              contentContainerStyle={lateral ? estilos.contenidoLateral : estilos.contenido}
            >
              {modelo && (
                <View style={estilos.modos}>
                  <Filtro texto="En 3D" activo={en3D} alPulsar={() => setEn3D(true)} />
                  <Filtro texto="Foto" activo={!en3D} alPulsar={() => setEn3D(false)} />
                </View>
              )}
              {modelo && en3D && <Text style={estilos.ayuda}>Arrastra para girarla. El volumen está calculado a partir de la foto: es una aproximación.</Text>}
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
            </ScrollView>
          </>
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
  datos: { flexGrow: 0, flexShrink: 0, maxHeight: '55%' },
  datosLateral: { width: 360, maxHeight: '100%' },
  contenido: { padding: 14 },
  contenidoLateral: { flexGrow: 1, justifyContent: 'center', padding: 22, paddingVertical: 66 },
  ayuda: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.bruma, marginBottom: 14, textAlign: 'center' },
  modos: { flexDirection: 'row', justifyContent: 'center', gap: 28, marginBottom: 8 },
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
