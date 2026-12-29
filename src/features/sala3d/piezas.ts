import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DataTexture,
  DoubleSide,
  type IUniform,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PMREMGenerator,
  PlaneGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  type Texture,
  Vector3,
  type WebGLRenderer,
} from 'three';

/**
 * Mobiliario de la sala con volumen de verdad. Todo está hecho con medidas y curvas, sin modelos descargados. Las unidades
 * son puntos de la pantalla, y la altura crece hacia arriba.
 */

// ------------------------------------------------------------------ Mallas

interface Trozo {
  punto: number[];
  uv: number[];
  cara: number[];
  /** Cuánta luz le llega a cada punto: en los rincones, menos. */
  luz: number[];
}
const vacio = (): Trozo => ({ punto: [], uv: [], cara: [], luz: [] });

/** Junta en una sola malla varios trozos, cada uno en su sitio. */
function unir(trozos: (Trozo | [Trozo, Matrix4])[]) {
  const t = vacio();
  const v = new Vector3();
  for (const pieza of trozos) {
    const [g, m] = Array.isArray(pieza) ? pieza : [pieza, null];
    const desde = t.punto.length / 3;
    for (let i = 0; i < g.punto.length; i += 3) {
      v.set(g.punto[i], g.punto[i + 1], g.punto[i + 2]);
      if (m) v.applyMatrix4(m);
      t.punto.push(v.x, v.y, v.z);
    }
    // Con una pieza en espejo, las caras quedarían del revés.
    const espejo = m && m.determinant() < 0;
    for (let i = 0; i < g.cara.length; i += 3) {
      const [a, b, c] = [g.cara[i], g.cara[i + 1], g.cara[i + 2]];
      t.cara.push(desde + a, desde + (espejo ? c : b), desde + (espejo ? b : c));
    }
    t.uv.push(...g.uv);
    t.luz.push(...g.luz);
  }
  return t;
}
export function malla(t: Trozo) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(t.punto), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(t.uv), 2));
  g.setAttribute('color', new BufferAttribute(new Float32Array(t.luz.flatMap((l) => [l, l, l])), 3));
  g.setIndex(t.cara);
  g.computeVertexNormals();
  return g;
}

/** Una tela de puntos de `n` por `m`. `f` da el punto y, si hace falta, su luz. */
function tela(n: number, m: number, f: (u: number, v: number) => [number, number, number, number?], cerrada = false): Trozo {
  const t = vacio();
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const [x, y, z, l = 1] = f(i / n, j / m);
      t.punto.push(x, y, z);
      t.uv.push(i / n, j / m);
      t.luz.push(l);
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      const b = cerrada && i === n - 1 ? j * (n + 1) : a + 1;
      t.cara.push(a, b, a + n + 1, b, b + n + 1, a + n + 1);
    }
  return t;
}

type Perfil = [radio: number, altura: number][];
/**
 * Pieza torneada: un perfil que da la vuelta. `arco` en vueltas, centrado delante. El perfil puede ir de arriba abajo o al
 * revés: siempre mira hacia fuera. Con `cuenco`, no: es un hueco que se ve por dentro, y va del borde al fondo.
 */
function torno(medidas: Perfil, lados = 40, arco = 1, cuenco = false): Trozo {
  const t = vacio();
  const sube = medidas.reduce((n, [r, y], i) => (i ? n + ((r + medidas[i - 1][0]) / 2) * (y - medidas[i - 1][1]) : 0), 0);
  const perfil = cuenco || sube >= 0 ? medidas : [...medidas].reverse();
  const luz = perfil.map(([r, y]) => {
    // Un hueco entre dos salientes recibe menos luz.
    let tapa = 0;
    for (const [q, z] of perfil) if (q > r) tapa = Math.max(tapa, (q - r) / (Math.abs(z - y) + (q - r) + 1));
    return 1 - tapa * 0.55;
  });
  for (let k = 0; k < perfil.length - 1; k++) {
    const [[r0, y0], [r1, y1]] = [perfil[k], perfil[k + 1]];
    if (r0 === r1 && y0 === y1) continue;
    const desde = t.punto.length / 3;
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados - 0.5) * arco * Math.PI * 2;
      for (const [r, y, l] of [
        [r0, y0, luz[k]],
        [r1, y1, luz[k + 1]],
      ]) {
        t.punto.push(Math.sin(a) * r, y, Math.cos(a) * r);
        t.uv.push((i / lados) * arco * 2, y / 260);
        t.luz.push(l);
      }
    }
    for (let i = 0; i < lados; i++) {
      const a = desde + i * 2;
      t.cara.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  return soldar(t);
}
/** Une los puntos que coinciden y tienen la misma luz, para que las curvas queden suaves. Las aristas de más de 40° se respetan. */
function soldar(t: Trozo): Trozo {
  const normales: Vector3[] = [];
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const de = (i: number, v: Vector3) => v.fromArray(t.punto, i * 3);
  for (let i = 0; i < t.cara.length; i += 3) {
    de(t.cara[i], a);
    de(t.cara[i + 1], b).sub(a);
    de(t.cara[i + 2], c).sub(a);
    const n = b.clone().cross(c);
    // Las caras sin superficie, como las del centro de una tapa, no mandan.
    for (const k of [0, 1, 2]) if (n.lengthSq() > 1e-9) (normales[t.cara[i + k]] ??= new Vector3()).add(n);
  }
  const vistos = new Map<string, number[]>();
  const nuevo = t.punto.map((_, i) => i).slice(0, t.punto.length / 3);
  nuevo.forEach((_, i) => {
    const clave = `${Math.round(t.punto[i * 3] * 50)},${Math.round(t.punto[i * 3 + 1] * 50)},${Math.round(t.punto[i * 3 + 2] * 50)}`;
    const lista = vistos.get(clave) ?? [];
    const igual = lista.find((j) => normales[i] && normales[j] && normales[i].angleTo(normales[j]) < 0.72);
    if (igual !== undefined) nuevo[i] = igual;
    else vistos.set(clave, [...lista, i]);
  });
  return { ...t, cara: t.cara.map((i) => nuevo[i]) };
}

