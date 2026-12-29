import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { LAMPARA, Lampara } from '@/ui/foco';
import { useIdentificador } from '@/ui/identificador';
import { cargar } from '@/ui/luz.web';

import type { Escena } from './luces';
import type { LuzPropiaProps } from './luz-propia';

/** Es luz, sin bordes: se pinta pequeña y se estira. Así ocupa muy poca memoria. */
const DETALLE = 0.25;
/** Lo que el dibujo sobra por cada lado de la pantalla, para que al pasar de obra una luz se funda con la siguiente. */
const VUELO = 0.16;

interface Pincel {
  c: CanvasRenderingContext2D;
  /** Ancho y alto de la sala, y altura a la que acaba la pared. */
  W: number;
  H: number;
  P: number;
  /** El cuadro, con su marco. */
  o: { x: number; y: number; w: number; h: number };
  /** El objeto del suelo. */
  s: { x: number; y: number; w: number; h: number };
  /** El haz de un foco: de dónde sale, adónde llega y lo que abre. */
  haz: (x: number, y: number, hastaX: number, hastaY: number, abre: number, fuerza: number, tono?: string) => void;
  agua: HTMLImageElement;
}

const tono = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
/** Siempre los mismos números «al azar», para que la luz no cambie de una visita a otra. */
const azar = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Mancha redonda u ovalada que se deshace hacia fuera. */
function mancha({ c }: Pincel, x: number, y: number, rx: number, ry: number, color: string, a: number, nucleo = 0) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, rx * nucleo, 0, 0, rx);
  // Baja en curva, como la luz de verdad: en línea recta se notaría el borde.
  for (const [t, k] of [[0, 1], [0.25, 0.8], [0.5, 0.42], [0.75, 0.13], [1, 0]]) g.addColorStop(t, tono(color, a * k));
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}
/** Tiñe la sala entera: el color y la fuerza en lo alto de la pared, a la altura del suelo y en el borde de abajo. */
function velo({ c, W, H, P }: Pincel, arriba: [string, number], suelo: [string, number], abajo: [string, number]) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, tono(...arriba));
  g.addColorStop(P / H, tono(...suelo));
  g.addColorStop(1, tono(...abajo));
  c.fillStyle = g;
  c.fillRect(-W, 0, W * 3, H);
}
/** Brillo en el parqué, como en un suelo mojado: pinceladas cortas que se separan hacia quien mira. */
function reflejo({ c, H, P }: Pincel, x: number, ancho: number, color: string, a: number, semilla: number, largo = 1) {
  const n = 13;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const y = P + 5 + (H - P) * 0.86 * largo * t ** 1.25;
    const w = ancho * (0.5 + 1.1 * t) * (0.55 + 0.8 * azar(i, semilla));
    c.fillStyle = tono(color, a * (1 - t * 0.72) * (0.55 + 0.45 * azar(i, semilla + 1)));
    c.beginPath();
    c.ellipse(x + (azar(i, semilla + 2) - 0.5) * ancho * (0.4 + t), y, w / 2, 1.6 + 2.6 * t, 0, 0, 7);
    c.fill();
  }
}

/** En el bar, lo que se separan del centro los focos del suelo: en el móvil van más juntos, para dejar sitio a la mesita. */
const apartado = (W: number, obra: number) => obra * (W < 700 ? 0.145 : 0.3);
/** Los globos eléctricos del bar, como los que se ven en su espejo: cuelgan del techo sobre el cuadro o, si no caben, a sus lados. */
function globo(W: number, obra: number, arribaObra: number) {
  if (arribaObra >= 100) return { x: Math.max(obra * 0.36, 76), y: Math.max(70, arribaObra * 0.62), r: Math.min(15, arribaObra * 0.1) };
  return W - obra > 200 ? { x: obra / 2 + 40, y: 76, r: 9 } : { x: obra * 0.36, y: arribaObra * 0.5, r: 7 };
}

