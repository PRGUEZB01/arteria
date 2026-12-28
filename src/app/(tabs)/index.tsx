import { Portada, SeccionMusica } from '@/features/portada/portada';
import { type Estancia, Sala } from '@/features/sala/sala';

/** Entrada de la casa. Los cuadros solo se ven al entrar en una de las cuatro salas; al lado está la futura sala de música. */
const paradas: Estancia[] = [
  { id: 'portada', contenido: (h) => <Portada {...h} /> },
  { id: 'musica', contenido: (h) => <SeccionMusica {...h} /> },
];

export default function Inicio() {
  return <Sala estancias={paradas} sala="inicio" />;
}