/** Bloque con los cantos matados. */
function bloque(ancho: number, alto: number, fondo: number, canto = 1.5): Trozo {
  const caras: Trozo[] = [];
  const [x, y, z] = [ancho / 2, alto / 2, fondo / 2];
  const cara = (p: number[][], u: number, v: number) => {
    const t = vacio();
    p.forEach((q, i) => {
      t.punto.push(...q);
      t.uv.push([0, u, u, 0][i], [0, 0, v, v][i]);
      t.luz.push(1);
    });
    t.cara.push(0, 1, 2, 0, 2, 3);
    caras.push(t);
  };
  const c = canto;
  const [a, b, d] = [x - c, y - c, z - c];
  for (const s of [1, -1]) {
    cara([[-a * s, -b, z * s], [a * s, -b, z * s], [a * s, b, z * s], [-a * s, b, z * s]], ancho / 170, alto / 260);
    cara([[x * s, -b, d * s], [x * s, -b, -d * s], [x * s, b, -d * s], [x * s, b, d * s]], fondo / 170, alto / 260);
    cara([[-a, y * s, d * s], [a, y * s, d * s], [a, y * s, -d * s], [-a, y * s, -d * s]], ancho / 170, fondo / 260);
    // Cantos de arriba y de abajo, y de los lados.
    for (const q of [1, -1]) {
      cara(orden([[-a, b * q, z * s], [a, b * q, z * s], [a, y * q, d * s], [-a, y * q, d * s]], s * q), ancho / 170, 0.01);
      cara(orden([[x * s, b * q, -d], [x * s, b * q, d], [a * s, y * q, d], [a * s, y * q, -d]], -s * q), fondo / 170, 0.01);
      cara(orden([[a * q, -b, z * s], [x * q, -b, d * s], [x * q, b, d * s], [a * q, b, z * s]], s * q), 0.01, alto / 260);
    }
  }
  for (const i of [1, -1])
    for (const j of [1, -1])
      for (const k of [1, -1]) {
        const t = vacio();
        t.punto.push(...[[a * i, b * j, z * k], [x * i, b * j, d * k], [a * i, y * j, d * k]].flat());
        t.uv.push(0, 0, 0.01, 0, 0, 0.01);
        t.luz.push(1, 1, 1);
        t.cara.push(...(i * j * k > 0 ? [0, 1, 2] : [0, 2, 1]));
        caras.push(t);
      }
  return unir(caras);
}
const orden = (p: number[][], signo: number) => (signo > 0 ? p : [...p].reverse());

/** Tubo que sigue unos puntos; `grueso` da el radio a lo largo. */
function tubo(puntos: number[][], grueso: (t: number) => number, tramos = 60, lados = 10): Trozo {
  const curva = new CatmullRomCurve3(puntos.map((p) => new Vector3(...(p as [number, number, number]))));
  const { normals, binormals } = curva.computeFrenetFrames(tramos);
  const centro = new Vector3();
  return soldar(
    tela(lados, tramos, (u, v) => {
      const i = Math.round(v * tramos);
      curva.getPointAt(v, centro);
      const a = u * Math.PI * 2;
      const r = grueso(v);
      const [n, b] = [normals[i], binormals[i]];
      const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
      return [centro.x + n.x * c + b.x * s, centro.y + n.y * c + b.y * s, centro.z + n.z * c + b.z * s];
    }),
  );
}
const en = (x: number, y: number, z: number, giroY = 0, escala = 1) => new Matrix4().makeRotationY(giroY).scale(new Vector3(escala, escala, escala)).setPosition(x, y, z);
const suave = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ------------------------------------------------------------------ Columna

/** Radio del fuste por abajo y por arriba, y altos de basa y capitel. */
export const COLUMNA = { radio: 37, radioArriba: 32, basa: 92, capitel: 104 };

