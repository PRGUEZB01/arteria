import { obrasSeleccionadas } from '@/data/catalogo';
import { Artistas, Portada } from '@/features/portada/portada';
import { type Estancia, Sala } from '@/features/sala/sala';

const recorrido: Estancia[] = [
  { id: 'portada', contenido: (h) => <Portada {...h} /> },
  ...obrasSeleccionadas().map((obra) => ({ id: obra.id, obra })),
  { id: 'artistas', contenido: (h) => <Artistas {...h} /> },
];

export default function Inicio() {
  return <Sala estancias={recorrido} sala="todas" />;
}
