import { useRouter } from 'expo-router';

import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoContemplar } from '@/ui/iconos';
import { color } from '@/ui/tema';

import { pantallaCompleta } from './memoria';

/** Apaga la sala y deja solo las obras iluminadas. */
export function BotonContemplar({ obra, sala }: { obra: string; sala: string }) {
  const router = useRouter();
  return (
    <BotonRedondo
      etiqueta="Ver solo la obra"
      alPulsar={() => {
        pantallaCompleta(true);
        router.push({ pathname: '/contemplar/[obra]', params: { obra, sala } });
      }}>
      <IconoContemplar tinta={color.oroClaro} />
    </BotonRedondo>
  );
}
