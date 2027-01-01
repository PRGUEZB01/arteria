import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useEnMiColeccion } from '@/data/guardado';
import type { ObraCompleta } from '@/data/tipos';
import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoColeccion } from '@/ui/iconos';
import { color } from '@/ui/tema';

import { Corazon } from './corazon';

function BotonGuardar({ obra }: { obra: ObraCompleta }) {
  const router = useRouter();
  const guardada = useEnMiColeccion(obra.id);
  return (
    <BotonRedondo
      etiqueta={`Añadir a mi colección: ${obra.titulo}`}
      activo={guardada}
      alPulsar={() => router.push({ pathname: '/guardar/[obra]', params: { obra: obra.id } })}>
      <IconoColeccion tinta={guardada ? color.luz : color.cal} medida={26} />
    </BotonRedondo>
  );
}

/** Botones de la obra que se está viendo en la sala, al alcance del pulgar y sin tapar el cuadro. */
export function AccionesObra({ obra, juntas, abajo, sitio }: { obra?: ObraCompleta; juntas: boolean; abajo: number; sitio?: { left: number; right: number } }) {
  if (!obra) return null;
  return (
    <View
      style={[estilos.fila, { bottom: abajo }, juntas ? { justifyContent: 'flex-start', gap: 8 } : { justifyContent: 'space-between' }, sitio]}>
      <BotonGuardar obra={obra} />
      {/* Con `key`, el latido de una obra no pasa a la siguiente. */}
      <Corazon key={obra.id} obra={obra} redondo />
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { position: 'absolute', left: 18, right: 18, flexDirection: 'row', pointerEvents: 'box-none' },
});
