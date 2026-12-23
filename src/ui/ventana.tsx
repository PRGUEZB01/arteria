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
          <View style={{ flex: 1 }}>
            <Text style={estilos.titulo} accessibilityRole="header">
              {titulo}
            </Text>
            {detalle && (
              <Text style={estilos.detalle} numberOfLines={2}>
                {detalle}
              </Text>
            )}
          </View>
          <BotonRedondo etiqueta="Cerrar" alPulsar={cerrar}>
            <IconoCerrar tinta={color.oroClaro} />
          </BotonRedondo>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0, flexShrink: 1 }}
          contentContainerStyle={{ padding: 18, paddingTop: 6, paddingBottom: 22 + (ancha ? 0 : margen.bottom), gap: 14 }}>
          {children}
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(5, 10, 19, 0.78)' },
  hoja: {
    maxHeight: '100%',
    flexShrink: 1,
    backgroundColor: '#0f1c30',
    borderTopWidth: 2,
    borderTopColor: color.oro,
    boxShadow: '0px -20px 40px rgba(3, 8, 16, 0.6)',
  },
  centrada: { width: '100%', maxWidth: 520, alignSelf: 'center', borderWidth: 1, borderTopWidth: 2, borderColor: color.oroOscuro },
  cabecera: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 18, paddingBottom: 10 },
  titulo: { fontFamily: letra.titulo, fontSize: 28, lineHeight: 31, color: color.oroClaro },
  detalle: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.beige, marginTop: 2 },
});
