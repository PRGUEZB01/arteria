import { Tabs } from 'expo-router/js-tabs';

import { MenuMedallon } from '@/ui/menu-medallon';

export default function Pestanas() {
  return (
    <Tabs screenOptions={{ headerShown: false, animation: 'fade' }} tabBar={(p) => <MenuMedallon {...p} />}>
      <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="explorar" options={{ title: 'Explorar' }} />
      <Tabs.Screen name="favoritos" options={{ title: 'Favoritos' }} />
      <Tabs.Screen name="coleccion" options={{ title: 'Mi colección' }} />
    </Tabs>
  );
}
