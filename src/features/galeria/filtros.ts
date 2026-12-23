import { crearAlmacen } from '@/data/almacen';
import type { Filtros } from '@/data/catalogo';

interface Busqueda {
  texto: string;
  filtros: Filtros;
}
const NADA: Busqueda = { texto: '', filtros: {} };

/** Lo que se está buscando en cada galería. Vive fuera de la pantalla para que la ventana de filtros pueda cambiarlo. */
const almacen = crearAlmacen<Record<string, Busqueda>>({});

export const useBusqueda = (galeria: string) => almacen.useDato((t) => t[galeria] ?? NADA);

export function cambiarBusqueda(galeria: string, cambio: Partial<Busqueda>) {
  const todas = almacen.leer();
  almacen.poner({ ...todas, [galeria]: { ...(todas[galeria] ?? NADA), ...cambio } });
}
export const ponerFiltro = (galeria: string, filtro: Filtros) =>
  cambiarBusqueda(galeria, { filtros: { ...(almacen.leer()[galeria] ?? NADA).filtros, ...filtro } });
export const limpiarBusqueda = (galeria: string) => cambiarBusqueda(galeria, NADA);