/** Hoja de acanto: sube pegada a la campana, se separa y la punta se enrolla hacia delante. */
function hoja(ancho: number, alto: number, vuelco: number, base: number): Trozo {
  const lobulos = 4.5;
  const rizo = vuelco * 0.46;
  const recto = alto - rizo;
  return tela(20, 30, (u, v) => {
    const lado = u * 2 - 1;
    const sube = Math.min(1, v / 0.6);
    const giro = Math.max(0, (v - 0.6) / 0.4) * 3.5;
    const y = recto * sube + Math.sin(giro) * rizo;
    const z = base + sube ** 2.4 * vuelco * 0.24 + (1 - Math.cos(giro)) * rizo;
    // El borde, recortado en lóbulos que miran hacia arriba.
    const diente = Math.abs(((v * lobulos * 1.35 + 0.15) % 1) - 0.5) * 2;
    const silueta = v < 0.62 ? 0.66 + 0.34 * Math.sin((v / 0.62) * Math.PI * 0.62) : Math.cos(((v - 0.62) / 0.38) * 1.18);
    const w = (ancho / 2) * silueta * (1 - 0.2 * diente ** 2.2 * suave(0.04, 0.2, v));
    const q = Math.abs(lado);
    const nervio = Math.exp(-((lado * 6) ** 2)) * 1.9;
    const abanico = Math.cos((q * 2.6 - v * lobulos * 1.35 - 0.15) * Math.PI * 2);
    const relieve = nervio + abanico * 0.85 * suave(0.12, 0.45, q) - q ** 2 * 3.4 + 1;
    const l = (0.36 + 0.64 * suave(0, 0.62, v)) * (0.8 + 0.2 * (abanico * 0.5 + 0.5)) * (1 - 0.35 * suave(2.2, 3.5, giro));
    return [lado * w, y - Math.sin(giro) * -relieve * 0.9, z + Math.cos(giro) * relieve, l];
  });
}

/** Voluta: una cinta que se enrolla. Se coloca mirando a una esquina. */
function voluta(radio: number, ancho: number): Trozo {
  const vueltas = 2.35;
  const paso = (t: number) => radio * Math.exp(-t * 2.15) + 0.6;
  const cinta = tela(6, 84, (u, v) => {
    const a = v * vueltas * Math.PI * 2 + Math.PI / 2;
    const canto = Math.abs(u * 2 - 1);
    const r = paso(v) + (canto > 0.6 ? 1.5 : 0) * (1 - v * 0.6);
    return [(u - 0.5) * ancho * (1 - v * 0.25), Math.sin(a) * r, Math.cos(a) * r, 0.55 + 0.45 * (1 - v) - (canto < 0.4 ? 0.1 : 0)];
  });
  // Los dos costados: la espiral vista de lado, con su canal hundido.
  const costado = (s: 1 | -1) =>
    tela(5, 84, (u, v) => {
      const a = v * vueltas * Math.PI * 2 + Math.PI / 2;
      const fuera = paso(v);
      const dentro = v + 1 / vueltas > 1 ? 0 : paso(v + 1 / vueltas);
      const r = fuera + (dentro - fuera) * u;
      const labio = Math.max(Math.exp(-((u * 6) ** 2)), 0) * 2.2 + Math.sin(u * Math.PI) * -1.4;
      return [s * ((ancho / 2) * (1 - v * 0.25) + labio), Math.sin(a) * r, Math.cos(a) * r, 0.62 + 0.38 * Math.exp(-u * 3)];
    });
  const ojo = torno([[0, ancho / 2 + 3.4], [2.2, ancho / 2 + 2.6], [3.4, ancho / 2 + 0.6], [3.6, ancho / 2 - 2]], 14);
  const tumbar = new Matrix4().makeRotationZ(-Math.PI / 2);
  const otro = new Matrix4().makeRotationZ(Math.PI / 2);
  return unir([cinta, [cinta, new Matrix4().makeScale(-1, 1, 1)], costado(1), [costado(1), new Matrix4().makeScale(-1, 1, 1)], [ojo, tumbar], [ojo, otro]]);
}

/** Ábaco: la losa de arriba, con los lados hundidos y las esquinas cortadas. */
function abaco(medio: number, alto: number): Trozo {
  const contorno: [number, number][] = [];
  for (let c = 0; c < 4; c++) {
    const g = (c * Math.PI) / 2;
    for (let i = 0; i <= 14; i++) {
      const s = i / 14;
      const x = (s * 2 - 1) * (medio - 5);
      const z = medio - Math.sin(s * Math.PI) * 9;
      contorno.push([x * Math.cos(g) + z * Math.sin(g), -x * Math.sin(g) + z * Math.cos(g)]);
    }
  }
  contorno.push(contorno[0]);
  const n = contorno.length - 1;
  const perfil: [number, number, number][] = [[0, 0, 0.35], [0.9, 0, 0.5], [0.94, 0, 0.7], [0.955, alto * 0.42, 0.9], [0.93, alto * 0.5, 0.6], [1, alto * 0.64, 1], [1, alto, 1], [0, alto, 1]];
  const trozos = perfil.slice(0, -1).map(([e0, y0, l0], k) => {
    const [e1, y1, l1] = perfil[k + 1];
    return tela(n, 1, (u, v) => {
      const [x, z] = contorno[Math.round(u * n)];
      const e = v ? e1 : e0;
      return [x * e, v ? y1 : y0, z * e, v ? l1 : l0];
    });
  });
  return unir(trozos);
}

