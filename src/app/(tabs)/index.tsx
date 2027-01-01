import { TablaBar } from '@/features/bar/tabla-bar';
import { Portada, PortadaMovimientos, SeccionMusica } from '@/features/portada/portada';
import { centroDe, EN_FILA } from '@/features/portada/reparto';
import { type DelFoco, type Estancia, Sala } from '@/features/sala/sala';

/** El bar está siempre a mano, en las tres paradas. Con el móvil en horizontal, las salas van de tres en tres y la tabla cuelga entre las dos primeras. */
const cuelga = (foco: DelFoco) => <TablaBar {...foco} />;
const entreDos = (foco: DelFoco) => <TablaBar {...foco} x={foco.entre ? centroDe(0.5, EN_FILA, foco.entre) : foco.x} />;

/** Entrada de la casa: las salas por movimientos, las cuatro primeras y la futura sala de música. Los cuadros solo se ven al entrar en una sala. */
const paradas: Estancia[] = [
  { id: 'movimientos', cuelga: entreDos, contenido: (h) => <PortadaMovimientos {...h} /> },
  { id: 'portada', cuelga, contenido: (h) => <Portada {...h} /> },
  { id: 'musica', cuelga, contenido: (h) => <SeccionMusica {...h} /> },
];

export default function Inicio() {
  return <Sala estancias={paradas} sala="inicio" />;
}
