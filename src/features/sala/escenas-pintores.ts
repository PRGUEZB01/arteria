import type { Escena } from './luces';
import { azar, CORNISA, mancha, type Pincel, RODAPIE, tintar, tono, volumen, VUELO } from './pincel';

/**
 * Luces de Postimpresionismo y simbolismo, y las últimas de Impresionismo: el lenguaje de cada pintor llevado a la sala.
 * Lo de la pared se queda entre la cornisa y el rodapié, y lo del suelo va tumbado, con la perspectiva del parqué. Todo es
 * suave: acompaña al cuadro y no compite con él.
 */

type Punto = [x: number, y: number];
/** Pincelada de punta redonda. */
function trazo(c: CanvasRenderingContext2D, puntos: Punto[], color: string, a: number, grueso: number) {
  c.strokeStyle = tono(color, a);
  c.lineWidth = grueso;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  puntos.forEach(([x, y]) => c.lineTo(x, y));
  c.stroke();
}
const punto = (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) => {
  c.fillStyle = tono(color, a);
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
/** De lado a lado de la sala, con lo que sobra por fuera. */
const deLado = (W: number, t: number) => W * (t * (1 + 2 * VUELO) - VUELO);
const elige = <T,>(lista: T[], n: number) => lista[Math.min(lista.length - 1, Math.floor(n * lista.length))];
/** Tamaño de las cosas según lo que mide la pared. */
const talla = (P: number) => Math.max(0.7, Math.min(1.35, P / 620));

/** Pinceladas que giran alrededor de un punto y se van apagando. */
function remolino(c: CanvasRenderingContext2D, x: number, y: number, hasta: number, colores: string[], a: number, semilla: number) {
  const n = Math.round(hasta * 1.5);
  for (let k = 0; k < n; k++) {
    const t = (k / n) ** 1.2;
    const r = 6 + hasta * t;
    const g = k * 2.4 + azar(k, semilla) * 0.9;
    c.strokeStyle = tono(colores[k % colores.length], a * (0.4 + 0.6 * azar(k, semilla + 1)) * (1 - t) ** 0.9);
    c.lineWidth = 5 + 4 * azar(k, semilla + 2);
    c.lineCap = 'round';
    c.beginPath();
    c.ellipse(x, y, r, r * 0.8, 0.25, g, g + (18 + 34 * azar(k, semilla + 3)) / r);
    c.stroke();
  }
}
/** Trazos en el suelo que van de lado, como un reflejo: finos junto a la pared y anchos cerca de quien mira. */
function brillos(p: Pincel, color: string[], a: number, n: number, semilla: number, largo = 60, centro?: number, abre = 1) {
  p.suelo(({ c, fondo, punto: en }) => {
    for (let i = 0; i < n; i++) {
      const v = fondo * (0.06 + 0.94 * azar(i, semilla));
      const u = centro === undefined ? (azar(i, semilla + 1) - 0.5) * p.W * (1.3 - (0.5 * v) / fondo) : centro + (azar(i, semilla + 1) - 0.5) * abre * (0.5 + v / fondo);
      const l = largo * (0.4 + azar(i, semilla + 2));
      const [x0, y, k] = en(u - l / 2, v);
      const [x1] = en(u + l / 2, v);
      trazo(c, [[x0, y], [x1, y]], elige(color, azar(i, semilla + 3)), a * (0.35 + 0.65 * azar(i, semilla + 4)), 2.4 * k * k);
    }
  }, 2);
}

export const PINTORES = {
  /** La Grande Jatte: aire y hierba de puntos de color. El sol da al fondo; delante, en el suelo, hay sombra. */
  puntos: (p) => {
    const { W, H, P, o } = p;
    tintar(p, ['#6f8fbe', 0.44], ['#a9b98c', 0.4], ['#b9b862', 0.4], ['#203c2c', 0.5]);
    const cielo = ['#8fb4e6', '#c3d4f2', '#eec39a', '#b7a6dc', '#f3e6bd'];
    const sol = ['#e9dc7a', '#b7cf74', '#f0b577', '#f5efc0', '#8fb86a'];
    const sombra = ['#4a8456', '#35588e', '#7d5a94', '#c98a52', '#6aa262'];
    const u = 15;
    p.pared((c) => {
      for (let y = CORNISA, j = 0; y < P; y += u, j++)
        for (let x = -W * VUELO, i = 0; x < W * (1 + VUELO); x += u, i++) {
          const k = i + j * 97;
          // Los colores del cielo se van cambiando por los de la hierba, sin una raya que los separe.
          const baja = Math.max(0, (y / P - 0.42) / 0.58);
          const tonos = azar(k, 1) < baja * baja ? sol : cielo;
          punto(c, x + azar(k, 3) * u, y + azar(k, 4) * u, 4 + 2.4 * azar(k, 5), elige(tonos, azar(k, 6)), 0.16 + 0.34 * azar(k, 2));
        }
    }, 1);
    p.suelo((s) => {
      for (let v = 4, j = 0; v < s.fondo; v += 13, j++)
        for (let q = -W * 0.8, i = 0; q < W * 0.8; q += 15, i++) {
          const k = i + j * 131;
          const [x, y, e] = s.punto(q + azar(k, 3) * 15, v + azar(k, 4) * 13);
          const tonos = azar(k, 1) < Math.min(1, (v / s.fondo) * 1.5) ? sombra : sol;
          s.c.fillStyle = tono(elige(tonos, azar(k, 6)), 0.18 + 0.36 * azar(k, 2));
          s.c.beginPath();
          s.c.ellipse(x, y, 5.4 * e, 2.4 * e * e, 0, 0, 7);
          s.c.fill();
        }
    }, 1);
    mancha(p, W * 0.4, o.y + o.h * 0.3, Math.max(W * 0.62, 380), P * 0.62, '#fff1cc', 0.3);
    p.suelo((s) => s.mancha(0, s.fondo * 0.22, W * 0.5, '#fff0b0', 0.34), 0);
    volumen(p, 0.95);
    void H;
  },
  /** La montaña Sainte-Victoire: manojos de pinceladas, azules arriba y verdes y ocres abajo. */
  provenza: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#86a6cc', 0.46], ['#a3ae86', 0.4], ['#a59658', 0.34], ['#4c5230', 0.46]);
    const [cielo, monte, campo] = [['#a9c6ea', '#c3b8dc', '#e2ccc6', '#86a9d4'], ['#d5b08a', '#94a9c6', '#c5bfa4', '#8aa494'], ['#7da066', '#c9a468', '#558873', '#d6c794']];
    const u = 56 * talla(P);
    p.pared((c) => {
      for (let y = 0, j = 0; y < P + u; y += u * 0.5, j++)
        for (let x = -W * VUELO - u, i = 0; x < W * (1 + VUELO) + u; x += u * 0.82, i++) {
          const k = i + j * 61;
          const t = y / P + 0.24 * (azar(k, 8) - 0.5);
          const color = elige(t < 0.48 ? cielo : t < 0.8 ? monte : campo, azar(k, 4));
          const [x0, y0, g] = [x + azar(k, 1) * u * 0.6, y + azar(k, 2) * u * 0.4, -0.75 + 0.5 * azar(k, 3)];
          const largo = u * (0.42 + 0.5 * azar(k, 6));
          for (let q = 0; q < 4; q++) {
            const [dx, dy] = [q * 9 * Math.sin(-g), q * 9 * Math.cos(g)];
            trazo(c, [[x0 + dx, y0 + dy], [x0 + dx + Math.cos(g) * largo, y0 + dy + Math.sin(g) * largo]], color, 0.1 + 0.2 * azar(k, 5), 10);
          }
        }
    }, 2);
    p.suelo((s) => {
      for (let i = 0; i < W * 0.5; i++) {
        const [q, v, l] = [(azar(i, 11) - 0.5) * W * 1.5, s.fondo * azar(i, 12), 20 + 34 * azar(i, 13)];
        const [x0, y0, e] = s.punto(q, v);
        const [x1, y1] = s.punto(q + l, v - l * 0.5);
        trazo(s.c, [[x0, y0], [x1, Math.max(P, y1)]], elige(campo, azar(i, 14)), 0.12 + 0.2 * azar(i, 15), 7 * e);
      }
    }, 2);
    mancha(p, W * 0.96, P * 0.06, Math.max(W * 0.7, 400), P * 0.85, '#ffe6b8', 0.46);
    p.haz(W / 2 + o.w * 0.36, 40, W / 2, o.y + o.h * 0.62, o.w * 1.15, 0.55, '#fff0cf');
    p.suelo((s) => s.mancha(-W * 0.06, s.fondo * 0.26, W * 0.42, '#ffeec4', 0.4), 0);
    volumen(p, 0.9);
  },
  /** Los girasoles: una habitación amarilla de verdad, con su rincón, su sombra y el sol que cae en la tarima. */
  amarillo: (p) => {
    const { c, W, P, o } = p;
    tintar(p, ['#d9b444', 0.56], ['#d8a92e', 0.6], ['#c48e22', 0.42], ['#6e4a10', 0.4]);
    // La cal de la pared, con sus aguas
    p.pared((q) => {
      for (let i = 0; i < 90; i++) {
        const [x, y] = [deLado(W, azar(i, 1)), P * azar(i, 2)];
        const l = 60 + 120 * azar(i, 3);
        trazo(q, [[x, y], [x + l * 0.5, y + 8 * (azar(i, 5) - 0.5)], [x + l, y + 14 * (azar(i, 4) - 0.5)]], elige(['#fff0a4', '#f3cf52', '#c08c1a'], azar(i, 6)), 0.12 + 0.12 * azar(i, 7), 20 + 22 * azar(i, 8));
      }
    }, 3);
    mancha(p, W * 0.36, o.y + o.h * 0.18, Math.max(W * 0.66, 400), P * 0.72, '#fff4b4', 0.62);
    p.haz(W / 2 - o.w * 0.36, 40, W / 2, o.y + o.h * 0.6, o.w * 1.35, 0.7, '#fffbd6');
    // La luz de la ventana, tumbada en el suelo
    p.suelo((s) => {
      for (const [a, b] of [[-0.2, 0.02], [0.06, 0.28]]) {
        const esquinas = [[a, 0.2], [b, 0.2], [b + 0.16, 0.78], [a + 0.16, 0.78]].map(([q, v]) => s.punto(q * Math.max(W * 0.8, 420), v * s.fondo));
        s.c.fillStyle = tono('#ffe98e', 0.42);
        s.c.beginPath();
        esquinas.forEach(([x, y]) => s.c.lineTo(x, y));
        s.c.fill();
      }
    }, 3);
    p.suelo((s) => s.mancha(0, s.fondo * 0.2, W * 0.46, '#ffdc6a', 0.42), 0);
    volumen(p, 0.95);
    void c;
  },
  /** La noche estrellada: el cielo del cuadro sigue por la pared, muy suave, y el suelo guarda sus reflejos. */
  estrellas: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#10246a', 0.74], ['#1a3f86', 0.6], ['#12306c', 0.52], ['#050b22', 0.6]);
    const azules = ['#9cc4ee', '#5f8fd6', '#cfe0cf', '#2f58b4', '#7fb0e2'];
    const u = talla(P);
    p.pared((c) => {
      // Corrientes: trazos que siguen todos la misma ola
      const ola = (x: number, y: number) => Math.sin(x / (150 * u) + y / (90 * u)) * 22 * u + Math.sin(x / (64 * u) + 1.3) * 6 * u;
      for (let i = 0; i < Math.min(900, (W * P) / 520); i++) {
        const [x, y, l] = [deLado(W, azar(i, 1)), P * azar(i, 2), 14 + 26 * azar(i, 3)];
        trazo(c, [0, 0.5, 1].map((t): Punto => [x + l * t, y + ola(x + l * t, y)]), elige(azules, azar(i, 4)), 0.1 + 0.32 * azar(i, 5) * (1.15 - y / P), 4.5 + 3 * azar(i, 6));
      }
      remolino(c, W * 0.15, P * 0.34, 130 * u, azules, 0.7, 3);
      remolino(c, W * 0.87, P * 0.68, 104 * u, azules, 0.55, 9);
    }, 1);
    const astros = [[0.06, 0.13, 0.8], [0.33, 0.1, 0.64], [0.56, 0.085, 0.56], [0.95, 0.44, 0.72], [0.045, 0.62, 0.8], [0.7, 0.13, 0.5], [0.27, 0.82, 0.46]];
    p.pared((c) => {
      for (const [x, y, r] of astros) remolino(c, W * x, P * y, 58 * r * u, ['#f7eda0', '#e9f0c0', '#b9d6e6'], 0.62, 20 + Math.round(x * 90));
      remolino(c, W * 0.92, P * 0.17, 96 * u, ['#ffd75e', '#f7eda0', '#ffe9a0'], 0.7, 77);
    }, 1);
    for (const [x, y, r] of astros) mancha(p, W * x, P * y, 74 * r * u, 74 * r * u, '#fff0a0', 0.62);
    mancha(p, W * 0.92, P * 0.17, 116 * u, 116 * u, '#ffcb45', 0.74);
    mancha(p, W * 0.5, o.y + o.h * 0.5, o.w * 0.9, o.h * 0.9, '#8fb6ee', 0.32);
    brillos(p, ['#6f9ade', '#a9c8ee', '#3f68b8'], 0.34, Math.round(W * 0.16), 60, 70);
    p.suelo((s) => {
      for (const [x, , r] of astros) s.mancha((x - 0.5) * W, s.fondo * 0.3, 40 * r, '#ffeaa0', 0.3);
      s.mancha(0.42 * W, s.fondo * 0.34, 70 * u, '#ffc84a', 0.42);
    }, 1);
    volumen(p, 0.8);
  },
  /** El grito: el cielo rojo baja en ondas hasta el azul del fiordo, y el suelo recoge el resplandor. */
  ocaso: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#96301a', 0.62], ['#24395e', 0.6], ['#3a2a3c', 0.46], ['#140c0c', 0.5]);
    mancha(p, W * 0.5, P * 0.24, W * 0.86, P * 0.4, '#e8702c', 0.4);
    const u = talla(P);
    const onda = (c: CanvasRenderingContext2D, y: number, alto: number, grueso: number, color: string, a: number, fase: number) => {
      const puntos: Punto[] = [];
      for (let x = -W * VUELO - 20; x <= W * (1 + VUELO) + 20; x += 12) puntos.push([x, y + (Math.sin(x / (170 * u) + fase) + 0.42 * Math.sin(x / (76 * u) + fase * 2.1)) * alto]);
      trazo(c, puntos, color, a, grueso);
    };
    const rojos = ['#ff7436', '#ffbe64', '#d2401f', '#f1d08a', '#fb8a44', '#b0301c'];
    p.pared((c) => {
      for (let i = 0; i < 34; i++) onda(c, P * (0.03 + 0.017 * i) + 8 * azar(i, 2), (20 + 14 * azar(i, 1)) * u, (7 + 12 * azar(i, 3)) * u, rojos[i % 6], 0.1 + 0.2 * azar(i, 4), 0.4 + i * 0.075 + azar(i, 5) * 0.24);
      for (let i = 0; i < 20; i++) onda(c, P * (0.6 + 0.021 * i), (15 + 10 * azar(i, 6)) * u, (6 + 9 * azar(i, 7)) * u, ['#5a86b6', '#1a2d50', '#86a3b8', '#355a90'][i % 4], 0.1 + 0.18 * azar(i, 8), 3 + i * 0.11);
    }, 2);
    mancha(p, W * 0.5, o.y + o.h * 0.4, o.w * 1.05, o.h * 0.8, '#ffb070', 0.24);
    brillos(p, ['#ff7a3a', '#ffb45e', '#b8431f'], 0.3, Math.round(W * 0.14), 30, 90);
    p.suelo((s) => s.mancha(0, s.fondo * 0.3, W * 0.42, '#ff8a4a', 0.34), 0);
    volumen(p, 0.85);
  },
  /** ¿De dónde venimos?: la noche azul del bosque y el oro de las dos esquinas, que también llega al suelo. */
  selva: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#0e4459', 0.68], ['#114e4c', 0.6], ['#1a4a48', 0.42], ['#07161f', 0.55]);
    p.pared((c) => {
      const n = Math.round(Math.max(5, W / 105));
      for (let i = 0; i <= n; i++) {
        const x = deLado(W, i / n) + (azar(i, 1) - 0.5) * 60;
        const puntos: Punto[] = [];
        for (let y = -20; y <= P; y += 18) puntos.push([x + Math.sin(y / (95 + 60 * azar(i, 3)) + i) * 18 + (azar(i, 4) - 0.5) * y * 0.34, y]);
        trazo(c, puntos, '#041c26', 0.42, 20 + 26 * azar(i, 2));
      }
      // Las copas: manchas de hojas, claras y oscuras
      for (let i = 0; i < 130; i++) {
        const [x, y] = [deLado(W, azar(i, 6)), P * azar(i, 7) ** 1.3];
        c.fillStyle = tono(elige(['#2c93a8', '#0a3644', '#3f9a7c', '#e0a040'], azar(i, 8) ** 1.2), 0.1 + 0.14 * azar(i, 9));
        c.beginPath();
        c.ellipse(x, y, 26 + 30 * azar(i, 10), 10 + 12 * azar(i, 11), azar(i, 12) * 3, 0, 7);
        c.fill();
      }
    }, 2);
    for (const x of [0, W]) mancha(p, x, CORNISA, Math.max(W * 0.32, 180), Math.max(P * 0.36, 150), '#ffc53a', 0.8);
    mancha(p, W * 0.5, o.y + o.h * 0.55, o.w * 0.62, Math.max(o.h * 1.1, 180), '#e9a347', 0.4);
    p.suelo((s) => {
      for (let i = 0; i < 70; i++) s.mancha((azar(i, 21) - 0.5) * W * 1.3, s.fondo * azar(i, 22), 14 + 26 * azar(i, 23), elige(['#2c93a8', '#e0a040', '#0a3644'], azar(i, 24)), 0.26);
      s.mancha(0, s.fondo * 0.25, W * 0.36, '#e6a24a', 0.42);
    }, 1);
    volumen(p, 0.85);
  },
  /** El beso: penumbra de oro, con polvo muy fino en la pared y el color de las flores en el suelo. */
  oro: (p) => dorada(p, true),
  /** Adele Bloch-Bauer: la misma penumbra, con las teselas de su vestido. */
  mosaico: (p) => dorada(p, false),

  /** Almuerzo sobre la hierba: un claro del bosque, con el sol al fondo y sombra alrededor. */
  claro: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#1f3a22', 0.62], ['#33512a', 0.5], ['#4a6030', 0.5], ['#141d10', 0.52]);
    p.pared((c) => {
      for (let i = 0; i < 300; i++) {
        const [x, y] = [deLado(W, azar(i, 1)), P * azar(i, 2)];
        c.fillStyle = tono(elige(['#6f8f4a', '#1a2e18', '#a9b86a', '#40602f', '#dfe3a0'], azar(i, 3) ** 1.2), 0.1 + 0.2 * azar(i, 4));
        c.beginPath();
        c.ellipse(x, y, 10 + 24 * azar(i, 5), 6 + 11 * azar(i, 6), azar(i, 7) * 3, 0, 7);
        c.fill();
      }
    }, 2);
    mancha(p, W * 0.52, o.y + o.h * 0.1, Math.max(o.w * 0.7, 260), P * 0.5, '#f4f0c0', 0.5);
    p.suelo((s) => {
      for (let i = 0; i < 80; i++) s.mancha((azar(i, 11) - 0.5) * W * 1.3, s.fondo * azar(i, 12), 12 + 24 * azar(i, 13), elige(['#8fae58', '#2c421e', '#dfe08c'], azar(i, 14)), 0.32);
      s.mancha(0, s.fondo * 0.24, W * 0.36, '#eef0b0', 0.4);
    }, 1);
    volumen(p, 0.95);
  },
  /** Olympia: una alcoba con cortinas y una luz de frente, clara y sin contemplaciones. */
  alcoba: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#1c1a14', 0.66], ['#2b2418', 0.56], ['#33261a', 0.4], ['#0c0906', 0.5]);
    p.pared((c) => {
      // Los pliegues de la cortina verde, a los dos lados
      for (const l of [0, 1])
        for (let i = 0; i < 16; i++) {
          const x = (0.01 + i * 0.021) * Math.max(W, 620);
          const cae = (y: number) => (l ? W - x : x) + Math.sin(y / 210 + i) * 5;
          trazo(c, [[cae(0), 0], [cae(P * 0.5), P * 0.5], [cae(P), P]], i % 2 ? '#4f7a56' : '#0d1c14', 0.46 * (1 - i / 16), 13);
        }
    }, 2);
    p.haz(W / 2, 40, W / 2, o.y + o.h * 0.7, o.w * 1.5, 0.85, '#fff4e0');
    mancha(p, W / 2, o.y + o.h * 0.5, o.w * 0.85, o.h * 0.95, '#ecd9bc', 0.36);
    p.suelo((s) => s.mancha(0, s.fondo * 0.26, W * 0.38, '#f0dcc0', 0.44), 0);
    volumen(p, 1);
  },
  /** Calle de París, día de lluvia: luz gris y pareja, y los adoquines mojados que lo repiten todo. */
  lluvia: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#a9adb4', 0.5], ['#b3ac9e', 0.44], ['#8f8f92', 0.42], ['#45474e', 0.5]);
    mancha(p, W * 0.5, P * 0.2, Math.max(W * 0.7, 420), P * 0.7, '#f0ecdf', 0.42);
    p.suelo(({ c, fondo, punto: en }) => {
      // Adoquines: cada uno con su brillo de agua
      for (let v = 3, j = 0; v < fondo; v += 11, j++)
        for (let u = -W * 0.8 + (j % 2) * 12, i = 0; u < W * 0.8; u += 24, i++) {
          const k = i + j * 113;
          const [x0, y0, e] = en(u + 2, v);
          const [x1] = en(u + 22, v);
          trazo(c, [[x0, y0], [x1, y0]], azar(k, 1) < 0.5 ? '#e9e6dc' : '#6c6f78', 0.08 + 0.3 * azar(k, 2), 3.4 * e * e);
        }
    }, 1);
    brillos(p, ['#f4f0e4', '#c9ccd4'], 0.4, 60, 41, 34, -W * 0.18, 60);
    brillos(p, ['#f4f0e4', '#aeb3bd'], 0.36, 60, 47, 40, W * 0.24, 90);
    p.haz(W / 2, 40, W / 2, o.y + o.h * 0.7, o.w * 1.3, 0.4, '#fbf8ee');
    volumen(p, 0.85);
  },
  /** El almuerzo de los remeros: el sol que pasa por un toldo de rayas y se queda flotando en la terraza. */
  toldo: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#e6a06c', 0.44], ['#9fb87e', 0.36], ['#d2a670', 0.34], ['#6a4a34', 0.36]);
    p.pared((c) => {
      const alto = Math.min(P * 0.32, 190);
      const raya = 34;
      for (let x = -W * VUELO - alto, i = 0; x < W * (1 + VUELO) + alto; x += raya, i++) {
        const g = c.createLinearGradient(0, CORNISA, 0, alto);
        g.addColorStop(0, tono(i % 2 ? '#e8734a' : '#fff0dc', 0.52));
        g.addColorStop(1, tono(i % 2 ? '#e8734a' : '#fff0dc', 0));
        c.fillStyle = g;
        c.beginPath();
        // Las rayas se abren desde arriba, como un toldo visto por debajo
        const [de, a] = [(q: number) => W / 2 + (q - W / 2) * 0.86, (q: number) => W / 2 + (q - W / 2) * 1.14];
        for (const [px, py] of [[de(x), CORNISA], [de(x + raya), CORNISA], [a(x + raya), alto], [a(x), alto]]) c.lineTo(px, py);
        c.fill();
      }
      for (let i = 0; i < 120; i++) punto(c, deLado(W, azar(i, 1)), P * (0.3 + 0.7 * azar(i, 2)), 10 + 20 * azar(i, 3), elige(['#cfe08a', '#ffe7b0', '#8fc0d8'], azar(i, 4)), 0.1 + 0.16 * azar(i, 5));
    }, 2);
    mancha(p, W * 0.56, o.y + o.h * 0.3, Math.max(W * 0.6, 380), P * 0.7, '#fff0cc', 0.42);
    p.suelo((s) => {
      for (let i = 0; i < 60; i++) s.mancha((azar(i, 11) - 0.5) * W * 1.2, s.fondo * azar(i, 12), 12 + 20 * azar(i, 13), elige(['#ffe7b0', '#f0a070', '#a9c0d8'], azar(i, 14)), 0.32);
      s.mancha(0, s.fondo * 0.25, W * 0.42, '#ffeec4', 0.4);
    }, 1);
    volumen(p, 0.8);
  },
  /** El estanque de nenúfares: sauces en la pared, y en el suelo el agua, con sus hojas y sus flores. */
  estanque: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#47794e', 0.52], ['#5f9484', 0.5], ['#3f7d84', 0.56], ['#1c4a5c', 0.62]);
    p.pared((c) => {
      for (let i = 0; i < Math.min(520, W * 0.6); i++) {
        const [x, y, l] = [deLado(W, azar(i, 1)), P * (azar(i, 2) * 1.1 - 0.1), 30 + 70 * azar(i, 3)];
        trazo(c, [[x, y], [x + 4 * (azar(i, 4) - 0.5), y + l]], elige(['#a9cf7a', '#3f7a4a', '#8fc0b0', '#dfe8a0', '#6f8fc0'], azar(i, 5)), 0.12 + 0.2 * azar(i, 6), 7);
      }
    }, 2);
    mancha(p, W * 0.5, o.y + o.h * 0.3, Math.max(W * 0.56, 360), P * 0.66, '#eef4cf', 0.36);
    p.suelo(({ c, fondo, punto: en }) => {
      for (let i = 0; i < 46; i++) {
        const [x, y, e] = en((azar(i, 11) - 0.5) * W * 1.3, fondo * (0.08 + 0.9 * azar(i, 12)));
        const r = (13 + 15 * azar(i, 13)) * e;
        c.fillStyle = tono(elige(['#7fae6a', '#a9cc8a', '#4f8a72'], azar(i, 14)), 0.5);
        c.beginPath();
        c.ellipse(x, y, r, r * 0.3 * e, 0, 0, 7);
        c.fill();
        if (i % 3 === 0) punto(c, x, y - r * 0.1, r * 0.2, elige(['#fbe3ec', '#f3b2c6', '#fff6d8'], azar(i, 15)), 0.85);
      }
    }, 1);
    brillos(p, ['#cfe6d8', '#8fc4d0', '#e9f0c4'], 0.34, Math.round(W * 0.14), 71, 70);
    volumen(p, 0.85);
  },
  /** Terraza de café por la noche: el gas amarillo del toldo a un lado y la noche azul al otro. */
  terraza: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#14265e', 0.7], ['#1d3570', 0.58], ['#3a3a68', 0.46], ['#0b1024', 0.55]);
    const u = talla(P);
    p.pared((c) => {
      for (let i = 0; i < Math.min(420, (W * P) / 1100); i++) {
        const [x, y] = [deLado(W, 0.4 + 0.6 * azar(i, 1)), P * azar(i, 2)];
        trazo(c, [[x, y], [x + 9, y + 16 * (azar(i, 4) - 0.3)]], elige(['#3f62b4', '#6f93d8', '#1a2f6c'], azar(i, 5)), 0.14 + 0.22 * azar(i, 6), 7);
      }
      for (let i = 0; i < Math.min(260, W * 0.4); i++) {
        const [x, y] = [deLado(W, 0.42 * azar(i, 7)), P * azar(i, 8)];
        trazo(c, [[x, y], [x + 26, y - 9]], elige(['#ffd24a', '#ffe88a', '#f0a02a'], azar(i, 9)), 0.12 + 0.2 * azar(i, 10), 9);
      }
    }, 2);
    mancha(p, W * 0.04, P * 0.42, Math.max(W * 0.5, 280), P * 0.72, '#ffc83a', 0.78);
    for (const [x, y, r] of [[0.68, 0.12, 0.7], [0.84, 0.2, 0.9], [0.95, 0.11, 0.7], [0.93, 0.36, 0.6], [0.6, 0.07, 0.5]]) mancha(p, W * x, CORNISA + P * y, 40 * r * u, 40 * r * u, '#fff3b8', 0.9);
    mancha(p, W * 0.5, o.y + o.h * 0.5, o.w * 0.9, o.h * 0.8, '#ffe08a', 0.24);
    p.suelo(({ c, fondo, punto: en }) => {
      for (let v = 3, j = 0; v < fondo; v += 12, j++)
        for (let q = -W * 0.8 + (j % 2) * 11, i = 0; q < W * 0.8; q += 22, i++) {
          const k = i + j * 109;
          const [x, y, e] = en(q + 11, v);
          const calido = azar(k, 1) > (x / W) * 1.15;
          c.fillStyle = tono(elige(calido ? ['#ffd45a', '#f0a848', '#ffeaa8'] : ['#6f7fc8', '#8a6fb0', '#40508c'], azar(k, 2)), 0.12 + 0.34 * azar(k, 3));
          c.beginPath();
          c.ellipse(x, y, 9 * e, 3.4 * e * e, 0, 0, 7);
          c.fill();
        }
    }, 1);
    volumen(p, 0.8);
  },
  /** El dormitorio: paredes azul lila, la ventana entornada y una tarima de tablas rojizas. */
  dormitorio: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#8fa9d6', 0.54], ['#9db4dc', 0.5], ['#b8745a', 0.46], ['#6e3a2c', 0.46]);
    p.pared((c) => {
      for (let i = 0; i < 110; i++) {
        const [x, y] = [deLado(W, azar(i, 1)), P * azar(i, 2)];
        trazo(c, [[x, y], [x + 6 * (azar(i, 3) - 0.5), y + 50 + 70 * azar(i, 4)]], elige(['#c3d2f0', '#7f97cc', '#e6e6d0'], azar(i, 5)), 0.12 + 0.14 * azar(i, 6), 20);
      }
    }, 3);
    mancha(p, W * 0.1, P * 0.3, Math.max(W * 0.62, 380), P * 0.8, '#f6f3c8', 0.56);
    p.haz(W / 2 - o.w * 0.36, 40, W / 2, o.y + o.h * 0.6, o.w * 1.25, 0.55, '#fdfbe4');
    p.suelo(({ c, fondo, punto: en }) => {
      // Tablas que van hacia la pared
      for (let u = -W, i = 0; u < W; u += 34, i++) {
        const [a, b] = [en(u, 0), en(u, fondo)];
        trazo(c, [[a[0], a[1]], [b[0], b[1]]], i % 2 ? '#e0a07a' : '#6e3426', 0.24, 5);
      }
    }, 1);
    p.suelo((s) => s.mancha(-W * 0.12, s.fondo * 0.3, W * 0.4, '#fbeec0', 0.46), 0);
    volumen(p, 0.85);
  },
  /** La gitana dormida: el desierto bajo la luna, sin un ruido. */
  luna: (p) => {
    const { W, P, o } = p;
    tintar(p, ['#26486a', 0.66], ['#5f8a94', 0.52], ['#b29b74', 0.42], ['#4c3a2c', 0.48]);
    const u = talla(P);
    p.pared((c) => {
      // Las dunas, al fondo
      for (const [y, alto, color, a] of [[0.74, 26, '#6f8a88', 0.4], [0.82, 20, '#a08e70', 0.42], [0.9, 14, '#8a7452', 0.46]] as [number, number, string, number][]) {
        c.fillStyle = tono(color, a);
        c.beginPath();
        c.moveTo(-W * VUELO, P);
        for (let x = -W * VUELO; x <= W * (1 + VUELO); x += 16) c.lineTo(x, P * y + Math.sin(x / (210 * u) + y * 20) * alto * u);
        c.lineTo(W * (1 + VUELO), P);
        c.fill();
      }
    }, 3);
    for (let i = 0; i < 26; i++) mancha(p, deLado(W, azar(i, 1)), CORNISA + P * 0.55 * azar(i, 2), 5 + 5 * azar(i, 3), 5 + 5 * azar(i, 3), '#f4f6e4', 0.8);
    const [x, y] = [W * (W > 900 ? 0.86 : 0.82), Math.max(CORNISA + 46 * u, P * 0.14)];
    mancha(p, x, y, 150 * u, 150 * u, '#dfe8e0', 0.4);
    mancha(p, x, y, 40 * u, 40 * u, '#fdfbea', 0.95, 0.5);
    mancha(p, W * 0.5, o.y + o.h * 0.5, o.w * 0.8, o.h * 1.1, '#bcd4d4', 0.3);
    p.suelo(({ c, fondo, punto: en }) => {
      // Las ondas que deja el viento en la arena
      for (let v = 8; v < fondo; v += 13) {
        const puntos: Punto[] = [];
        for (let q = -W * 0.8; q <= W * 0.8; q += 26) {
          const [a, b] = en(q, v + Math.sin(q / 90 + v / 22) * 5);
          puntos.push([a, Math.max(P, b)]);
        }
        trazo(c, puntos, v % 2 ? '#e6d4a8' : '#5a452e', 0.26, 2.6 * en(0, v)[2]);
      }
    }, 1);
    p.suelo((s) => s.mancha(W * 0.16, s.fondo * 0.3, W * 0.36, '#e9e6cc', 0.36), 0);
    volumen(p, 0.85);
  },
} satisfies Partial<Record<Escena, (p: Pincel) => void>>;

