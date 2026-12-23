import AsyncStorage from '@react-native-async-storage/async-storage';

import { crearAlmacen } from '@/data/almacen';
import { compositorDe, piezaPorId, piezas, tramo, vecina } from '@/data/musica';
import { MUSICA } from '@/data/musica-archivos';
import { avisar } from '@/ui/aviso';

import { crearMotor } from './motor';

interface Estado {
  /** Última pieza puesta, aunque esté en pausa. */
  pieza: string | null;
  suena: boolean;
  cargando: boolean;
  segundo: number;
}

/** Solo se recuerda qué pieza fue la última. La música nunca empieza sola. */
const CLAVE = 'arteria.musica';
const almacen = crearAlmacen<Estado>({ pieza: null, suena: false, cargando: false, segundo: 0 });
export const useMusica = almacen.useDato;

let puesta: string | null = null;
const anotar = (n: Partial<Estado>) => {
  const antes = almacen.leer();
  if (Object.entries(n).some(([k, v]) => antes[k as keyof Estado] !== v)) almacen.poner({ ...antes, ...n });
};

const motor = crearMotor(({ suena, cargando, segundo, fin, fallo }) => {
  const p = piezaPorId(puesta);
  if (!p) return;
  if (fallo) {
    anotar({ suena: false, cargando: false });
    puesta = null;
    avisar('No se ha podido cargar la música. Comprueba la conexión.');
  } else if (fin || (segundo !== undefined && segundo >= tramo(p).hasta)) saltar(1);
  else
    anotar({
      ...(suena !== undefined && { suena }),
      ...(cargando !== undefined && { cargando }),
      ...(segundo !== undefined && { segundo: Math.floor(segundo) }),
    });
});

export function tocar(id: string, desde?: number) {
  const p = piezaPorId(id);
  if (!p) return;
  const inicio = desde ?? tramo(p).desde;
  if (puesta === id) {
    motor.ir(inicio);
    motor.sonar();
    anotar({ segundo: inicio });
    return;
  }
  puesta = id;
  anotar({ pieza: id, segundo: inicio, cargando: true, suena: true });
  motor.poner(MUSICA[id], inicio, { titulo: `${p.obra}. ${p.parte}`, autor: `${compositorDe(p).corto}. ${p.interprete}` });
  AsyncStorage.setItem(CLAVE, id).catch(() => {});
}
/** Pausa y sigue. Si aún no ha sonado nada, empieza por la última que se escuchó. */
export function alternar() {
  const { pieza, suena } = almacen.leer();
  if (suena) {
    anotar({ suena: false });
    motor.pausar();
  } else if (puesta) motor.sonar();
  else tocar(pieza ?? piezas[0].id);
}
export function saltar(paso: -1 | 1) {
  const { pieza } = almacen.leer();
  if (pieza) tocar(vecina(pieza, paso).id);
}
export function irA(segundo: number) {
  const { pieza } = almacen.leer();
  if (pieza) tocar(pieza, segundo);
}

motor.mandos({ alternar, saltar });
AsyncStorage.getItem(CLAVE)
  .then((id) => {
    const p = piezaPorId(id);
    if (p && !puesta) anotar({ pieza: p.id, segundo: tramo(p).desde });
  })
  .catch(() => {});
