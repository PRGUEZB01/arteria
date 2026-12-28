import {
  BufferAttribute,
  BufferGeometry,
  type IUniform,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';

import type { Bulto } from './modelos';
import medidas from './peana.json';
import { ajustar, entrar, pintar, salir } from './taller';

const { ancho: W, alto: H, fondo: D, chaflan: C, caras, perfil } = medidas;
/** Distancia del ojo, la misma que usa la sala al girar las obras. */
const OJO = 900;
/** Dónde está la pared, contando desde el borde de delante. */
const PARED = 205;
/** Sobre qué línea gira al rodearlo: el centro de la tapa. */
const EJE = D / 2;

export interface Reparto {
  /** Lienzo. */
  ancho: number;
  alto: number;
  /** Del borde de abajo del lienzo al pie del pedestal. */
  pie: number;
  /** Ancho del pedestal en la pantalla. */
  pedestal: number;
  /** Alto de la escultura en la pantalla. */
  escultura: number;
}

/** Planta achaflanada a la profundidad del perfil: media vuelta, de lado a lado por delante. */
function planta(v: number) {
  const [a, b] = [W / 2 - v, D / 2 - v];
  const q = C - v * (2 - Math.SQRT2);
  return [
    [-a, -b + q],
    [-a, b - q],
    [-a + q, b],
    [a - q, b],
    [a, b - q],
    [a, -b + q],
  ];
}

/** Las cinco caras que se pueden llegar a ver, con sus molduras. */
function cuerpo() {
  const punto: number[] = [];
  const uv: number[] = [];
  const cara: number[] = [];
  const { frente, chaflan, lado } = caras;
  const tramos = [lado, chaflan, frente, [chaflan[1], chaflan[0]], [lado[1], lado[0]]];
  tramos.forEach(([u0, u1], t) => {
    const desde = punto.length / 3;
    for (const [y, v, s] of perfil) {
      const [p, q] = [planta(v)[t], planta(v)[t + 1]];
      punto.push(p[0], -y, p[1] - D / 2, q[0], -y, q[1] - D / 2);
      uv.push(u0, 1 - s, u1, 1 - s);
    }
    for (let i = 0; i < perfil.length - 1; i++) {
      const k = desde + i * 2;
      cara.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  });
  return malla(punto, uv, cara);
}

/** La tapa, vista desde arriba. */
function tapa() {
  const borde = planta(perfil[0][1]);
  const orden = [...borde, [W / 2 - C, -D / 2 + perfil[0][1]], [-W / 2 + C, -D / 2 + perfil[0][1]]];
  const punto = orden.flatMap(([x, z]) => [x, 0, z - D / 2]);
  const uv = orden.flatMap(([x, z]) => [x / W + 0.5, 0.5 - z / D]);
  const cara: number[] = [];
  for (let i = 1; i < orden.length - 1; i++) cara.push(0, i, i + 1);
  return malla(punto, uv, cara);
}

function malla(punto: number[], uv: number[], cara: number[]) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(punto), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(cara);
  return g;
}

/** Lo que comparten los dibujos de luz: dónde está la escultura y cómo da sombra. */
const COMUN = /* glsl */ `
  uniform sampler2D figura;
  uniform vec4 sitio; // centro x, plano z, ancho y alto
  uniform vec2 puntos;
  uniform vec3 ojo;
  varying vec3 lugar;
  float planta(vec2 p) {
    vec2 q = abs(p - vec2(0., ${(-D / 2).toFixed(1)})) - vec2(${(W / 2).toFixed(1)}, ${(D / 2).toFixed(1)});
    float c = (q.x + q.y + ${C.toFixed(1)}) * .7071;
    float recto = max(q.x, q.y);
    return max(max(recto, c), length(max(q, 0.)) * step(0., min(q.x, q.y)));
  }
  float mancha(vec3 q, float blando) {
    vec2 uv = vec2((q.x - sitio.x) / sitio.z + .5, q.y / sitio.w);
    vec2 paso = blando / sitio.zw;
    float nivel = max(0., log2(blando * puntos.y / sitio.w) - .2);
    float a = 0.;
    for (int i = 0; i < 40; i++) {
      float g = float(i) * 2.39996, r = sqrt((float(i) + .5) / 40.);
      vec2 p = uv + vec2(cos(g), sin(g)) * r * paso;
      a += textureLod(figura, clamp(p, .001, .999), nivel).a * step(0., p.x) * step(p.x, 1.) * step(-.02, p.y) * step(p.y, 1.);
    }
    return a / 40.;
  }
  // Sombra que deja la escultura en un punto, con la luz en l.
  float sombra(vec3 p, vec3 l, float radio) {
    float t = (sitio.y - p.z) / (l.z - p.z);
    if (t <= 0. || t >= 1.) return 0.;
    return mancha(mix(p, l, t), 1.5 + t * radio);
  }
`;
const VERTICE = /* glsl */ `
  varying vec3 lugar; varying vec2 vUv;
  void main() { lugar = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`;

/**
 * Las sombras no dependen de quién mira: se calculan una vez, en una imagen pequeña, y luego solo se consultan. Hacerlo en
 * cada dibujo ahogaba al móvil.
 */
const PLANO_PARED = { ancho: 680, alto: 800 };
const HORNO_V = /* glsl */ `
  uniform float mesa; varying vec3 lugar;
  void main() {
    lugar = mesa > .5
      ? vec3(position.x * ${(W / 2).toFixed(1)}, 0., ${(-D / 2).toFixed(1)} - position.y * ${(D / 2).toFixed(1)})
      : vec3(position.x * ${(PLANO_PARED.ancho / 2).toFixed(1)}, ${(PLANO_PARED.alto / 2 - H).toFixed(1)} + position.y * ${(PLANO_PARED.alto / 2).toFixed(1)}, ${(-PARED).toFixed(1)});
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;
const HORNO_F = /* glsl */ `
  uniform float mesa; uniform vec3 base;
  ${COMUN}
  void main() {
    if (mesa > .5) {
      vec2 f = (lugar.xz - vec2(0., ${(-D * 0.52).toFixed(1)})) / vec2(150., 95.);
      float s = sombra(lugar, vec3(-90., 760., 250.), 60.);
      float vela = sombra(lugar, vec3(250., 300., 120.), 70.) * .35;
      // La sombra justa donde apoya la roca.
      vec2 r = (lugar.xz - vec2(sitio.x + sitio.z * base.y, sitio.y - base.z)) / vec2(sitio.z * base.x * .5, base.z + 1.);
      float lejos = max((length(r) - 1.) * base.z, 0.);
      float junto = exp(-lejos / 7.) * .86 + exp(-lejos / 26.) * .30;
      float luz = (.55 + 1.75 * exp(-dot(f, f))) * (1. - .72 * s) * (1. - vela) * (1. - min(junto, .95));
      vec2 b = (lugar.xz - vec2(-40., -40.)) / vec2(120., 46.);
      float brillo = exp(-dot(b, b)) * .045 * (1. - .8 * s);
      gl_FragColor = vec4(luz / 2.4, brillo * 8., 0., 1.);
    } else {
      // La luz de las velas y del foco proyecta la silueta en la pared, a los dos lados.
      float a = sombra(lugar, vec3(-430., 640., 560.), 95.) * .46 + sombra(lugar, vec3(470., 560., 520.), 130.) * .20;
      a = 1. - (1. - a) * (1. - .55 * exp(-length(max(abs(lugar.xy - vec2(8., -90.)) - vec2(118., 60.), 0.)) / 26.));
      a *= smoothstep(${(-H).toFixed(1)}, ${(-H + 90).toFixed(1)}, lugar.y);
      gl_FragColor = vec4(a, 0., 0., 1.);
    }
  }
`;

const TAPA = /* glsl */ `
  uniform sampler2D piedra; uniform sampler2D luces;
  varying vec2 vUv;
  ${COMUN}
  void main() {
    vec3 c = texture2D(piedra, vUv).rgb;
    vec2 l = texture2D(luces, vUv).rg;
    // Pulido: refleja lo que tiene encima y la luz del foco.
    float pulido = smoothstep(16., 17., -planta(lugar.xz)) * .85 + .15;
    vec3 v = normalize(lugar - ojo);
    float t = (sitio.y - lugar.z) / v.z;
    vec3 q = lugar + vec3(v.x, -v.y, v.z) * t;
    vec2 uv = vec2((q.x - sitio.x) / sitio.z + .5, q.y / sitio.w);
    vec4 espejo = t > 0. && uv.y < 1. ? textureLod(figura, clamp(uv, .001, .999), 2.2 + q.y * .02) : vec4(0.);
    c = c * l.r * 2.4 + espejo.rgb * espejo.a * .34 * pulido * exp(-q.y / 90.) + vec3(1., .86, .62) * l.g / 8. * pulido;
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }
`;

const PENUMBRA = /* glsl */ `
  uniform float suelo; uniform sampler2D luces;
  uniform vec4 marco; // lienzo en puntos de dibujo y margen del fundido
  varying vec2 vUv;
  ${COMUN}
  void main() {
    float a;
    if (suelo > .5) {
      float d = max(planta(lugar.xz), 0.);
      a = .70 * exp(-d / 9.) + .34 * exp(-d / 34.);
    } else a = texture2D(luces, vUv).r;
    vec2 e = min(gl_FragCoord.xy, marco.xy - gl_FragCoord.xy) / marco.z;
    a *= smoothstep(0., 1., e.x) * smoothstep(0., .5, e.y);
    gl_FragColor = vec4(vec3(.012, .018, .035) * a, a);
  }
`;

/** La escultura es su foto recortada, algo abombada hacia el centro para que al pasar tenga cuerpo. */
const FIGURA_V = /* glsl */ `
  uniform sampler2D figura; uniform float bulto; varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z += smoothstep(.15, 1., textureLod(figura, uv, 6.5).a) * bulto;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`;
const FIGURA_F = /* glsl */ `
  uniform sampler2D figura; varying vec2 vUv;
  void main() {
    vec4 c = texture2D(figura, vUv);
    // Primero el color de pantalla y luego la transparencia: al revés queda un filo claro en el contorno.
    gl_FragColor = vec4(linearToOutputTexel(vec4(c.rgb, 1.)).rgb * c.a, c.a);
  }
`;

let compilado = false;
let guardado: { cuerpo: BufferGeometry; tapa: BufferGeometry } | null = null;
const cargador = new TextureLoader();
async function pedir(uri: string) {
  const t: Texture = await cargador.loadAsync(uri);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Cada dibujo se carga una vez y lo comparten todas las obras que lo usan. La última en irse lo suelta. */
const enUso = new Map<string, { textura: Promise<Texture>; usos: number }>();
function cargar(uri: string) {
  const u = enUso.get(uri) ?? { textura: pedir(uri), usos: 0 };
  u.usos++;
  enUso.set(uri, u);
  u.textura.catch(() => enUso.delete(uri));
  return u.textura;
}
function descargar(uri: string) {
  const u = enUso.get(uri);
  if (!u || --u.usos > 0) return;
  enUso.delete(uri);
  u.textura.then((t) => t.dispose()).catch(() => {});
}

export interface Dibujos {
  figura: string;
  madera: string;
  piedra: string;
  base: Bulto['base'];
  vista: Bulto['vista'];
  corrida: number;
  /** Para sacar la imagen fija del pedestal. */
  sinFigura?: boolean;
}

export interface EscenaPeana {
  medir: (r: Reparto) => void;
  /** Vista de lado, como si se girara el pedestal sobre sí mismo. En radianes; positivo, el frente va hacia la derecha. */
  rodear: (angulo: number, alPasar?: boolean) => void;
  soltar: () => void;
}

export async function montarPeana(lienzo: HTMLCanvasElement, dibujos: Dibujos): Promise<EscenaPeana> {
  const motor = entrar();
  const { altura: ALTURA, apoyo: APOYO } = dibujos.vista;
  // Lo que sube en la pantalla el punto de apoyo respecto al borde de delante.
  const SUBE = (ALTURA * APOYO) / (OJO + APOYO);
  const [figura, madera, piedra] = await Promise.all([dibujos.figura, dibujos.madera, dibujos.piedra].map(cargar));
  guardado ??= { cuerpo: cuerpo(), tapa: tapa() };
  const hoja = figura.image as { width: number; height: number };
  const comun: Record<string, IUniform> = {
    figura: { value: figura },
    sitio: { value: [0, -APOYO, 1, 1] },
    puntos: { value: new Vector2(hoja.width, hoja.height) },
    ojo: { value: new Vector3() },
  };
  const marco = { value: [1, 1, 1, 0] };
  const dibujo = (fragmentShader: string, uniforms: Record<string, IUniform>, vertexShader = VERTICE, transparente = true) =>
    new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: transparente, premultipliedAlpha: true, depthWrite: !transparente });

  const enPared = new WebGLRenderTarget(340, 400, { depthBuffer: false });
  const enMesa = new WebGLRenderTarget(600, 344, { depthBuffer: false });
  const mesaOno = { value: 0 };
  const horno = new Mesh(
    new PlaneGeometry(2, 2),
    dibujo(HORNO_F, { ...comun, mesa: mesaOno, base: { value: new Vector3(dibujos.base.ancho, dibujos.base.centro, dibujos.base.fondo) } }, HORNO_V, false),
  );
  horno.frustumCulled = false;
  const hornear = () => {
    for (const [hoja, mesa] of [
      [enPared, 0],
      [enMesa, 1],
    ] as const) {
      mesaOno.value = mesa;
      motor.setRenderTarget(hoja);
      motor.render(horno, camara);
    }
    motor.setRenderTarget(null);
  };

  const sala = new Scene();
  const pared = new Mesh(
    new PlaneGeometry(PLANO_PARED.ancho, PLANO_PARED.alto).translate(0, PLANO_PARED.alto / 2 - H, -PARED),
    dibujo(PENUMBRA, { ...comun, marco, suelo: { value: 0 }, luces: { value: enPared.texture } }),
  );
  const suelo = new Mesh(
    new PlaneGeometry(700, 420).rotateX(-Math.PI / 2).translate(0, -H, -D / 2 + 20),
    dibujo(PENUMBRA, { ...comun, marco, suelo: { value: 1 }, luces: { value: null } }),
  );
  const caja = new Mesh(guardado.cuerpo, new MeshBasicMaterial({ map: madera }));
  const mesa = new Mesh(guardado.tapa, dibujo(TAPA, { ...comun, piedra: { value: piedra }, luces: { value: enMesa.texture } }, VERTICE, false));
  const bulto = { value: 0 };
  const talla = new Mesh(new PlaneGeometry(1, 1, 36, 60), dibujo(FIGURA_F, { ...comun, bulto }, FIGURA_V));
  // El orden es el de la distancia: de la pared hacia quien mira.
  [pared, suelo, caja, mesa, talla].forEach((m, i) => {
    m.renderOrder = i;
    m.frustumCulled = false;
    sala.add(m);
  });
  talla.material.depthTest = false;
  let medida = { ancho: 1, alto: 1 };
  const camara = new PerspectiveCamera();
  camara.matrixAutoUpdate = false;
  camara.matrixWorldAutoUpdate = false;
  // La sombra de la pared no gira con el pedestal.
  pared.matrixAutoUpdate = pared.matrixWorldAutoUpdate = false;
  const vuelta = new Matrix4();
  if (dibujos.sinFigura) talla.visible = false;
  let r: Reparto = { ancho: 1, alto: 1, pie: 0, pedestal: W, escultura: 1 };
  // La primera vez se preparan los programas; luego ya están hechos y esperar solo retrasaría.
  if (!compilado) await motor.compileAsync(sala, camara);
  compilado = true;

  const dibujar = (angulo: number, alPasar: boolean) => {
    // Girar el pedestal es lo mismo que moverse alrededor de él: así las luces y las sombras no hay que tocarlas.
    vuelta.makeTranslation(0, 0, -EJE).multiply(new Matrix4().makeRotationY(-angulo)).multiply(new Matrix4().makeTranslation(0, 0, EJE));
    const k = r.pedestal / W;
    const [x0, x1] = [-r.ancho / 2 / k, r.ancho / 2 / k];
    const y0 = -H - r.pie / k;
    const y1 = y0 + r.alto / k;
    const n = 60 / OJO;
    camara.projectionMatrix.makePerspective(x0 * n, x1 * n, (y1 - ALTURA) * n, (y0 - ALTURA) * n, 60, OJO + 900);
    camara.projectionMatrixInverse.copy(camara.projectionMatrix).invert();
    camara.matrixWorld.copy(vuelta).multiply(new Matrix4().makeTranslation(0, ALTURA, OJO));
    camara.matrixWorldInverse.copy(camara.matrixWorld).invert();
    const ojo = comun.ojo.value as Vector3;
    ojo.setFromMatrixPosition(camara.matrixWorld);
    pared.matrixWorld.copy(vuelta);
    // La figura mira casi del todo a quien pasa: así no se ve plana, y lo que le falta por girar le da relieve.
    const mira = Math.atan2(ojo.x, ojo.z + APOYO) * 0.8;
    // De frente es la foto tal cual, idéntica a la imagen fija. Al girar se abomba un poco; lo abombado queda más cerca y se compensa.
    bulto.value = medida.ancho * 0.16 * Math.min(1, Math.abs(angulo) * 5);
    const menos = 1 - (bulto.value * 0.3) / (OJO + APOYO);
    talla.scale.set(medida.ancho * menos, medida.alto * menos, 1);
    talla.position.set(medida.ancho * dibujos.corrida, (medida.alto * menos) / 2, -APOYO);
    talla.rotation.y = mira;
    pintar(lienzo, sala, camara, {
      alPasar,
      alMedir: (p) => {
        marco.value = [lienzo.width * p, lienzo.height * p, lienzo.width * p * 0.12, 0];
      },
    });
  };

  return {
    medir(nuevo) {
      r = nuevo;
      ajustar(lienzo, r.ancho, r.alto);
      const k = r.pedestal / W;
      const alto = ((r.escultura / k - SUBE) * (OJO + APOYO)) / OJO;
      const ancho = (alto * hoja.width) / hoja.height;
      comun.sitio.value = [ancho * dibujos.corrida, -APOYO, ancho, alto];
      medida = { ancho, alto };
      hornear();
    },
    rodear: (angulo, alPasar = false) => dibujar(angulo, alPasar),
    soltar() {
      for (const uri of [dibujos.figura, dibujos.madera, dibujos.piedra]) descargar(uri);
      for (const t of [enPared, enMesa]) t.dispose();
      for (const m of [pared, suelo, talla, horno]) m.geometry.dispose();
      for (const m of [pared, suelo, caja, mesa, talla, horno]) m.material.dispose();
      salir();
    },
  };
}
