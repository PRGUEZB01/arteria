import { TablaBar } from '@/features/bar/tabla-bar';
import { Portada, PortadaMovimientos, SeccionMusica } from '@/features/portada/portada';
import { type DelFoco, type Estancia, Sala } from '@/features/sala/sala';

/** El bar está siempre a mano, en las tres paradas. */
const cuelga = (foco: DelFoco) => <TablaBar {...foco} />;

/** Entrada de la casa: las salas por movimientos, las cuatro primeras y la futura sala de música. Los cuadros solo se ven al entrar en una sala. */
const paradas: Estancia[] = [
  { id: 'movimientos', cuelga, contenido: (h) => <PortadaMovimientos {...h} /> },
  { id: 'portada', cuelga, contenido: (h) => <Portada {...h} /> },
  { id: 'musica', cuelga, contenido: (h) => <SeccionMusica {...h} /> },
];

export default function Inicio() {
  return <Sala estancias={paradas} sala="inicio" />;
}
