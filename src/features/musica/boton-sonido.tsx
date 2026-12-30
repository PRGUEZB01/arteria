import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoSonido } from '@/ui/iconos';
import { color } from '@/ui/tema';

import { alternar, tocarAlAzar, useMusica } from './reproductor';

/** En las salas, la música se silencia y vuelve con un toque. Si aún no se ha elegido ninguna, suena al azar. */
export function BotonSonido() {
  const suena = useMusica((m) => m.suena);
  const hay = useMusica((m) => m.pieza !== null);
  return (
    <BotonRedondo etiqueta={suena ? 'Silenciar la música' : 'Poner música'} alPulsar={suena || hay ? alternar : tocarAlAzar}>
      <IconoSonido tinta={color.cal} silencio={!suena} />
    </BotonRedondo>
  );
}
