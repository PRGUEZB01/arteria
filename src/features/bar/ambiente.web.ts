import { Asset } from 'expo-asset';

import { EN_SU_SITIO, loza } from './loza';

/** `scripts/bar/murmullo.py` deja un poco de más antes y después del trozo que se repite, para que no se oiga la costura. */
const [EMPIEZA, DURA] = [0.5, 64];
/** Se pone dos veces, a destiempo y una a cada lado: suena más gente y nunca se repite igual. */
const LADOS = [
  { lado: -0.6, desde: 0, ritmo: 1 },
  { lado: 0.6, desde: 0.45, ritmo: 0.985 },
];

let sala: AudioContext | undefined;
let mando: GainNode | undefined;
let piezas: AudioBuffer | undefined;
let volumen = 0;
let cual = -1;
let espera: ReturnType<typeof setTimeout> | undefined;

/** Se abre con la frecuencia justa que necesita: ocupa mucho menos en la memoria del móvil. */
async function traer(archivo: number, canales: number) {
  const datos = await (await fetch(Asset.fromModule(archivo).uri)).arrayBuffer();
  return new OfflineAudioContext(canales, 1, 24000).decodeAudioData(datos);
}

function montar() {
  const s = new AudioContext();
  const m = s.createGain();
  m.gain.value = 0;
  m.connect(s.destination);
  [sala, mando] = [s, m];
  // Sin sonido se puede estar igual: si algo falla, el bar se queda callado y ya está.
  traer(require('@/assets/bar/murmullo.mp3'), 1)
    .then((datos) => {
      const inicio = Math.random();
      const gente = new GainNode(s, { gain: EN_SU_SITIO });
      gente.connect(m);
      for (const { lado, desde, ritmo } of LADOS) {
        const f = s.createBufferSource();
        f.buffer = datos;
        f.loop = true;
        f.loopStart = EMPIEZA;
        f.loopEnd = EMPIEZA + DURA;
        f.playbackRate.value = ritmo;
        f.connect(new StereoPannerNode(s, { pan: lado })).connect(gente);
        f.start(0, EMPIEZA + ((inicio + desde) % 1) * DURA);
      }
      subir(2.6);
    })
    .catch(() => {});
  traer(require('@/assets/bar/tazas.mp3'), 2)
    .then((datos) => {
      piezas = datos;
      citar(4000 + Math.random() * 3000);
    })
    .catch(() => {});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) s.suspend().catch(() => {});
    else if (volumen) s.resume().catch(() => {});
  });
}
function subir(segundos: number) {
  if (!sala || !mando) return;
  const g = mando.gain;
  g.cancelScheduledValues(sala.currentTime);
  g.setTargetAtTime(volumen, sala.currentTime, segundos / 3);
}

/** Suena una pieza de loza, cerca y suave. Por el mando, si es del ambiente; si la mueve quien toma el café, siempre igual de alta. */
function tocar(i: number, fuerza: number, lado: number, salida: AudioNode | undefined) {
  if (!sala || !piezas || !salida || sala.state !== 'running') return;
  const f = sala.createBufferSource();
  f.buffer = piezas;
  f.playbackRate.value = 0.96 + Math.random() * 0.08;
  f.connect(new StereoPannerNode(sala, { pan: lado }))
    .connect(new GainNode(sala, { gain: fuerza }))
    .connect(salida);
  f.start(0, loza.piezas[i].desde, loza.piezas[i].dura);
}
/** De vez en cuando, una taza o una cucharilla. Nunca dos veces seguidas la misma. */
function citar(ms: number) {
  clearTimeout(espera);
  espera = setTimeout(() => {
    if (volumen) {
      cual = loza.otra(cual);
      tocar(cual, EN_SU_SITIO * (0.7 + Math.random() * 0.3), Math.random() * 0.8 - 0.4, mando);
    }
    citar(loza.pausa());
  }, ms);
}

/** El navegador solo deja sonar después de un toque: se llama desde el que lleva al bar, y si no, vale el siguiente. */
export function despertar() {
  if (!('AudioContext' in window)) return;
  if (!sala) montar();
  if (sala?.state === 'suspended') sala.resume().catch(() => {});
}
const alTocar = () => {
  if (volumen) despertar();
  if (sala?.state === 'running') for (const e of ['pointerup', 'keydown']) window.removeEventListener(e, alTocar);
};

/** El sonido del bar, a ese volumen (de 0 a 1). Con 0 se calla. */
export function ambientar(nuevo: number) {
  volumen = nuevo;
  if (nuevo && sala?.state !== 'running') {
    if (navigator.userActivation?.hasBeenActive) despertar();
    for (const e of ['pointerup', 'keydown']) window.addEventListener(e, alTocar);
  }
  subir(nuevo ? 1.8 : 0.6);
  // Callado del todo, se apaga para no gastar batería.
  if (!nuevo) setTimeout(() => !volumen && sala?.suspend().catch(() => {}), 1500);
}

/** La taza al dejarla en el platillo. */
export function posarTaza() {
  tocar(loza.alPosar(), EN_SU_SITIO * 0.62, 0, sala?.destination);
}
