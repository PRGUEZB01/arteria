import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotonRedondo } from './boton-redondo';
import { useDialogo } from './dialogo';
import { IconoCerrar } from './iconos';
import { color, letra } from './tema';

/** Hoja que sube desde abajo sobre la pantalla anterior. En pantallas anchas queda centrada. */
export function Ventana({ titulo, detalle, children }: { titulo: string; detalle?: string; children: ReactNode }) {
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const ancha = width >= 640;
  const cerrar = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const dialogo = useDialogo(titulo, cerrar);

  return (
    <KeyboardAvoidingView
      behavior="padding"
      enabled={Platform.OS !== 'web'}
      style={[estilos.fondo, ancha ? { justifyContent: 'center', padding: 24 } : { paddingTop: margen.top + 40 }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={cerrar} aria-hidden tabIndex={-1} />
      <Animated.View {...dialogo} entering={FadeInDown.duration(260)} style={[estilos.hoja, ancha && estilos.centrada]}>
        <View style={estilos.cabecera}>
          <View>
            <Text style={estilos.titulo} accessibilityRole="header">
              {titulo}
            </Text>
            {detalle && (
              <Text style={estilos.detalle} numberOfLines={2}>
                {detalle}
              </Text>
            )}
          </View>
          <View style={estilos.cerrar}>
            <BotonRedondo etiqueta="Cerrar" alPulsar={cerrar}>
              <IconoCerrar tinta={color.cal} />
            </BotonRedondo>
          </View>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0, flexShrink: 1 }}
          contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 6, paddingBottom: 26 + (ancha ? 0 : margen.bottom), gap: 14 }}>
          {children}
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(5, 10, 19, 0.78)' },
  hoja: { maxHeight: '100%', flexShrink: 1, backgroundColor: color.hoja },
  centrada: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  cabecera: { paddingHorizontal: 54, paddingTop: 20, paddingBottom: 12 },
  cerrar: { position: 'absolute', top: 14, right: 10 },
  titulo: { fontFamily: letra.titulo, fontSize: 32, lineHeight: 35, letterSpacing: -0.7, color: color.cal, textAlign: 'center' },
  detalle: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, color: color.bruma, marginTop: 5, textAlign: 'center' },
});
