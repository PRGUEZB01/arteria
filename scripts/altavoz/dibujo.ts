// Lo que se ejecuta dentro del navegador para dibujar el altavoz. Lo prepara `scripts/altavoz/hacer.mjs`.
import {
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three';

import { ALTAVOZ, altavoz, materiales, reflejos, sombraDeSuelo } from './piezas';

/**
 * Grados que se ve girado en cada dibujo: llegando desde el fondo, en su sitio (el del medio) y yéndose por la izquierda. En su
 * sitio mira hacia la derecha, al centro de la sala. Salen de andar por el pasillo de `src/ui/geometria.ts` junto a él.
 */
const GIROS = [80, 78, 71, 60, 46, 30, 14, 0, -12, -20, -26];
const ESCALA = 3;
/** Caja de cada dibujo, en unidades del altavoz: sobra sitio para girar y para la sombra. */
const CAJA = { ancho: 84, alto: 124, pie: 13 };

async function dibujar() {
  const [w, h] = [CAJA.ancho * ESCALA, CAJA.alto * ESCALA];
  const motor = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  motor.setClearColor(0, 0);
  // Se dibuja al doble y se reduce, para que los cantos queden finos.
  motor.setSize(w * 2, h * 2, false);
  motor.toneMapping = NeutralToneMapping;
  motor.shadowMap.enabled = true;
  motor.shadowMap.type = PCFSoftShadowMap;
  const nogal = await new TextureLoader().loadAsync('nogal.webp');
  nogal.colorSpace = SRGBColorSpace;
  nogal.wrapS = nogal.wrapT = RepeatWrapping;
  nogal.anisotropy = 16;
  const mat = materiales(nogal);
  const escena = new Scene();
  escena.environment = reflejos(motor);
  const sol = new DirectionalLight(0xfff0dc, 2.6);
  sol.position.set(150, 330, 300);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -110, right: 110, top: 130, bottom: -110, near: 1, far: 900 });
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.5;
  sol.shadow.radius = 6;
  const foco = new PointLight(0xffe2b4, 1.5, 0, 0);
  foco.position.set(260, 420, 200);
  escena.add(sol, foco, new HemisphereLight(0x9db7dc, 0x3a2412, 1));
  const v = altavoz();
  const mueble = new Group();
  const pon = (g: Mesh['geometry'], m: Mesh['material']) => {
    const o = new Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    mueble.add(o);
    return o;
  };
  pon(v.madera, mat.madera);
  pon(v.negro, mat.negro);
  pon(v.laton, mat.laton);
  pon(v.goma, mat.goma);
  const cono = pon(v.cono, mat.cono);
  const tapas = pon(v.tapas, mat.laton);
  const sombra = new Mesh(new PlaneGeometry(1, 1), sombraDeSuelo());
  sombra.rotation.x = -Math.PI / 2;
  sombra.scale.set(ALTAVOZ.ancho * 1.62, ALTAVOZ.fondo * 1.75, 1);
  sombra.position.set(-3, 0.2, 0);
  mueble.add(sombra);
  escena.add(mueble);
  const d = 900;
  const subida = 0.32;
  const camara = new PerspectiveCamera((2 * Math.atan(CAJA.alto / 2 / d) * 180) / Math.PI, CAJA.ancho / CAJA.alto, 100, 2000);
  const centro = CAJA.alto / 2 - CAJA.pie;
  camara.position.set(0, centro + Math.sin(subida) * d, Math.cos(subida) * d);
  camara.lookAt(0, centro, 0);
  camara.updateMatrixWorld();
  const hoja = document.createElement('canvas');
  hoja.width = w * GIROS.length;
  hoja.height = h;
  const x = hoja.getContext('2d')!;
  x.imageSmoothingQuality = 'high';
  const foto = (grados: number, en: CanvasRenderingContext2D, i: number) => {
    mueble.rotation.y = (grados * Math.PI) / 180;
    motor.render(escena, camara);
    en.drawImage(motor.domElement, i * w, 0, w, h);
  };
  GIROS.forEach((g, i) => foto(g, x, i));
  // En su sitio, con los conos empujados hacia fuera: alternando los dos dibujos, el altavoz late con la música.
  const golpe = document.createElement('canvas');
  golpe.width = w;
  golpe.height = h;
  cono.position.z = tapas.position.z = 2.6;
  foto(GIROS[5], golpe.getContext('2d')!, 0);
  const piloto = new Vector3(ALTAVOZ.piloto[0], ALTAVOZ.piloto[1], ALTAVOZ.piloto[2]).applyMatrix4(mueble.matrixWorld).project(camara);
  return {
    hoja: hoja.toDataURL('image/png'),
    golpe: golpe.toDataURL('image/png'),
    datos: {
      ...CAJA,
      dibujos: GIROS.length,
      altavoz: ALTAVOZ.alto,
      piloto: { x: +(((piloto.x + 1) / 2) * CAJA.ancho).toFixed(1), y: +(((1 - piloto.y) / 2) * CAJA.alto).toFixed(1) },
    },
  };
}
Object.assign(window, { dibujar });
