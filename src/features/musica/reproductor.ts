import AsyncStorage from '@react-native-async-storage/async-storage';

import { crearAlmacen } from '@/data/almacen';
import { barajar, compositorDe, piezaPorId, piezas, tramo, vecina } from '@/data/musica';
import { MUSICA } from '@/data/musica-archivos';
import { avisar } from '@/ui/aviso';

import { crearMotor } from './motor';

interface Estado {
  /** Última pieza puesta, aunque esté en pausa. */
  pieza: string | null;
  suena: boolean;
  cargando: boolean;
  segundo: number;
  /** Suenan todas seguidas en un orden al azar, sin parar. */
  aleatorio: boolean;
}

/** Solo se recuerda qué pieza fue la última. La música nunca empieza sola. */
const CLAVE = 'arteria.musica';
const almacen = crearAlmacen<Estado>({ pieza: null, suena: false, cargando: false, segundo: 0, aleatorio: false });
export const useMusica = almacen.useDato;

let puesta: string | null = null;
/** El orden al azar que está sonando. */
let orden: string[] = [];
/** Cuando se ha pedido un solo trozo: dónde acaba y a quién se avisa, con `false` si no ha podido sonar. */
let trozo: { hasta: number; alFin: (entera: boolean) => void } | null = null;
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
    acabarTrozo(false);
  } else if (fin || (segundo !== undefined && segundo >= (trozo?.hasta ?? tramo(p).hasta))) {
    if (trozo) acabarTrozo(true);
    else saltar(1);
  } else
    anotar({
      ...(suena !== undefined && { suena }),
      ...(cargando !== undefined && { cargando }),
      ...(segundo !== undefined && { segundo: Math.floor(segundo) }),
    });
});

function acabarTrozo(entera: boolean) {
  const t = trozo;
  if (!t) return;
  trozo = null;
  puesta = null;
  motor.pausar();
  anotar({ suena: false, cargando: false });
  t.alFin(entera);
}

function poner(id: string, desde?: number) {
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
/** Toca la pieza elegida. Después siguen las demás en su orden. */
export function tocar(id: string) {
  trozo = null;
  anotar({ aleatorio: false });
  poner(id);
}
/** Todas las piezas seguidas, cada vez en otro orden. Al acabar la vuelta se barajan otra vez. */
export function tocarAlAzar() {
  trozo = null;
  orden = barajar(almacen.leer().pieza);
  anotar({ aleatorio: true });
  poner(orden[0]);
}
/** Toca un solo trozo y, al acabar, avisa en vez de pasar a la pieza siguiente. */
export function tocarTrozo(id: string, desde: number, hasta: number, alFin: (entera: boolean) => void) {
  trozo = { hasta, alFin };
  anotar({ aleatorio: false });
  poner(id, desde);
}
/** Corta el trozo que esté sonando, sin avisar. */
export function dejarTrozo() {
  if (trozo) trozo.alFin = () => {};
  acabarTrozo(false);
}
/** Si hay una pieza a medias, parada. */
export const enPausa = () => puesta !== null && !almacen.leer().suena;
/** Pausa y sigue. Si aún no ha sonado nada, empieza por la última que se escuchó. */
export function alternar() {
  const { pieza, suena } = almacen.leer();
  if (suena) {
    anotar({ suena: false });
    motor.pausar();
  } else if (puesta) motor.sonar();
  else poner(pieza ?? piezas[0].id);
}
export function saltar(paso: -1 | 1) {
  if (trozo) return;
  const { pieza, aleatorio } = almacen.leer();
  if (!pieza) return;
  if (!aleatorio) return poner(vecina(pieza, paso).id);
  const i = orden.indexOf(pieza) + paso;
  if (i >= orden.length) orden = barajar(pieza);
  poner(orden[i >= orden.length ? 0 : Math.max(0, i)]);
}
export function irA(segundo: number) {
  const { pieza } = almacen.leer();
  if (pieza) poner(pieza, segundo);
}

motor.mandos({ alternar, saltar });
AsyncStorage.getItem(CLAVE)
  .then((id) => {
    const p = piezaPorId(id);
    if (p && !puesta) anotar({ pieza: p.id, segundo: tramo(p).desde });
  })
  .catch(() => {});
