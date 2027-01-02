import { TablaBar } from '@/features/bar/tabla-bar';
import { CATEGORIAS } from '@/data/catalogo';
import { LucesDeFila, LuzDeMusica, Portada, PortadaMovimientos, SeccionMusica } from '@/features/portada/portada';
import { type DelFoco, type Estancia, Sala } from '@/features/sala/sala';
import { Soporte } from '@/ui/foco';

/** El bar está siempre a mano, en las tres paradas: la tabla cuelga del foco de en medio. */
const cuelga = (foco: DelFoco) => <TablaBar {...foco} />;
/** Con el móvil en horizontal, las cuatro primeras salas van en fila y en medio no hay foco: la tabla cuelga de su propio soporte. */
const conSoporte = (foco: DelFoco) => (
  <>
    {foco.tumbado && <Soporte x={foco.x} escala={foco.escala} />}
    <TablaBar {...foco} />
  </>
);

/** Entrada de la casa: las salas por movimientos, las cuatro primeras y la futura sala de música. Los cuadros solo se ven al entrar en una sala. */
const paradas: Estancia[] = [
  { id: 'movimientos', luces: (h) => <LucesDeFila {...h} />, cuelga, contenido: (h) => <PortadaMovimientos {...h} /> },
  { id: 'portada', luces: (h) => <LucesDeFila {...h} total={CATEGORIAS.length} />, cuelga: conSoporte, contenido: (h) => <Portada {...h} /> },
  { id: 'musica', luces: (h) => <LuzDeMusica {...h} />, cuelga, contenido: (h) => <SeccionMusica {...h} /> },
];

export default function Inicio() {
  return <Sala estancias={paradas} sala="inicio" />;
}