const ESCENAS: Record<Escena, (p: Pincel) => void> = {
  /** La cuna: luz blanca de ventana, tamizada por una cortina a la izquierda. */
  ventana: (p) => {
    const { c, W, H, P, o } = p;
    velo(p, ['#c3d2e4', 0.12], ['#c3d2e4', 0.05], ['#1a1410', 0.1]);
    mancha(p, -W * 0.04, P * 0.36, W * 0.95, P * 0.95, '#e9f0f8', 0.62);
    // Los pliegues del visillo
    for (let i = 0; i < 9; i++) {
      const x = (i * 0.034 - 0.02) * Math.max(W, 700) + azar(i, 1) * 8;
      const g = c.createLinearGradient(x, 0, x + 26, 0);
      g.addColorStop(0, tono('#ffffff', 0));
      g.addColorStop(0.5, tono('#ffffff', 0.2 * (1 - i / 9)));
      g.addColorStop(1, tono('#ffffff', 0));
      c.fillStyle = g;
      c.fillRect(x, 0, 26, P);
    }
    p.haz(W / 2 - o.w * 0.36, 40, W / 2, o.y + o.h * 0.6, o.w * 1.15, 0.5, '#f4f1e6');
    mancha(p, W * 0.22, P + (H - P) * 0.4, W * 0.5, (H - P) * 0.5, '#eef2f5', 0.3);
  },
  /** Impresión, sol naciente: niebla fría, un sol naranja muy bajo y su reflejo roto en el suelo. */
  amanecer: (p) => {
    const { W, H, P } = p;
    const x = W * (W > 900 ? 0.6 : 0.5);
    velo(p, ['#7f8f9b', 0.42], ['#4f7f86', 0.44], ['#20474f', 0.5]);
    mancha(p, W * 0.62, -P * 0.02, W * 0.75, P * 0.34, '#e88a5a', 0.4);
    mancha(p, x, P * 0.98, W * 0.34, P * 0.2, '#ff8c4a', 0.34);
    mancha(p, x, P + (H - P) * 0.3, W * 0.26, (H - P) * 0.62, '#ff7a36', 0.22);
    reflejo(p, x, Math.min(64, W * 0.13), '#ff8440', 0.95, 5);
    for (let i = 0; i < 9; i++) reflejo(p, W * (0.03 + i * 0.117), 46, '#9fc7c4', 0.17, 20 + i * 3);
  },
  /** La clase de danza: el sol entra por un ventanal alto y deja sus cristales en la pared y en la tarima. */
  ensayo: (p) => {
    const { c, W, H, P, o } = p;
    velo(p, ['#77836a', 0.3], ['#77836a', 0.2], ['#3a3020', 0.12]);
    mancha(p, W * 0.12, P * 0.2, W * 0.7, P * 0.7, '#f3ecd0', 0.4);
    const u = Math.min(P * 0.2, 150);
    for (let f = 0; f < 4; f++)
      for (let k = 0; k < 2; k++) {
        const [x, y] = [W * 0.02 + k * u * 0.86 + f * u * 0.42, P * 0.1 + f * u * 0.98];
        c.fillStyle = tono('#fff0c6', 0.34 - f * 0.045);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + u * 0.74, y + u * 0.1);
        c.lineTo(x + u * 1.1, y + u * 0.94);
        c.lineTo(x + u * 0.36, y + u * 0.84);
        c.fill();
      }
    p.haz(W / 2 - o.w * 0.36, 40, W / 2 + o.w * 0.05, o.y + o.h * 0.65, o.w * 1.05, 0.55, '#ffeec2');
    for (let k = 0; k < 3; k++) {
      const [x, a] = [W * 0.34 + k * u * 1.0, H - P];
      c.fillStyle = tono('#fff0c6', 0.2);
      c.beginPath();
      c.moveTo(x, P + a * 0.1);
      c.lineTo(x + u * 0.8, P + a * 0.1);
      c.lineTo(x + u * 1.4, P + a * 0.52);
      c.lineTo(x + u * 0.5, P + a * 0.52);
      c.fill();
    }
  },
  /** Mujer con sombrilla: la sala más clara, con cielo azul, nubes y el sol alto a la derecha. */
  mediodia: (p) => {
    const { W, H, P, o } = p;
    velo(p, ['#6fa3de', 0.62], ['#b9d3ee', 0.5], ['#8a9a52', 0.3]);
    for (let i = 0; i < 26; i++) {
      const [x, y, r] = [azar(i, 1) * 1.2 - 0.1, azar(i, 2), 0.5 + azar(i, 3)];
      mancha(p, x * W, P * (0.06 + 0.7 * y), Math.min(150, W * 0.26) * r, Math.min(56, P * 0.075) * r, '#ffffff', 0.38);
    }
    mancha(p, W * 1.02, -P * 0.04, W * 0.9, P * 0.95, '#fff4cf', 0.75);
    p.haz(W / 2 + o.w * 0.36, 40, W / 2 - o.w * 0.04, o.y + o.h * 0.65, o.w * 1.2, 0.7, '#fff6da');
    mancha(p, W * 0.5, P + (H - P) * 0.36, W * 0.72, (H - P) * 0.55, '#e6e08c', 0.34);
  },
  /** Baile en el Moulin de la Galette: el sol se cuela entre las hojas y lo llena todo de manchas. */
  arboleda: (p) => {
    const { c, W, H, P } = p;
    velo(p, ['#1d3b2c', 0.42], ['#2b4a63', 0.18], ['#22344f', 0.22]);
    mancha(p, W * 0.5, P * 0.3, W * 0.8, P * 0.7, '#ffe6ae', 0.24);
    const n = Math.round(Math.min(170, 70 + W * 0.07));
    const u = Math.min(1.5, Math.max(1, P / 520));
    for (let i = 0; i < n; i++) {
      const enSuelo = i % 4 === 0;
      const t = azar(i, 2);
      const [x, y] = [W * (azar(i, 1) * 1.3 - 0.15), enSuelo ? P + 8 + (H - P) * 0.8 * t : P * (0.03 + 0.94 * t)];
      const r = u * (9 + 24 * azar(i, 3) ** 1.6) * (enSuelo ? 1.2 : 1);
      c.save();
      c.translate(x, y);
      c.rotate(enSuelo ? 0 : azar(i, 5) * 3);
      c.scale(1, enSuelo ? 0.34 : 0.72);
      c.translate(-x, -y);
      mancha(p, x, y, r, r, i % 5 ? '#ffe39a' : '#fff6d6', 0.42 + 0.4 * azar(i, 4), 0.42);
      c.restore();
    }
  },
  /** Un bar del Folies Bergère: sala a oscuras, luz de candilejas desde el suelo y los globos eléctricos. */
  cabaret: (p) => {
    const { W, H, P, o } = p;
    velo(p, ['#05070f', 0.62], ['#0a0a12', 0.34], ['#050303', 0.42]);
    for (const l of [-1, 1]) {
      const x = W / 2 + l * apartado(W, o.w);
      p.haz(x, P - 8, W / 2 + l * o.w * 0.14, o.y - P * 0.06, o.w * 0.95, 0.85, '#ffdc9a');
      mancha(p, x, P - 2, o.w * 0.3, 40, '#ffe3a8', 0.6);
      mancha(p, x, P + (H - P) * 0.16, o.w * 0.34, (H - P) * 0.2, '#ffcf80', 0.34);
      const g = globo(W, o.w, o.y);
      mancha(p, W / 2 + l * g.x, g.y, g.r * 7, g.r * 7, '#dfe8ff', 0.5);
    }
  },
  /** Clavel, lirio, lirio, rosa: anochecer morado. Solo alumbran los farolillos. */
  farolillos: (p) => {
    const { W, H, P, s } = p;
    velo(p, ['#1a1747', 0.6], ['#241c4c', 0.46], ['#0d0a20', 0.46]);
    const r = Math.max(s.h * 2.7, 230);
    const x0 = s.x + s.w * 0.2;
    mancha(p, x0, s.y - s.h * 0.4, r * 1.25, r, '#ff9a5a', 0.62);
    mancha(p, x0, s.y - s.h * 0.35, s.h * 1.05, s.h * 0.95, '#ffd9a0', 0.55);
    mancha(p, x0, s.y + 6, r * 0.8, (H - P) * 0.36, '#ff9a50', 0.42);
    // Otros más lejos, entre las flores
    for (const [x, y, k] of [[0.9, 0.14, 1], [0.08, 0.2, 0.8], [0.7, 0.05, 0.6]]) mancha(p, W * (s.x < W / 2 ? x : 1 - x), P * y, 120 * k, 105 * k, '#ff8f86', 0.36);
  },
  /** El baño del niño: claridad de mañana, y el agua de la palangana que baila en la pared. */
  agua: (p) => {
    const { c, W, H, P, o, s, agua } = p;
    velo(p, ['#a9b59c', 0.3], ['#b9c2b4', 0.24], ['#5a4a34', 0.14]);
    mancha(p, W * 0.2, 0, W * 0.9, P * 0.9, '#f7f3df', 0.46);
    p.haz(W / 2 - o.w * 0.36, 40, W / 2, o.y + o.h * 0.6, o.w * 1.3, 0.55, '#fff3d6');
    // La red de luz se recorta con un óvalo que se deshace
    const [ax, ay, rx, ry] = [s.x + s.w * 0.1, P * 0.82, Math.max(150, s.w * 1.1), Math.max(110, P * 0.24)];
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 160;
    const q = lienzo.getContext('2d')!;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) q.drawImage(agua, i * 80, j * 80, 80, 80);
    q.globalCompositeOperation = 'destination-in';
    const g = q.createRadialGradient(80, 80, 0, 80, 80, 80);
    g.addColorStop(0, 'rgba(0,0,0,.8)');
    g.addColorStop(0.5, 'rgba(0,0,0,.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    q.fillStyle = g;
    q.fillRect(0, 0, 160, 160);
    c.drawImage(lienzo, ax - rx, ay - ry, rx * 2, ry * 2);
    mancha(p, W * 0.5, P + (H - P) * 0.4, W * 0.6, (H - P) * 0.5, '#fbf3dd', 0.2);
  },
  /** El bulevar Montmartre de noche: azul casi negro, una farola y las luces de París en el suelo mojado. */
  noche: (p) => {
    const { W, H, P, s } = p;
    velo(p, ['#0a0d30', 0.72], ['#12123a', 0.54], ['#070720', 0.5]);
    const y = s.y - s.h * 0.3;
    mancha(p, s.x, y, Math.max(260, s.h * 2.3), Math.max(230, s.h * 2), '#ffdf9c', 0.5);
    mancha(p, s.x, y, s.h * 0.85, s.h * 0.85, '#ffe9b8', 0.6);
    // Los escaparates, muy abajo, como al fondo de la calle
    for (let i = 0; i < 16; i++) mancha(p, W * (i / 15), P - 14 - 12 * azar(i, 2), 34, 24, ['#ffce6b', '#ffb04a', '#ffe9b0'][i % 3], 0.32);
    const n = Math.round(Math.max(9, W / 70));
    for (let i = 0; i < n; i++) {
      const x = W * ((i + 0.2 + 0.6 * azar(i, 7)) / n);
      reflejo(p, x, 17, ['#ffcb62', '#ffe7a6', '#ff9a45', '#cfd6ff'][i % 4], 0.62, 40 + i * 3, 0.55 + 0.45 * azar(i, 9));
    }
    reflejo(p, s.x, 24, '#ffeab0', 0.85, 3);
    mancha(p, s.x, s.y + (H - P) * 0.1, s.h * 1.1, (H - P) * 0.24, '#ffd98a', 0.4);
  },
  /** Chicos en la playa: el sol de Valencia, muy fuerte desde la izquierda, y el agua brillando en la orilla. */
  playa: (p) => {
    const { c, W, H, P, o, agua } = p;
    velo(p, ['#e8c58c', 0.42], ['#dcc09a', 0.44], ['#8fa9bb', 0.42]);
    mancha(p, -W * 0.02, -P * 0.02, W * 1.05, P * 1.05, '#fff2c8', 0.85);
    p.haz(W / 2 - o.w * 0.36, 40, W / 2 + o.w * 0.04, o.y + o.h * 0.65, o.w * 1.2, 0.8, '#fff3cc');
    mancha(p, W * 0.4, P + (H - P) * 0.3, W * 0.8, (H - P) * 0.6, '#fff0cc', 0.4);
    // El agua, tumbada en el suelo y más suave en lo bajo de la pared
    const u = Math.max(170, W * 0.2);
    c.globalAlpha = 0.5;
    for (let x = -W * VUELO; x < W * (1 + VUELO); x += u) c.drawImage(agua, x, P + 4, u, (H - P) * 0.42);
    c.globalAlpha = 0.34;
    for (let x = -W * VUELO - 40; x < W * (1 + VUELO); x += u * 1.7) c.drawImage(agua, x, P + (H - P) * 0.42, u * 1.7, (H - P) * 0.6);
    c.globalAlpha = 1;
  },
};

