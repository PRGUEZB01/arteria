import estilosJson from '../../content/estilos.json';
import { fichaDe, movimientoDe, obrasDe } from './catalogo';
import type { Estilo, ObraCompleta } from './tipos';

/** Lo que se cuenta de cada movimiento, por orden de época. Los dos últimos, Paisajismo y Pintura clásica, son temas más que estilos. */
export const ESTILOS = estilosJson as Estilo[];
export const DE_TEMA = ['paisajismo', 'pintura-clasica'];
export const estiloPorId = (id: string) => ESTILOS.find((e) => e.id === id);
/** Los que explican una sala: uno o dos. Retratos y Esculturas no tienen, por decisión de Pablo. */
export const estilosDeSala = (sala: string) => ESTILOS.filter((e) => e.sala === sala);

/** Artistas de la app de ese movimiento, sin repetir y por orden de nacimiento. */
export const artistasDeEstilo = ({ sala, en }: Estilo) => {
  const suyas = obrasDe(sala).filter((o) => !en || en.includes(fichaDe(o.id)?.movimiento ?? ''));
  return [...new Map(suyas.map((o) => [o.artista.id, o.artista])).values()].sort((a, b) => a.nacimiento.anio - b.nacimiento.anio);
};

/** La explicación que le corresponde a una obra, para llegar desde su ficha. */
export function estiloDeObra(obra: ObraCompleta): Estilo | undefined {
  const suyo = fichaDe(obra.id)?.movimiento ?? '';
  const movimiento = movimientoDe(obra)?.id;
  // El Barroco español tiene su propia explicación.
  if (movimiento === 'barroco') return estiloPorId(/español/i.test(obra.artista.nacionalidad ?? '') ? 'siglo-de-oro' : 'barroco');
  return ESTILOS.find((e) => e.en?.includes(suyo)) ?? estilosDeSala(obra.categoria).find((e) => !e.en) ?? estiloPorId(movimiento ?? '');
}
