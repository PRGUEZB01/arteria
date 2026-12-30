import { Asset } from 'expo-asset';

/** `scripts/bar/murmullo.py` deja un poco de más antes y después del trozo que se repite, para que no se oiga la costura. */
const [EMPIEZA, DURA] = [0.5, 72];

let sala: AudioContext | undefined;
let mando: GainNode | undefined;
let taza: AudioBuffer | undefined;
let volumen = 0;

const traer = async (s: AudioContext, archivo: number) => s.decodeAudioData(await (await fetch(Asset.fromModule(archivo).uri)).arrayBuffer());

function montar() {
  const s = new AudioContext();
  const m = s.createGain();
  m.gain.value = 0;
  m.connect(s.destination);
  [sala, mando] = [s, m];
  // Sin sonido se puede estar igual: si algo falla, el bar se queda callado y ya está.
  traer(s, require('@/assets/bar/murmullo.mp3'))
    .then((datos) => {
      const f = s.createBufferSource();
      f.buffer = datos;
      f.loop = true;
      f.loopStart = EMPIEZA;
      f.loopEnd = EMPIEZA + DURA;
      f.connect(m);
      // Cada vez, por un sitio distinto de la conversación.
      f.start(0, EMPIEZA + Math.random() * DURA);
      subir(2.2);
    })
    .catch(() => {});
  traer(s, require('@/assets/bar/taza.mp3'))
    .then((datos) => {
      taza = datos;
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

/** El murmullo, a ese volumen (de 0 a 1). Con 0 se calla. */
export function ambientar(nuevo: number) {
  volumen = nuevo;
  if (nuevo && sala?.state !== 'running') {
    if (navigator.userActivation?.hasBeenActive) despertar();
    for (const e of ['pointerup', 'keydown']) window.addEventListener(e, alTocar);
  }
  subir(nuevo ? 1.4 : 0.6);
  // Callado del todo, se apaga para no gastar batería.
  if (!nuevo) setTimeout(() => !volumen && sala?.suspend().catch(() => {}), 1500);
}

/** La taza al dejarla en el platillo. Nunca suena dos veces igual. */
export function posarTaza() {
  if (!sala || !taza || sala.state !== 'running') return;
  const f = sala.createBufferSource();
  const g = sala.createGain();
  f.buffer = taza;
  f.playbackRate.value = 0.93 + Math.random() * 0.14;
  g.gain.value = 0.2 + Math.random() * 0.08;
  f.connect(g).connect(sala.destination);
  f.start();
}
