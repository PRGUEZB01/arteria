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