/** Foco pequeño de suelo que alumbra hacia arriba, como las candilejas de un teatro. */
function Candileja({ x, y }: { x: number; y: number }) {
  const id = useIdentificador();
  return (
    <View style={{ position: 'absolute', left: x - 17, top: y - 23 }}>
      <Svg width={34} height={28} viewBox="0 0 34 28">
        <Defs>
          <LinearGradient id={`${id}n`} x1="0" y1="0" x2="1" y2="0">
            {['#04060a', '#1b222d', '#5c6675', '#2a323e', '#04060a'].map((t, i) => (
              <Stop key={i} offset={i / 4} stopColor={t} />
            ))}
          </LinearGradient>
          <RadialGradient id={`${id}l`} cx="50%" cy="50%" r="60%">
            <Stop offset="0" stopColor="#ffffff" />
            <Stop offset="1" stopColor="#ffc665" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={17} cy={25} rx={13} ry={2.6} fill="#000" opacity={0.5} />
        <Path d="M12 18H22V24C22 25 12 25 12 24Z" fill="#0b0f16" />
        <Path d="M4.5 5L7.5 19C7.8 20.4 26.2 20.4 26.5 19L29.5 5Z" fill={`url(#${id}n)`} />
        <Ellipse cx={17} cy={5} rx={13} ry={3.6} fill="#c29a52" />
        <Ellipse cx={17} cy={4.8} rx={11.2} ry={2.8} fill={`url(#${id}l)`} />
      </Svg>
    </View>
  );
}