function dorada(p: Pincel, flores: boolean) {
  const { W, P, o } = p;
  tintar(p, ['#4a3510', 0.6], ['#6e4f14', 0.54], ['#6a4c16', 0.42], ['#1d1606', 0.5]);
  p.haz(W / 2, 40, W / 2, o.y + o.h * 0.7, o.w * 1.6, 0.78, '#ffe08a');
  mancha(p, W / 2, o.y + o.h * 0.5, Math.max(o.w * 1.1, 310), o.h * 1.05, '#ffcf5a', 0.46);
  p.pared((c) => {
    const cerca = (x: number) => 1 - Math.min(1, Math.abs(x - W / 2) / (W * 0.62));
    if (flores)
      for (let i = 0; i < Math.min(2600, (W * P) / 330); i++) {
        const x = deLado(W, azar(i, 2));
        punto(c, x, P * azar(i, 3), 1.4 + 1.6 * azar(i, 4) ** 2, i % 6 ? '#ffd865' : '#fff4c0', (0.14 + 0.5 * azar(i, 1) ** 2) * (0.35 + 0.65 * cerca(x)));
      }
    else
      // Teselas sueltas, como si el vestido se hubiera deshecho en la pared
      for (let i = 0; i < Math.min(900, (W * P) / 900); i++) {
        const x = deLado(W, azar(i, 2));
        const l = 5 + 8 * azar(i, 4);
        c.fillStyle = tono(elige(['#ffd865', '#fff0b8', '#c98f2a', '#e9e2cc'], azar(i, 5)), (0.08 + 0.34 * azar(i, 1)) * (0.3 + 0.7 * cerca(x)));
        c.fillRect(x, P * azar(i, 3), l, l * (0.7 + azar(i, 6)));
      }
  }, 1);
  p.suelo((s) => {
    const colores = flores ? ['#8fbf4a', '#b07fd6', '#ffd23e', '#7f9fe6', '#f6f0e0', '#5f9a3a'] : ['#ffd865', '#fff0b8', '#c98f2a'];
    const n = flores ? Math.min(420, W * 0.6) : 90;
    for (let i = 0; i < n; i++) {
      const [x, y, e] = s.punto((azar(i, 15) - 0.5) * W * 1.4, s.fondo * azar(i, 16));
      s.c.fillStyle = tono(elige(colores, azar(i, 17)), 0.16 + 0.24 * azar(i, 18));
      s.c.beginPath();
      s.c.ellipse(x, y, 5 * e, 2.1 * e * e, 0, 0, 7);
      s.c.fill();
    }
  }, 1);
  p.suelo((s) => s.mancha(0, s.fondo * 0.24, W * 0.38, '#ffd268', 0.44), 0);
  volumen(p, 0.95);
}
