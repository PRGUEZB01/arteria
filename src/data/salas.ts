import { type Campo, CAMPOS, encontrarObras, type Filtros, obraPorId, obrasDe, recorridoCompleto } from './catalogo';
import { personal } from './guardado';
import type { ObraCompleta } from './tipos';

/** De identificadores a obras. Si una actualización retirase una obra, aquí se salta sin dar error. */
export const obrasPorId = (ids: string[]) => ids.flatMap((id) => obraPorId(id) ?? []);

export interface DatosSala {
  nombre: string;
  obras: ObraCompleta[];
}

/** Identificador de un conjunto de obras: «retratos» para una sala, «museo-prado» para lo demás. */
export const idDeGrupo = (campo: Campo, valor: string) => (campo === 'sala' ? valor : `${campo}-${valor}`);

/** Filtros a los que equivale el identificador de un conjunto. Vacíos si no lo es. */
export function filtrosDe(id: string): Filtros {
  // Primero las salas: la del Siglo de Oro también empieza por «siglo-».
  if (CAMPOS.sala.opciones.some((o) => o.id === id)) return { sala: id };
  const [, campo, valor] = /^(museo|siglo|movimiento)-(.+)$/.exec(id) ?? [];
  return campo && CAMPOS[campo as Campo].opciones.some((o) => o.id === valor) ? { [campo]: valor } : {};
}
const opcionDe = (f: Filtros) => {
  const [campo, valor] = Object.entries(f)[0] ?? [];
  return campo ? CAMPOS[campo as Campo].opciones.find((o) => o.id === valor) : undefined;
};
/** Nombre y detalle de un conjunto: «Museo del Prado» y «Madrid, España». */
export const datosDeGrupo = (id: string) => opcionDe(filtrosDe(id));

const LISTA = 'lista.';
/** Identificador que lleva dentro las obras, para recorrer el resultado de una búsqueda. */
export const idDeLista = (obras: ObraCompleta[]) => LISTA + obras.map((o) => o.id.replace('obra-', '')).join('.');

/** Cualquier recorrido de la app: una sala, un museo, una búsqueda, las favoritas, las visitadas o una sala propia. */
export function datosDeSala(id: string): DatosSala | null {
  const grupo = datosDeGrupo(id);
  if (grupo) return { nombre: grupo.nombre, obras: 'sala' in filtrosDe(id) ? obrasDe(id) : encontrarObras('', filtrosDe(id)).obras };
  if (id.startsWith(LISTA)) {
    const ids = id.slice(LISTA.length).split('.');
    return { nombre: 'Tu búsqueda', obras: obrasPorId(ids.map((n) => `obra-${n}`)) };
  }
  const { favoritas, salas, visitas } = personal();
  if (id === 'todas') return { nombre: 'La colección', obras: recorridoCompleto() };
  if (id === 'favoritos') return { nombre: 'Favoritos', obras: obrasPorId(favoritas) };
  if (id === 'visitadas') return { nombre: 'Visitadas', obras: obrasPorId(visitas.map((v) => v.obra)) };
  const propia = salas.find((s) => s.id === id);
  return propia ? { nombre: propia.nombre, obras: obrasPorId(propia.obras) } : null;
}