/** La columna de alto `h`, con el pie en el suelo. Devuelve la madera y el oro por separado. */
export function columna(h: number) {
  const { radio: R, radioArriba: r, basa, capitel } = COLUMNA;
  const [desde, hasta] = [basa, h - capitel];
  const estrias = 20;
  const fuste = tela(estrias * 7, 44, (u, v) => {
    const a = (u - 0.5) * Math.PI * 1.5;
    // Arranques y remates más juntos, para que las estrías acaben redondas.
    const w = v < 0.34 ? v * 0.16 : v > 0.66 ? 1 - (1 - v) * 0.16 : 0.0544 + ((v - 0.34) / 0.32) * 0.8912;
    const alto = desde + (hasta - desde) * w;
    const radio = R + (r - R) * w ** 1.6;
    const f = ((((a / (Math.PI * 2)) * estrias) % 1) + 1.5) % 1;
    const s = Math.abs(f * 2 - 1);
    const orilla = Math.min(alto - desde, hasta - alto);
    const media = ((Math.PI * radio) / estrias) * 0.8;
    // Cerca del final la estría se estrecha en media luna.
    const cabe = orilla >= 14 + media ? 1 : orilla <= 14 ? 0 : Math.sqrt(1 - (1 - (orilla - 14) / media) ** 2);
    const hondo = cabe > 0 && s < 0.8 * cabe ? Math.sqrt(1 - (s / (0.8 * cabe)) ** 2) * 4.2 * cabe : 0;
    const q = radio - hondo;
    return [Math.sin(a) * q, alto, Math.cos(a) * q, 1 - (hondo / 4.2) * 0.5];
  });
  // En la madera, la veta va a lo largo.
  fuste.uv = fuste.uv.map((n, i) => (i % 2 ? (n * (hasta - desde)) / 420 : n * 1.5));

  const plinto = bloque(110, 34, 110, 2);
  const zocalo = bloque(98, 7, 98, 1.5);
  const madera = unir([
    fuste,
    [plinto, en(0, 17, 0)],
    [zocalo, en(0, 37.5, 0)],
    torno([[46, 41], [48.5, 43], [50, 47], [49.6, 51], [47, 55], [43, 57]], 44, 0.62),
    torno([[40, 69], [43.2, 71], [44.4, 74], [43.2, 77.5], [40, 79]], 44, 0.62),
  ]);
  const media = (radio: number, y: number, g: number): Perfil => Array.from({ length: 9 }, (_, i) => [radio + Math.sin((i / 8) * Math.PI) * g, y + (1 - Math.cos((i / 8) * Math.PI)) * g]);
  // Molduras doradas de la basa.
  const oro: (Trozo | [Trozo, Matrix4])[] = [
    torno([[43, 57], [44, 57], [44, 59.5], [41, 60], [38.6, 63], [38.6, 66], [41.5, 68.6], [41.5, 70]], 44, 0.62),
    torno([[40, 79], [41, 79], [41, 81.5], [39.6, 82]], 44, 0.62),
    torno(media(37.6, 82, 2.6), 44, 0.62),
    torno([[38, 87.2], [38.6, 87.2], [38.6, 89.6], [37, 92.4]], 44, 0.62),
    // Filo dorado del plinto.
    [bloque(112, 2.4, 112, 0.6), en(0, 32.4, 0)],
  ];
  // Capitel compuesto: astrágalo de perlas, dos filas de acanto, ovas, cuatro volutas y el ábaco.
  const y0 = hasta;
  oro.push(torno([[r, y0 - 1], [r + 2, y0 - 1], [r + 2, y0 + 1.5], [r, y0 + 2]], 44, 0.62));
  const perla = torno([[0, 2.9], [1.7, 2.4], [2.7, 1], [2.9, 0], [2.7, -1], [1.7, -2.4], [0, -2.9]], 8);
  for (let i = -8; i <= 8; i++) {
    const a = (i * Math.PI * 2) / 28;
    oro.push([perla, en(Math.sin(a) * (r + 1.6), y0 + 5, Math.cos(a) * (r + 1.6))]);
  }
  oro.push(torno([[r - 1, y0 + 2], [r - 1, y0 + 8], [r - 2, y0 + 30], [r + 1, y0 + 56], [r + 7, y0 + 74], [r + 9, y0 + 80]], 44, 0.62));
  const fila = (n: number, giro: number, t: Trozo, y: number) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + giro) / n) * Math.PI * 2;
      if (Math.cos(a) > -0.35) oro.push([t, en(0, y, 0, a)]);
    }
  };
  fila(8, 0.5, hoja(26, 64, 24, r - 0.5), y0 + 7);
  fila(8, 0, hoja(28, 40, 22, r + 0.5), y0 + 7);
  // Ovas bajo el ábaco.
  const ova = torno([[0, 5.2], [2.4, 4.6], [4, 2.4], [4.3, 0], [3.4, -3], [1.6, -5], [0, -5.6]], 10);
  oro.push(torno([[r + 7, y0 + 76], [r + 10, y0 + 78], [r + 15, y0 + 86], [r + 15, y0 + 91], [0, y0 + 91]], 44, 0.62));
  for (let i = -6; i <= 6; i++) {
    const a = (i * Math.PI * 2) / 20;
    oro.push([ova, en(Math.sin(a) * (r + 13), y0 + 83, Math.cos(a) * (r + 13), a)]);
  }
  const v = voluta(18, 14);
  for (const k of [0, 1, 2, 3]) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    if (Math.cos(a) > 0 || Math.abs(Math.sin(a)) > 0.7) oro.push([v, en(Math.sin(a) * (r + 21), y0 + 74, Math.cos(a) * (r + 21), a)]);
  }
  oro.push([abaco(56, 14), en(0, y0 + capitel - 14, 0)]);
  const flor = Array.from({ length: 6 }, (_, i): [Trozo, Matrix4] => {
    const petalo = torno([[0, 1.6], [2.4, 1], [3.1, 0], [2.4, -1], [0, -1.4]], 9);
    const g = (i / 6) * Math.PI * 2;
    return [petalo, new Matrix4().makeRotationX(Math.PI / 2).setPosition(Math.cos(g) * 4, y0 + capitel - 8 + Math.sin(g) * 4, 48.5)];
  });
  oro.push(...flor, [torno([[0, 2.6], [2, 2], [2.6, 0], [2, -1]], 10), new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, y0 + capitel - 8, 49.5)]);
  return { madera: malla(unir([madera])), oro: malla(unir(oro)) };
}

