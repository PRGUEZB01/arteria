import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { datosDeGrupo } from '@/data/salas';
import { Galeria } from '@/features/galeria/galeria';
import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoAnterior } from '@/ui/iconos';
import { color } from '@/ui/tema';

/** Todas las obras de un museo, un movimiento o un siglo. */
export default function Grupo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const datos = datosDeGrupo(id);
  if (!datos) return <Redirect href="/explorar" />;
  return (
    <Galeria
      id={id}
      titulo={datos.nombre}
      detalle={datos.detalle}
      izquierda={
        <BotonRedondo etiqueta="Volver" alPulsar={() => (router.canGoBack() ? router.back() : router.replace('/explorar'))}>
          <IconoAnterior tinta={color.oroClaro} />
        </BotonRedondo>
      }
    />
  );
}
