import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { CATEGORIAS } from '@/data/catalogo';
import { Galeria } from '@/features/galeria/galeria';
import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoSala } from '@/ui/iconos';
import { color } from '@/ui/tema';

/** Vista en cuadrícula de una sala. */
export default function GaleriaCategoria() {
  const { categoria } = useLocalSearchParams<{ categoria: string }>();
  const router = useRouter();
  const datos = CATEGORIAS.find((c) => c.id === categoria);
  if (!datos) return <Redirect href="/explorar" />;
  return (
    <Galeria
      id={datos.id}
      titulo={datos.nombre}
      izquierda={
        <BotonRedondo
          etiqueta="Volver a la sala"
          alPulsar={() =>
            router.canGoBack() ? router.back() : router.replace({ pathname: '/sala/[categoria]', params: { categoria: datos.id } })
          }>
          <IconoSala tinta={color.oroClaro} />
        </BotonRedondo>
      }
    />
  );
}