// ------------------------------------------------------------------ Candelabro

/** Dónde queda cada vela respecto al centro de la columna, y el alto del platillo sobre el centro del aplique. */
export const APLIQUE = { brazo: 60, vuelo: 26, platillo: 30, vela: 47 };

/** Aplique de latón con dos brazos en ese. El origen es el centro de su roseta. */
export function candelabro() {
  const { brazo, vuelo, platillo, vela } = APLIQUE;
  const laton: (Trozo | [Trozo, Matrix4])[] = [];
  const alFrente = new Matrix4().makeRotationX(Math.PI / 2);
  // Roseta ovalada con su marco de gallones.
  const roseta = torno([[0, 9], [5, 8.6], [7, 6.4], [8, 3.6], [11, 3], [12.6, 4.6], [14.6, 4.8], [16, 3], [16.6, 0], [17, -4]], 40);
  laton.push([roseta, alFrente.clone().premultiply(new Matrix4().makeScale(1, 1.75, 1))]);
  const gallon = torno([[0, 2], [1.7, 1.3], [2.2, 0], [1.4, -1.6], [0, -2]], 8);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    laton.push([gallon, en(Math.cos(a) * 13.6, Math.sin(a) * 23.8, 4)]);
  }
  // Remate de arriba en llama y colgante de abajo.
  laton.push([torno([[0, 27], [1.2, 23], [3.6, 16], [4.4, 11], [2.6, 7], [2.2, 5], [4.6, 3.4], [4.6, 1.6], [3, 0]], 20), en(0, 27, 1)]);
  laton.push([torno([[0, -21], [1.8, -19.5], [2.6, -17], [1.4, -14.4], [2.2, -12], [5, -8], [5.6, -4.6], [3.6, -1.6], [3.4, 0]], 20), en(0, -28, 1)]);
  // Nudo del que salen los brazos.
  laton.push([torno([[0, 15], [3.4, 14.4], [6, 11.6], [6.6, 8], [5.4, 4.4], [4, 2], [4, -3]], 24), alFrente.clone().setPosition(0, -9, 4)]);
  for (const s of [1, -1]) {
    const p = (x: number, y: number, z: number) => [x * s, y, z];
    laton.push(
      tubo(
        [p(1, -9, 13), p(11, -17, 19), p(26, -25, 23), p(42, -23, 25), p(54, -12, 26), p(59.4, 3, vuelo), p(brazo, platillo - 14, vuelo)],
        (t) => 2.9 - t * 0.7 + Math.exp(-(((t - 0.1) * 12) ** 2)) * 1.3,
        70,
        12,
      ),
      // Rizos: uno bajo el brazo y otro que vuelve hacia la roseta.
      tubo([p(28, -25.5, 23), p(38, -34, 24), p(47, -32, 25), p(49, -25, 25.4), p(44, -21.6, 25), p(41, -25, 24.6), p(43.4, -28, 24.6)], (t) => 1.9 - t * 0.9, 48, 8),
      tubo([p(12, -18, 19), p(13, -29, 21), p(6, -35, 21), p(1.8, -30, 20), p(4.6, -25.4, 19.6), p(8, -28, 19.8)], (t) => 1.9 - t * 0.9, 44, 8),
      tubo([p(52, -14, 26), p(43, -8, 26), p(35, -11, 25), p(34.6, -17, 25), p(39, -18, 25), p(39.4, -14, 25)], (t) => 1.7 - t * 0.8, 44, 8),
    );
    for (const [x, y, z, q] of [[43.4, -28, 24.6, 1.9], [8, -28, 19.8, 1.9], [39.4, -14, 25, 1.7]])
      laton.push([torno([[0, q], [q * 0.8, q * 0.6], [q, 0], [q * 0.8, -q * 0.6], [0, -q]], 10), en(x * s, y, z)]);
    // Balaustre, platillo y arandela.
    laton.push([
      torno(
        [[2, -16], [3.4, -14.6], [3.4, -13], [2.2, -11.6], [2.6, -9.6], [4.2, -7.4], [3.2, -5], [2.6, -4], [4, -3], [9, -2], [15, 0.6], [17.4, 3], [18, 3.2], [17.8, 4.1], [15.4, 2.9], [9, 1], [7.4, 1], [7.4, 3], [8.2, 3.6], [8.2, 6.6], [7.2, 7], [7.2, 4]],
        36,
      ),
      en(brazo * s, platillo, vuelo),
    ]);
  }
  // Las velas, con el borde comido por el calor, dos chorretones y la mecha.
  const cera: (Trozo | [Trozo, Matrix4])[] = [];
  const mecha: (Trozo | [Trozo, Matrix4])[] = [];
  for (const s of [1, -1]) {
    const fase = s * 1.3;
    const cuerpo = tela(30, 26, (u, v) => {
      const a = u * Math.PI * 2;
      const alto = 3 + (vela - 3) * v;
      const gota = [0.6 + fase, 2.5 + fase, 4.4 + fase].reduce((g, c, i) => {
        const d = Math.abs(((a - c + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        const baja = [0.42, 0.62, 0.25][i];
        return g + Math.exp(-((d * 4.6) ** 2)) * suave(baja - 0.03, baja + 0.06, v) * (1.1 + 0.9 * Math.exp(-(((v - baja - 0.04) * 16) ** 2)));
      }, 0);
      const r = 6.2 + gota + Math.sin(a * 3 + fase + v * 5) * 0.12;
      const borde = v === 1 ? Math.sin(a + fase) * 1.3 + Math.sin(a * 2.2) * 0.5 : 0;
      // Cerca de la llama, la cera deja pasar la luz.
      return [Math.cos(a) * r, alto + borde, Math.sin(a) * r, 0.62 + 1.9 * v ** 3.2];
    });
    const copa = tela(30, 6, (u, v) => {
      const a = u * Math.PI * 2;
      const r = 6.2 * (1 - v);
      const borde = (Math.sin(a + fase) * 1.3 + Math.sin(a * 2.2) * 0.5) * (1 - v);
      return [Math.cos(a) * r, vela + borde - Math.sin(v * Math.PI * 0.5) * 3.4, Math.sin(a) * r, 2.6 - v * 0.4];
    });
    const m = en(brazo * s, platillo, vuelo);
    cera.push([darVuelta(cuerpo), m], [darVuelta(copa), m]);
    mecha.push([torno([[0, vela + 5], [0.6, vela + 4.6], [0.8, vela - 4]], 8), m]);
  }
  return { laton: malla(unir(laton)), cera: malla(unir(cera)), mecha: malla(unir(mecha)) };
}
const darVuelta = (t: Trozo): Trozo => soldar({ ...t, cara: t.cara.flatMap((_, i, l) => (i % 3 ? [] : [l[i], l[i + 2], l[i + 1]])) });

// ------------------------------------------------------------------ Foco

/** Alto del foco colgado, y a qué altura está el eje sobre el que se inclina. */
export const FOCO = { alto: 54, eje: 21 };

/** Proyector de museo. `fijo` cuelga del techo; `cabeza` gira sobre su eje. El origen de los dos es el techo. */
export function foco() {
  const fijo = unir([
    torno([[0, 0], [11, 0], [11, -1.6], [10, -3.4], [6, -5], [3.4, -5.6], [2, -6.4], [1.8, -7.5], [1.8, -13], [3, -13.6], [3, -15], [0, -15]], 36),
  ]);
  const horquilla = tubo([[-16.4, -24, 0], [-16.4, -19, 0], [-14.6, -15.6, 0], [-9, -14.6, 0], [0, -14.4, 0], [9, -14.6, 0], [14.6, -15.6, 0], [16.4, -19, 0], [16.4, -24, 0]], () => 1.5, 60, 8);
  const tornillo = torno([[0, 3.4], [2.6, 3.2], [3.2, 2], [3.2, -1], [2, -1.4], [2, -4]], 18);
  const eje = (s: number): [Trozo, Matrix4] => [tornillo, new Matrix4().makeRotationZ((-Math.PI / 2) * s).setPosition(17 * s, -24, 0)];
  const y = (v: number) => -v;
  const aletas: Perfil = [];
  for (let i = 0; i < 5; i++) aletas.push([10.6, y(17 + i * 1.7)], [10.6, y(17.9 + i * 1.7)], [8.8, y(17.9 + i * 1.7)], [8.8, y(18.7 + i * 1.7)]);
  const cuerpo = torno([[0, y(15.8)], [7.6, y(15.8)], [8.8, y(16.8)], ...aletas, [10.4, y(25.6)], [12.2, y(26.6)], [12.8, y(28)], [14.2, y(40)]] as Perfil, 44);
  const aro = torno([[14.2, y(39.6)], [15, y(39.8)], [15.6, y(41)], [15.4, y(42.4)], [15.9, y(43)], [16.4, y(46)], [16, y(47.4)], [15, y(47.8)], [14.2, y(47)], [13.8, y(44)]], 44);
  const lente = tela(36, 6, (u, v) => {
    const a = u * Math.PI * 2;
    const r = 14 * (1 - v);
    return [Math.cos(a) * r, y(46.4 + Math.sin(v * Math.PI * 0.5) * 3.2), Math.sin(a) * r, 1];
  });
  return {
    fijo: malla(fijo),
    horquilla: malla(unir([horquilla])),
    cuerpo: malla(cuerpo),
    aro: malla(unir([aro, eje(1), eje(-1)])),
    lente: malla(darVuelta(lente)),
  };
}

// ------------------------------------------------------------------ Altavoz

/** `piloto`: la lucecita del frente, que se enciende cuando hay música. */
export const ALTAVOZ = { ancho: 48, alto: 104, fondo: 46, piloto: [15.5, 96, 24.4] as const };

/** Altavoz de suelo: caja de nogal, frente negro, tres conos con su aro de latón y patas torneadas. Mira hacia delante. */
export function altavoz() {
  const { ancho: w, alto: h, fondo: d } = ALTAVOZ;
  const pie = 6;
  const frente = d / 2;
  const alto = h - pie;
  // La caja se queda corta por delante para que quepan los conos; un marco de la misma madera la cierra.
  const hondo = 8;
  const listones: [Trozo, Matrix4][] = [];
  for (const q of [1, -1])
    listones.push([bloque(w, 4, hondo + 2, 1.6), en(0, pie + alto / 2 + (alto / 2 - 2) * q, frente - hondo / 2 - 1)], [bloque(4, alto - 6.4, hondo + 2, 1.6), en((w / 2 - 2) * q, pie + alto / 2, frente - hondo / 2 - 1)]);
  const madera = unir([[bloque(w, alto, d - hondo, 1.6), en(0, pie + alto / 2, -hondo / 2)], ...listones]);
  const conos: [number, number][] = [[16, pie + 21], [12.4, pie + 53.4], [6.6, pie + 77.5]];
  const negro: (Trozo | [Trozo, Matrix4])[] = [[tabla(w - 6, h - pie - 6, conos.map(([r, y]) => [r, y - pie - (h - pie) / 2])), en(0, pie + (h - pie) / 2, frente + 0.4)]];
  const laton: (Trozo | [Trozo, Matrix4])[] = [];
  const goma: (Trozo | [Trozo, Matrix4])[] = [];
  const cono: (Trozo | [Trozo, Matrix4])[] = [];
  /** Las tapas del centro de los conos, que se mueven con ellos. */
  const tapas: (Trozo | [Trozo, Matrix4])[] = [];
  const mirando = (y: number) => new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, y, frente + 0.4);
  const unCono = (r: number, y: number) => {
    // Aro con su bisel y cuatro tornillos, suspensión de goma, membrana y tapa del centro.
    laton.push([torno([[r + 2.6, 0], [r + 2.4, 1.3], [r + 1.4, 1.8], [r + 0.2, 1.4], [r, 0.2]], 48), mirando(y)]);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      goma.push([torno([[0, 1.9], [0.7, 1.7], [0.8, 0]], 8), mirando(y).multiply(new Matrix4().makeTranslation(Math.cos(a) * (r + 1.5), 0.3, Math.sin(a) * (r + 1.5)))]);
    }
    const g = r * 0.17;
    goma.push([torno(Array.from({ length: 9 }, (_, i): [number, number] => [r - (i / 8) * g, 0.2 + Math.sin((i / 8) * Math.PI) * g * 0.62]), 48), mirando(y)]);
    const q = r - g;
    const m = torno(Array.from({ length: 12 }, (_, i): [number, number] => [q - (i / 11) * (q - r * 0.26), 0.1 - Math.sin((i / 11) * Math.PI * 0.5) * r * 0.34 + (i % 2) * 0.12]), 48, 1, true);
    m.luz = m.luz.map((_, i) => 1 - 0.62 * (1 - Math.hypot(m.punto[i * 3], m.punto[i * 3 + 2]) / q));
    cono.push([m, mirando(y)]);
    tapas.push([torno([[0, -r * 0.36 + r * 0.17], [r * 0.12, -r * 0.36 + r * 0.155], [r * 0.23, -r * 0.36 + r * 0.1], [r * 0.31, -r * 0.36 - 0.2]], 32), mirando(y)]);
  };
  unCono(16, pie + 21);
  unCono(12.4, pie + 53.4);
  // Agudos: cúpula de latón en su bocina.
  const y = pie + 77.5;
  laton.push([torno([[8.8, 0], [8.6, 1.2], [7.8, 1.7], [6.8, 1.3], [6.6, 0.4]], 40), mirando(y)]);
  goma.push([torno([[6.6, 0.6], [4.6, -0.7], [3.2, -1.2]], 36, 1, true), mirando(y)]);
  laton.push([torno([[0, 1.2], [1.4, 0.95], [2.6, 0.2], [3.3, -0.9]], 28), mirando(y)]);
  // Patas y su base.
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]])
    laton.push([torno([[0, 0], [1.6, 0], [2.6, 1.4], [3.2, 3.4], [2.4, 4.6], [3, 5.4], [3, 6.4]], 18), en(x * (w / 2 - 6), 0, z * (d / 2 - 6))]);
  // Filo de latón entre la madera y el frente.
  laton.push([tabla(w - 4.8, alto - 4.8, conos.map(([r, y]) => [r + 1, y - pie - alto / 2])), en(0, pie + alto / 2, frente - 0.4)]);
  return { madera: malla(madera), negro: malla(unir(negro)), laton: malla(unir(laton)), goma: malla(unir(goma)), cono: malla(unir(cono)), tapas: malla(unir(tapas)) };
}
/** Tabla plana de cantos redondos con agujeros para los conos: cada uno, su radio y su altura desde el centro. */
function tabla(ancho: number, alto: number, agujeros: [number, number][]): Trozo {
  const [x, y, r] = [ancho / 2, alto / 2, 3];
  const forma = new Shape();
  forma.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  forma.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  forma.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  forma.holes = agujeros.map(([q, h]) => new Path().absarc(0, h, q, 0, Math.PI * 2, true));
  const g = new ShapeGeometry(forma, 28);
  const punto = [...g.attributes.position.array];
  return { punto, uv: [...g.attributes.uv.array], cara: [...g.index!.array], luz: Array(punto.length / 3).fill(1) };
}

