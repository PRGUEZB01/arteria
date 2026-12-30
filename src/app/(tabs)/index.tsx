import { LetreroBar } from '@/features/bar/letrero-bar';
import { Portada, PortadaMovimientos, SeccionMusica } from '@/features/portada/portada';
import { type EnSuelo, type Estancia, Sala } from '@/features/sala/sala';

/** El bar está siempre a mano, en las tres paradas. */
const suelo = (s: EnSuelo) => <LetreroBar {...s} />;

/** Entrada de la casa: las salas por movimientos, las cuatro primeras y la futura sala de música. Los cuadros solo se ven al entrar en una sala. */
const paradas: Estancia[] = [
  { id: 'movimientos', suelo, contenido: (h) => <PortadaMovimientos {...h} /> },
  { id: 'portada', suelo, contenido: (h) => <Portada {...h} /> },
  { id: 'musica', suelo, contenido: (h) => <SeccionMusica {...h} /> },
];

export default function Inicio() {
  return <Sala estancias={paradas} sala="inicio" />;
}
