import { FamiljenGrotesk_400Regular } from '@expo-google-fonts/familjen-grotesk/400Regular';
import { FamiljenGrotesk_500Medium } from '@expo-google-fonts/familjen-grotesk/500Medium';
import { FamiljenGrotesk_600SemiBold } from '@expo-google-fonts/familjen-grotesk/600SemiBold';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { cargado } from '@/data/guardado';
import { alAbrir } from '@/features/sin-internet/guardado';
import { Avisos } from '@/ui/aviso';
import { color } from '@/ui/tema';

SplashScreen.preventAutoHideAsync();

// En el navegador: el recuadro que marca dónde está el teclado, visible sobre el azul y la madera, y las líneas de cada
// texto centrado repartidas por igual, para que no quede una palabra suelta abajo.
if (Platform.OS === 'web') {
  const hoja = document.createElement('style');
  hoja.textContent = ':focus-visible{outline:2px solid #f4f3ef;outline-offset:3px}[role=dialog]:focus{outline:none}[dir=auto]{text-wrap-style:balance}';
  document.head.appendChild(hoja);
}

const tema = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: color.noche, card: color.nogalOscuro, primary: color.oro, text: color.cal },
};

export default function Raiz() {
  const [listas, error] = useFonts({ FamiljenGrotesk_400Regular, FamiljenGrotesk_500Medium, FamiljenGrotesk_600SemiBold });

  const [personal, setPersonal] = useState(false);
  const lista = (listas || error) && personal;

  useEffect(() => {
    cargado.then(() => setPersonal(true));
    alAbrir();
  }, []);
  useEffect(() => {
    if (lista) SplashScreen.hideAsync();
  }, [lista]);

  if (!lista) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={tema}>
        <StatusBar style="light" />
        <View role="main" style={{ flex: 1 }}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="sala/[categoria]" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="bar" options={{ animation: 'fade' }} />
            <Stack.Screen name="galeria/[categoria]" options={{ animation: 'fade' }} />
            <Stack.Screen name="grupo/[id]" options={{ animation: 'fade' }} />
            <Stack.Screen name="estilos" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="estilo/[id]" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="relaciones/index" options={{ animation: 'fade' }} />
            <Stack.Screen name="relaciones/[id]" options={{ animation: 'fade' }} />
            <Stack.Screen name="artistas" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="artista/[id]" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="obra/[id]" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="en-3d/[id]" options={{ animation: 'fade' }} />
            <Stack.Screen name="creditos" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="visitadas" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="mi-sala/[id]" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="elegir/[sala]" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="contemplar/[obra]" options={{ animation: 'fade', contentStyle: { backgroundColor: '#000' } }} />
            {['visor/[id]', 'guardar/[obra]', 'compartir/[obra]', 'filtrar/[campo]', 'musica', 'instalar', 'sin-internet'].map((nombre) => (
              <Stack.Screen key={nombre} name={nombre} options={{ presentation: 'transparentModal', animation: 'fade' }} />
            ))}
          </Stack>
        </View>
        <Avisos />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