// ------------------------------------------------------------------ Materiales y luz

/** Sombra blanda que deja un mueble en el suelo, justo donde apoya. */
export function sombraDeSuelo() {
  const n = 64;
  const datos = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [x, y] = [Math.abs((i + 0.5) / n - 0.5) * 2, Math.abs((j + 0.5) / n - 0.5) * 2];
      // Un cuadrado de esquinas muy redondas, oscuro en el centro.
      const d = (x ** 3 + y ** 3) ** (1 / 3);
      datos[(j * n + i) * 4 + 3] = Math.round(235 * (1 - suave(0.42, 1, d)));
    }
  const dibujo = new DataTexture(datos, n, n);
  dibujo.magFilter = LinearFilter;
  dibujo.needsUpdate = true;
  return new MeshBasicMaterial({ map: dibujo, transparent: true, depthWrite: false, toneMapped: false });
}

/** Lo que reflejan el latón y el barniz: un techo cálido, una pared azul, el suelo de madera y dos focos. */
export function reflejos(motor: WebGLRenderer) {
  const sala = new Scene();
  const pared = (hex: number, fuerza: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(fuerza), side: 2 }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sala.add(m);
  };
  pared(0x5a3a20, 0.55, 40, 40, 0, 10, 0);
  pared(0x4a2c17, 0.5, 40, 40, 0, -10, 0);
  pared(0x14263f, 1.1, 40, 20, 0, 0, -20);
  pared(0x0b1220, 0.7, 40, 20, 0, 0, 20);
  pared(0x101c30, 0.8, 40, 20, -20, 0, 0);
  pared(0x101c30, 0.8, 40, 20, 20, 0, 0);
  // Ventanas de luz: arriba al frente, y dos más bajas a los lados.
  pared(0xfff0d6, 13, 9, 3.2, 0, 9, 8);
  pared(0xffecd0, 6, 2.2, 7, -11, 3, 9);
  pared(0xffecd0, 6, 2.2, 7, 11, 3, 9);
  pared(0x9dbbe6, 2.4, 3, 9, -15, 1, -2);
  pared(0x9dbbe6, 2.4, 3, 9, 15, 1, -2);
  const horno = new PMREMGenerator(motor);
  const { texture } = horno.fromScene(sala, 0.025);
  horno.dispose();
  sala.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      (o.material as MeshBasicMaterial).dispose();
    }
  });
  return texture;
}

