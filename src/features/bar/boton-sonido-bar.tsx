import { useMusica } from '@/features/musica/reproductor';
import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoSonido } from '@/ui/iconos';
import { color } from '@/ui/tema';

import { alternarBar, useBarCallado } from './sonido';

/** En el bar, el altavoz calla o devuelve todo a la vez: la gente y la música. */
export function BotonSonidoBar() {
  const callado = useBarCallado();
  const suena = useMusica((m) => m.suena);
  return (
    <BotonRedondo etiqueta={callado ? 'Volver a oír el bar' : 'Silenciar el bar'} alPulsar={() => alternarBar(suena)}>
      <IconoSonido tinta={color.cal} silencio={callado} />
    </BotonRedondo>
  );
}
