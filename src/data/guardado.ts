import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { avisar } from '@/ui/aviso';

import { crearAlmacen } from './almacen';
import * as reglas from './personal';

/** Nombre con el que se guarda en el dispositivo. Si se cambiara, todos perderían sus favoritas. */
const CLAVE = 'arteria.personal';

const almacen = crearAlmacen(reglas.VACIO);
export const personal = almacen.leer;
export const usePersonal = almacen.useDato;

const cargar = () =>
  AsyncStorage.getItem(CLAVE)
    .then((t) => almacen.poner(reglas.leer(t)))
    .catch(() => {});

/** Se cumple cuando ya se ha leído lo guardado. La app espera a esto antes de enseñar nada. */
export const cargado = cargar();

// Si la app está abierta en dos pestañas, los cambios de una llegan a la otra.
if (Platform.OS === 'web')
  window.addEventListener('storage', (e) => {
    if (e.key === CLAVE) cargar();
  });

let avisado = false;
function cambiar(nuevo: reglas.Personal) {
  almacen.poner(nuevo);
  AsyncStorage.setItem(CLAVE, JSON.stringify(nuevo)).catch(() => {
    if (!avisado) avisar('Este navegador no deja guardar datos. Lo que marques se perderá al cerrar.');
    avisado = true;
  });
}

export const useFavorita = (obra: string) => almacen.useDato((p) => p.favoritas.includes(obra));
export const useEnMiColeccion = (obra: string) => almacen.useDato((p) => p.salas.some((s) => s.obras.includes(obra)));
export const useSalaPropia = (id: string) => almacen.useDato((p) => p.salas.find((s) => s.id === id));

/** Marca o desmarca. Al desmarcar se puede deshacer, y la obra vuelve a su sitio. */
export function alternarFavorita(obra: string) {
  const antes = personal().favoritas;
  cambiar(reglas.alternarFavorita(personal(), obra));
  if (antes.includes(obra))
    avisar('Quitada de favoritos', { texto: 'Deshacer', alPulsar: () => cambiar({ ...personal(), favoritas: antes }) });
}

export const anotarVisita = (obra: string) => cambiar(reglas.anotarVisita(personal(), obra, Date.now()));
export const borrarVisitas = () => cambiar({ ...personal(), visitas: [] });

export function crearSala(nombre: string, obras?: string[]) {
  const id = `mi-${Date.now().toString(36)}`;
  cambiar(reglas.crearSala(personal(), id, nombre, obras));
  return id;
}
export const renombrarSala = (id: string, nombre: string) => cambiar(reglas.renombrarSala(personal(), id, nombre));
export const alternarEnSala = (id: string, obra: string) => cambiar(reglas.alternarEnSala(personal(), id, obra));
export const moverEnSala = (id: string, obra: string, paso: -1 | 1) => cambiar(reglas.moverEnSala(personal(), id, obra, paso));
export const borrarSala = (id: string) => cambiar(reglas.borrarSala(personal(), id));