/** Luz de las velas de la propia columna. Va dentro del material: así vale igual para todas y no cuesta como una luz de verdad. */
export type LuzDeVela = { velas: IUniform<Vector3[]>; fuerza: IUniform<number> };
function conVela(m: MeshStandardMaterial, luz?: LuzDeVela) {
  if (!luz) return m;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { velas: luz.velas, fuerzaVela: luz.fuerza });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 aqui; varying vec3 haciaFuera;').replace('#include <begin_vertex>', '#include <begin_vertex>\naqui = position; haciaFuera = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 aqui; varying vec3 haciaFuera; uniform vec3 velas[2]; uniform float fuerzaVela;')
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        for (int i = 0; i < 2; i++) {
          vec3 l = velas[i] - aqui; float d2 = dot(l, l);
          float cae = fuerzaVela / (1. + d2 / 900.);
          float da = max(dot(normalize(haciaFuera), l / sqrt(d2)), 0.) * .85 + .15;
          vec3 tono = vec3(1., .62, .27) * cae * da;
          reflectedLight.directDiffuse += tono * diffuseColor.rgb;
          reflectedLight.directSpecular += tono * material.specularColor * (1. - material.roughness) * .55;
        }`,
      );
  };
  return m;
}

export function materiales(nogal: Texture, luz?: LuzDeVela) {
  const m = (p: ConstructorParameters<typeof MeshStandardMaterial>[0], vela = true) => conVela(new MeshStandardMaterial({ vertexColors: true, ...p }), vela ? luz : undefined);
  return {
    madera: m({ map: nogal, color: 0xc2ae9d, roughness: 0.4, metalness: 0, envMapIntensity: 0.8 }),
    oro: m({ color: 0xe8c57f, roughness: 0.34, metalness: 1, envMapIntensity: 1.25, side: DoubleSide }),
    laton: m({ color: 0xeecf90, roughness: 0.2, metalness: 1, envMapIntensity: 1.2 }),
    cera: m({ color: 0xe8cb92, roughness: 0.55, metalness: 0, envMapIntensity: 0.5 }, false),
    negro: m({ color: 0x0f0e0e, roughness: 0.5, metalness: 0, envMapIntensity: 0.55 }, false),
    metalNegro: m({ color: 0x1b222e, roughness: 0.34, metalness: 0.75, envMapIntensity: 1.1 }, false),
    goma: m({ color: 0x1a1917, roughness: 0.62, metalness: 0, envMapIntensity: 0.7 }, false),
    cono: m({ color: 0x4a4138, roughness: 0.7, metalness: 0.1, envMapIntensity: 0.8 }, false),
    luz: new MeshBasicMaterial({ color: new Color(0xfff1cc), toneMapped: false, side: DoubleSide }),
  };
}
export type Materiales = ReturnType<typeof materiales>;