/** Globo de luz eléctrica que cuelga del techo. */
function Globo({ x, y, r }: { x: number; y: number; r: number }) {
  const id = useIdentificador();
  return (
    <View style={{ position: 'absolute', left: x - r * 1.4, top: 0 }}>
      <Svg width={r * 2.8} height={y + r * 1.4}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="45%" r="55%">
            <Stop offset="0" stopColor="#ffffff" />
            <Stop offset=".6" stopColor="#f6f8ff" />
            <Stop offset="1" stopColor="#b9c6e6" />
          </RadialGradient>
        </Defs>
        <Path d={`M${r * 1.4} 0V${y - r}`} stroke="#a8843f" strokeWidth={1.6} />
        <Ellipse cx={r * 1.4} cy={y - r} rx={r * 0.5} ry={r * 0.3} fill="#d2ab5c" />
        <Ellipse cx={r * 1.4} cy={y} rx={r} ry={r} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export function LuzPropia({ luz, objeto, x, alto, centroY, anchoObra, altoObra, sueloY = alto, capa }: LuzPropiaProps) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const W = x * 2;
  const escala = Math.max(0.5, Math.min(1.12, (centroY - altoObra / 2 - 6) / LAMPARA.alto));
  const lado = luz.foco === 'izquierda' ? -1 : luz.foco === 'derecha' ? 1 : 0;
  const lampara = x + lado * anchoObra * 0.36;
  const clave = JSON.stringify([luz.escena, W, alto, sueloY, centroY, anchoObra, altoObra, objeto]);
  useEffect(() => {
    const [escena, w, h, pared, cy, ow, oh, s] = JSON.parse(clave) as [Escena, number, number, number, number, number, number, LuzPropiaProps['objeto']];
    let vale = true;
    Promise.all([cargar(require('@/assets/ambiente/luz-cono.png')), cargar(require('@/assets/ambiente/luz-agua.png'))]).then(([cono, agua]) => {
      const c = lienzo.current?.getContext('2d');
      if (!vale || !c) return;
      c.setTransform(DETALLE, 0, 0, DETALLE, w * VUELO * DETALLE, 0);
      c.clearRect(-w, 0, w * 3, h);
      const tintado = document.createElement('canvas');
      const haz: Pincel['haz'] = (x0, y0, x1, y1, abre, fuerza, color = '#ffe9b8') => {
        // El dibujo del haz, con el color de esta luz.
        tintado.width = cono.width;
        tintado.height = cono.height;
        const q = tintado.getContext('2d')!;
        q.drawImage(cono, 0, 0);
        q.globalCompositeOperation = 'source-in';
        q.fillStyle = color;
        q.fillRect(0, 0, cono.width, cono.height);
        c.save();
        c.translate(x0, y0);
        c.rotate(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2);
        c.globalAlpha = Math.min(1, fuerza);
        const largo = Math.hypot(x1 - x0, y1 - y0) * 1.25;
        c.drawImage(tintado, -abre / 2, 0, abre, largo);
        c.drawImage(tintado, -abre * 0.32, 0, abre * 0.64, largo * 0.8);
        c.restore();
      };
      ESCENAS[escena]({ c, W: w, H: h, P: pared, o: { x: (w - ow) / 2, y: cy - oh / 2, w: ow, h: oh }, s: { x: s.x, y: s.y, w: s.ancho, h: s.alto }, haz, agua });
      // Fuera de la pantalla se deshace: al pasar, la luz de una obra se funde con la de la siguiente.
      const g = c.createLinearGradient(-w * VUELO, 0, w * (1 + VUELO), 0);
      const borde = VUELO / (1 + 2 * VUELO);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(borde, '#000');
      g.addColorStop(1 - borde, '#000');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = g;
      c.fillRect(-w * VUELO, 0, w * (1 + 2 * VUELO), h);
      c.globalCompositeOperation = 'source-over';
    });
    return () => {
      vale = false;
    };
  }, [clave]);
  const ancho = W * (1 + 2 * VUELO);
  const bola = globo(W, anchoObra, centroY - altoObra / 2);
  return (
    <View style={estilos.todo}>
      {capa?.(
        <canvas
          ref={lienzo}
          width={Math.ceil(ancho * DETALLE)}
          height={Math.ceil(alto * DETALLE)}
          style={{ display: 'block', width: '100%', height: '100%', pointerEvents: 'none' }}
        />,
        { position: 'absolute', left: -W * VUELO, top: 0, width: ancho, height: alto },
        'luz',
      )}
      {lado !== 0 && <Lampara x={lampara} escala={escala} gira={(lado * Math.atan2(anchoObra * 0.36, Math.max(120, centroY)) * 180) / Math.PI} />}
      {luz.foco === 'suelo' && [-1, 1].map((l) => <Candileja key={l} x={x + l * apartado(W, anchoObra)} y={sueloY + 8} />)}
      {luz.escena === 'cabaret' && [-1, 1].map((l) => <Globo key={l} {...bola} x={x + l * bola.x} />)}
    </View>
  );
}

const estilos = StyleSheet.create({ todo: { ...StyleSheet.absoluteFill, pointerEvents: 'none' } });
