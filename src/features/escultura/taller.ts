import { type Camera, NeutralToneMapping, NoToneMapping, type Scene, WebGLRenderer } from 'three';

/**
 * Un solo motor 3D para todas las esculturas. Los móviles solo aguantan unos pocos a la vez, y encender uno cuesta: aquí se
 * enciende una vez, dibuja lo que le pide cada obra y se copia a su lienzo, que es una imagen corriente.
 */
let motor: WebGLRenderer | null = null;
let usos = 0;
let apagado: ReturnType<typeof setTimeout>;

export function entrar() {
  clearTimeout(apagado);
  usos++;
  if (!motor) {
    motor = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    motor.setPixelRatio(1);
    motor.setClearColor(0x000000, 0);
    motor.autoClear = false;
    motor.setScissorTest(true);
  }
  return motor;
}

export function salir() {
  usos--;
  clearTimeout(apagado);
  apagado = setTimeout(() => {
    if (usos > 0 || !motor) return;
    motor.dispose();
    motor.forceContextLoss();
    motor = null;
  }, 20000);
}

/** Mientras se gira se dibuja con menos puntos: no se nota y el móvil no se ahoga. Al parar se repite con todos. */
let alGirar = 0.6;

/** Dibuja la escena y la copia en el lienzo de su obra. */
export function pintar(lienzo: HTMLCanvasElement, escena: Scene, camara: Camera, { tono = false, alPasar = false, alMedir = (_: number) => {} } = {}) {
  const hoja = lienzo.getContext('2d');
  if (!motor || !hoja || !lienzo.width || motor.getContext().isContextLost()) return;
  const desde = performance.now();
  const n = alPasar ? alGirar : 1;
  const [w, h] = [Math.round(lienzo.width * n), Math.round(lienzo.height * n)];
  const taller = motor.domElement;
  // Solo crece: cambiarlo de tamaño a cada dibujo sería lento.
  if (taller.width < w || taller.height < h) motor.setSize(Math.max(taller.width, w), Math.max(taller.height, h), false);
  motor.toneMapping = tono ? NeutralToneMapping : NoToneMapping;
  motor.setViewport(0, 0, w, h);
  motor.setScissor(0, 0, w, h);
  alMedir(n);
  motor.clear();
  motor.render(escena, camara);
  hoja.clearRect(0, 0, lienzo.width, lienzo.height);
  hoja.drawImage(taller, 0, taller.height - h, w, h, 0, 0, lienzo.width, lienzo.height);
  // Si aun así va lento, menos todavía.
  if (alPasar && performance.now() - desde > 40) alGirar = Math.max(0.35, alGirar * 0.85);
}

/** Con más puntos, el motor ocupa demasiada memoria en un móvil. */
const TOPE = 1.7e6;

/** Pone el lienzo a la nitidez de la pantalla. */
export function ajustar(lienzo: HTMLCanvasElement, ancho: number, alto: number) {
  const n = Math.min(2.5, window.devicePixelRatio || 1, Math.sqrt(TOPE / (ancho * alto)));
  const [w, h] = [Math.round(ancho * n), Math.round(alto * n)];
  if (lienzo.width !== w || lienzo.height !== h) [lienzo.width, lienzo.height] = [w, h];
}
