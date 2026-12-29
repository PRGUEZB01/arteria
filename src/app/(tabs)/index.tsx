import { Portada, PortadaMovimientos, SeccionMusica } from '@/features/portada/portada';
import { type Estancia, Sala } from '@/features/sala/sala';

/** Entrada de la casa: las salas por movimientos, las cuatro primeras y la futura sala de música. Los cuadros solo se ven al entrar en una sala. */
const paradas: Estancia[] = [
  { id: 'movimientos', baja: true, contenido: (h) => <PortadaMovimientos {...h} /> },
  { id: 'portada', contenido: (h) => <Portada {...h} /> },
  { id: 'musica', contenido: (h) => <SeccionMusica {...h} /> },
];

export default function Inicio() {
  return <Sala estancias={paradas} sala="inicio" />;
}
