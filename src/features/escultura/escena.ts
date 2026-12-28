import {
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  type Material,
  type Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  NoColorSpace,
  ObjectSpaceNormalMap,
  PerspectiveCamera,
  PointLight,
  Scene,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Alto del trozo de mundo que se ve, con un poco de aire: la escultura mide 1,88 y se apoya en 0. */
const ALTO = 1.95;
const AIRE = 0.03;
const CAMPO = 14;

export interface Postura {
  giro: number;
  cabeceo: number;
  /** 1 es la escultura entera. */
  zoom: number;
  /** Altura a la que se mira, de 0 (la base) a 1 (la cabeza). */
  altura: number;
}
export const DE_FRENTE: Postura = { giro: 0, cabeceo: 0, zoom: 1, altura: 0.5 };

export interface Escena {
  medir: (ancho: number, alto: number) => void;
  pintar: (p: Postura) => void;
  soltar: () => void;
}

/** Prepara una escultura en un lienzo transparente. Solo dibuja cuando se le pide: quieta no gasta nada. `techo` es el aire sobre la cabeza. */
export async function montar(lienzo: HTMLCanvasElement, malla: string, techo = 0): Promise<Escena> {
  const total = ALTO * (1 + techo);
  const d = total / 2 / Math.tan(((CAMPO / 2) * Math.PI) / 180);
  const { scene: modelo } = await new GLTFLoader().loadAsync(malla);
  const pintor = new WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'low-power' });
  pintor.setPixelRatio(Math.min(2, window.devicePixelRatio));
  pintor.toneMapping = NeutralToneMapping;
  const sala = new Scene();
  const camara = new PerspectiveCamera(CAMPO, 1, 0.1, 40);

  const piezas: Mesh[] = [];
  modelo.traverse((o) => {
    if ((o as Mesh).isMesh) piezas.push(o as Mesh);
  });
  for (const pieza of piezas) {
    const { map, emissiveMap: relieve } = pieza.material as MeshStandardMaterial;
    if (relieve) relieve.colorSpace = NoColorSpace;
    if (map) map.anisotropy = 4;
    // El frente lleva el relieve fino en un dibujo; la espalda es lisa.
    pieza.material = new MeshStandardMaterial({
      map,
      roughness: 0.5,
      ...(pieza.name === 'frente' && relieve ? { normalMap: relieve, normalMapType: ObjectSpaceNormalMap } : {}),
    });
  }
  sala.add(modelo);

  // El foco del techo, las dos velas y el azul de la pared.
  const foco = new DirectionalLight('#ffffff', 2.6);
  foco.position.set(0.35, 3, 2.4);
  const velas = [-1.9, 1.9].map((x) => {
    const vela = new PointLight('#ffb668', 0.45, 6, 1.6);
    vela.position.set(x, 1.3, 1);
    return vela;
  });
  sala.add(foco, ...velas, new HemisphereLight('#e3ecff', '#a59a90', 1.45), new AmbientLight('#eef3ff', 0.4));
  await pintor.compileAsync(sala, camara);

  return {
    medir(ancho, alto) {
      pintor.setSize(ancho, alto, false);
      camara.aspect = ancho / alto;
    },
    pintar({ giro, cabeceo, zoom, altura }) {
      const visto = total / zoom;
      const y = visto / 2 + altura * (total - visto) - AIRE;
      camara.zoom = zoom;
      camara.position.set(Math.sin(giro) * Math.cos(cabeceo) * d, y + Math.sin(cabeceo) * d, Math.cos(giro) * Math.cos(cabeceo) * d);
      camara.lookAt(0, y, 0);
      camara.updateProjectionMatrix();
      pintor.render(sala, camara);
    },
    soltar() {
      for (const { geometry, material } of piezas) {
        geometry.dispose();
        const m = material as MeshStandardMaterial;
        m.map?.dispose();
        m.normalMap?.dispose();
        (material as Material).dispose();
      }
      pintor.dispose();
      pintor.forceContextLoss();
    },
  };
}
