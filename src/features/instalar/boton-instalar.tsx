import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/ui/boton';
import { IconoMovil } from '@/ui/iconos';

import { instalar, useInstalar } from './instalar';

/** Invita a poner la app en el móvil, desde el techo de la entrada. Desaparece cuando ya está puesta. */
export function BotonInstalar({ arriba }: { arriba: number }) {
  const router = useRouter();
  const modo = useInstalar();
  if (modo === 'no') return null;
  return (
    <View style={[estilos.fila, { top: arriba + 7 }]}>
      <Boton
        compacto
        texto="Llévala en tu móvil"
        icono={IconoMovil}
        alPulsar={() => (modo === 'directo' ? instalar() : router.push('/instalar'))}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'box-none' },
});
