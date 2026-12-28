import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { obrasDe } from '@/data/catalogo';
import { consultar } from '@/features/contemplar/memoria';
import { olvidarPreparada, preparar } from '@/features/escultura/preparar';
import { encajeDe } from '@/features/escultura/reparto';
import { Portada, SeccionMusica } from '@/features/portada/portada';
import { alturas, ANCHO_TRAMO, colocar } from '@/features/sala/medidas';
import { type Estancia, Sala } from '@/features/sala/sala';

/** Entrada de la casa. Los cuadros solo se ven al entrar en una de las cuatro salas; al lado está la futura sala de música. */
const paradas: Estancia[] = [
  { id: 'portada', contenido: (h) => <Portada {...h} /> },
  { id: 'musica', contenido: (h) => <SeccionMusica {...h} /> },
];

export default function Inicio() {
  const visible = useIsFocused();
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  // Con la entrada ya en reposo, se deja lista en 3D la escultura que se verá primero.
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      const obras = obrasDe('esculturas');
      const obra = obras.find((o) => o.id === consultar('esculturas')) ?? obras[0];
      const { altoSala, altoPared } = alturas(height, top);
      const { pedestal, foto } = colocar(obra, { ancho: Math.min(width, ANCHO_TRAMO), alto: altoSala, altoPared });
      if (pedestal) preparar(obra.id, encajeDe(pedestal, foto));
    }, 900);
    return () => clearTimeout(t);
  }, [visible, width, height, top]);
  // Si se entra en otra parte, se suelta para no gastar memoria.
  useEffect(() => {
    if (visible) return;
    const t = setTimeout(olvidarPreparada, 4000);
    return () => clearTimeout(t);
  }, [visible]);
  return <Sala estancias={paradas} sala="inicio" />;
}
