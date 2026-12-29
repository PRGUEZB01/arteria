import {
  AdditiveBlending,
  Camera,
  CircleGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  type Material,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PCFSoftShadowMap,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three';

import { ALTAVOZ, altavoz, APLIQUE, candelabro, COLUMNA, columna, FOCO, foco, type LuzDeVela, materiales, reflejos, sombraDeSuelo } from './piezas';

/** Medidas de la sala en puntos de la pantalla. */
export interface MedidasSala {
  vista: number;
  alto: number;
  /** Donde acaba el techo y empieza la pared. */
  techo: number;
  altoPared: number;
  altoSuelo: number;
  ordenador: boolean;
  /** Tamaño del foco de cada parada. */
  focos: number[];
  /** Centro, pie y alto del altavoz cuando la obra está en su sitio. */
  altavoz: { x: number; pie: number; alto: number };
}
/** Dónde queda una vela en la pantalla y a qué tamaño. */
export interface Llama {
  x: number;
  y: number;
  escala: number;
}
export interface EscenaSala {
  /** Coloca los muebles para una pantalla. Dice si ha cambiado algo. */
  medir: (m: MedidasSala) => boolean;
  /** Deja listos los materiales antes del primer dibujo, sin parar la página. */
  preparar: () => Promise<unknown>;
  /** Dibuja la sala desplazada `x` puntos. */
  pintar: (x: number, deprisa?: boolean) => void;
  llamas: Llama[];
  /** Enciende o apaga la lucecita del altavoz. */
  sonar: (suena: boolean) => void;
  soltar: () => void;
}

/** Puntos que se dibujan como mucho: con más, un móvil se queda corto. */
const TOPE = 2.4e6;

export async function montarSala(tela: HTMLCanvasElement, urlNogal: string): Promise<EscenaSala> {
  const motor = new WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'low-power' });
  motor.setClearColor(0x000000, 0);
  motor.toneMapping = NeutralToneMapping;
  motor.shadowMap.enabled = true;
  motor.shadowMap.type = PCFSoftShadowMap;
  // Los muebles no se mueven entre sí: sus sombras se calculan una vez.
  motor.shadowMap.autoUpdate = false;
  const nogal = await new TextureLoader().loadAsync(urlNogal).catch((e) => {
    motor.dispose();
    throw e;
  });
  nogal.colorSpace = SRGBColorSpace;
  nogal.wrapS = nogal.wrapT = RepeatWrapping;
  nogal.anisotropy = Math.min(8, motor.capabilities.getMaxAnisotropy());

  // Las piezas se hacen de una en una, dejando respirar al móvil entre medias: de golpe, la sala se quedaba parada un momento.
  const respiro = () => new Promise((sigue) => setTimeout(sigue, 16));
  await respiro();
  const deCandelabro = candelabro();
  await respiro();
  const deFoco = foco();
  await respiro();
  const deAltavoz = altavoz();
  await respiro();

  const escena = new Scene();
  escena.environment = reflejos(motor);
  const vela: LuzDeVela = { velas: { value: [new Vector3(), new Vector3()] }, fuerza: { value: 1.7 } };
  const mat = materiales(nogal, vela);
  const sombra = sombraDeSuelo();
  const camara = new Camera();
  // La luz general, que además da las sombras, y la del foco de la obra que se está viendo, que acompaña a quien mira.
  const general = new DirectionalLight(0xfff0dc, 1.7);
  general.castShadow = true;
  general.shadow.bias = -0.0008;
  general.shadow.normalBias = 1;
  general.shadow.radius = 5;
  const delFoco = new PointLight(0xffe2b4, 1.5, 0, 0);
  escena.add(new HemisphereLight(0x9db7dc, 0x3a2412, 0.55), general, general.target, delFoco);

  const alfombra = new PlaneGeometry(1, 1);
  const muebles = new Group();
  escena.add(muebles);
  let m: MedidasSala | undefined;
  let ojo = { d: 900, y: 0 };
  let apliques: Vector3[] = [];
  let tamanoVela = 1;
  let lamparas: { grupo: Group; cabeza: Group; k: number }[] = [];
  let altavoces: { grupo: Group; k: number }[] = [];
  // La lucecita del altavoz y su resplandor.
  let suena = false;
  const punto = new CircleGeometry(1, 20);
  const brillo = new MeshBasicMaterial({ color: 0xffdf9f, transparent: true, opacity: 0.3, depthWrite: false, blending: AdditiveBlending, toneMapped: false });
  const llamas: Llama[] = Array.from({ length: 6 }, () => ({ x: 0, y: 0, escala: 0 }));

  const poner = (padre: Group, piezas: [Mesh['geometry'], Material][], da = true) => {
    for (const [g, mm] of piezas) {
      const o = new Mesh(g, mm);
      o.castShadow = da;
      o.receiveShadow = da;
      padre.add(o);
    }
  };
  /** Lo que depende del tamaño de la pantalla y hay que rehacer si cambia. */
  let aMedida: Mesh['geometry'][] = [];
  const vaciar = () => {
    aMedida.forEach((g) => g.dispose());
    aMedida = [];
    muebles.clear();
  };

  /** Coloca todo para una pantalla. Solo hay tres columnas y dos focos: al pasar de obra, los que salen vuelven a entrar. */
  const medir = (n: MedidasSala) => {
    const antes = m;
    m = n;
    const { vista, alto, techo, altoPared, altoSuelo, ordenador } = n;
    if (antes && JSON.stringify(antes) === JSON.stringify(n)) return false;
    vaciar();
    const d = Math.min(1300, Math.max(640, vista * (ordenador ? 0.95 : 1.5)));
    ojo = { d, y: techo + altoPared * 0.52 };
    const cerca = d * 0.12;
    const k = cerca / d;
    camara.projectionMatrix.makePerspective((-vista / 2) * k, (vista / 2) * k, ojo.y * k, -(alto - ojo.y) * k, cerca, d * 2.2);
    camara.projectionMatrixInverse.copy(camara.projectionMatrix).invert();
    /** A qué distancia de la pared hay que poner algo para que se vea `f` veces más grande. */
    const lejos = (f: number) => d * (1 - 1 / f);

    // Columnas, entre cada dos obras.
    // En el ordenador van un poco más juntas que las obras, para que sus velas se vean a los lados.
    const f = ordenador ? (vista - 22) / vista : 1.13;
    // En el móvil, más finas: a su tamaño tapaban media pantalla al pasar.
    const e = ordenador ? 1 : 0.8;
    const z = lejos(f);
    const arriba = techo - 10;
    const altura = (alto - altoSuelo * 0.34 - arriba) / f / e;
    const pie = (ojo.y - (alto - altoSuelo * 0.34)) / f;
    const yAplique = altura * (1 - 0.43) - APLIQUE.platillo;
    const c = columna(altura);
    const enColumna = (g: Mesh['geometry']) => g.clone().translate(0, yAplique, COLUMNA.radio - 3);
    const a = { laton: enColumna(deCandelabro.laton), cera: enColumna(deCandelabro.cera), mecha: enColumna(deCandelabro.mecha) };
    const enVela = (s: number) => new Vector3(APLIQUE.brazo * s, yAplique + APLIQUE.platillo + APLIQUE.vela + 14, COLUMNA.radio - 3 + APLIQUE.vuelo);
    vela.velas.value = [enVela(1), enVela(-1)];
    aMedida = [...Object.values(c), ...Object.values(a)];
    apliques = [];
    tamanoVela = e;
    for (const i of [-0.5, 0.5, 1.5]) {
      const g = new Group();
      g.position.set(i * vista, pie, z);
      g.scale.setScalar(e);
      poner(g, [[c.madera, mat.madera], [c.oro, mat.oro], [a.laton, mat.laton], [a.cera, mat.cera], [a.mecha, mat.goma]]);
      const s = new Mesh(alfombra, sombra);
      s.rotation.x = -Math.PI / 2;
      s.scale.set(178, 190, 1);
      s.position.set(0, 0.4, 6);
      g.add(s);
      muebles.add(g);
      for (const lado of [-1, 1])
        apliques.push(new Vector3(i * vista + APLIQUE.brazo * lado * e, pie + (yAplique + APLIQUE.platillo) * e, z + (COLUMNA.radio - 3 + APLIQUE.vuelo) * e));
    }

    // Focos, colgados del techo delante de cada obra.
    lamparas = [0, 1].map((q) => {
      const grupo = new Group();
      const cabeza = new Group();
      poner(grupo, [[deFoco.fijo, mat.laton]], false);
      poner(cabeza, [[deFoco.horquilla, mat.metalNegro], [deFoco.cuerpo, mat.metalNegro], [deFoco.aro, mat.laton], [deFoco.lente, mat.luz]], false);
      // Se inclina un poco hacia la obra, sin dejar de enseñar la luz.
      cabeza.position.y = -FOCO.eje;
      cabeza.children.forEach((o) => (o.position.y = FOCO.eje));
      cabeza.rotation.x = ordenador ? -0.24 : -0.08;
      grupo.add(cabeza);
      grupo.position.set(q * vista, 0, 46);
      muebles.add(grupo);
      return { grupo, cabeza, k: q };
    });

    // Altavoz, en el suelo y más cerca que la obra, de frente a la sala.
    const fa = ordenador ? 1.16 : 1.2;
    altavoces = [0, 1].map((q) => {
      const grupo = new Group();
      poner(grupo, [[deAltavoz.madera, mat.madera], [deAltavoz.negro, mat.negro], [deAltavoz.laton, mat.laton], [deAltavoz.goma, mat.goma], [deAltavoz.cono, mat.cono], [deAltavoz.tapas, mat.laton]], false);
      const s = new Mesh(alfombra, sombra);
      s.rotation.x = -Math.PI / 2;
      s.scale.set(ALTAVOZ.ancho * 1.75, ALTAVOZ.fondo * 1.9, 1);
      s.position.set(-3, 0.3, 0);
      grupo.add(s);
      for (const [radio, material] of [[1.1, mat.luz], [1.9, brillo], [2.8, brillo]] as const) {
        const luz = new Mesh(punto, material);
        luz.name = 'piloto';
        luz.scale.setScalar(radio);
        luz.position.set(ALTAVOZ.piloto[0], ALTAVOZ.piloto[1], ALTAVOZ.piloto[2] + radio * 0.05);
        grupo.add(luz);
      }
      grupo.scale.setScalar(n.altavoz.alto / fa / ALTAVOZ.alto);
      grupo.position.set(q * vista + (n.altavoz.x - vista / 2) / fa, (ojo.y - n.altavoz.pie) / fa, lejos(fa));
      grupo.rotation.y = -0.1;
      muebles.add(grupo);
      return { grupo, k: q };
    });

    // La luz de las sombras abarca las tres columnas.
    general.position.set(vista * 0.5 + 90, 520, 900);
    general.target.position.set(vista * 0.5, -40, 0);
    const lado = vista * 1.12 + 120;
    Object.assign(general.shadow.camera, { left: -lado, right: lado, top: alto * 0.62, bottom: -alto * 0.62, near: 10, far: 2600 });
    general.shadow.camera.updateProjectionMatrix();
    const fino = Math.min(4096, motor.capabilities.maxTextureSize);
    general.shadow.mapSize.set(Math.min(fino, vista > 700 ? 4096 : 2048), 1024);
    general.shadow.map?.dispose();
    general.shadow.map = null;
    motor.shadowMap.needsUpdate = true;
    nitidez = 0;
    return true;
  };

  let nitidez = 0;
  let alPasar = 1;
  let ultimo = 0;
  const ajustar = (r: number) => {
    if (!m || Math.abs(r - nitidez) < 0.01) return;
    nitidez = r;
    motor.setPixelRatio(r);
    motor.setSize(m.vista, m.alto, false);
  };
  const v = new Vector3();
  return {
    medir,
    llamas,
    preparar: () => motor.compileAsync(escena, camara),
    pintar(x, deprisa = false) {
      if (!m || motor.getContext().isContextLost()) return;
      const { vista, focos } = m;
      const pleno = Math.min(2.5, window.devicePixelRatio || 1, Math.sqrt(TOPE / (vista * m.alto)));
      // Si el móvil no llega, mientras se pasa de obra se dibuja con menos puntos. Al parar, con todos.
      const ahora = performance.now();
      if (deprisa && ultimo && ahora - ultimo > 30 && ahora - ultimo < 200) alPasar = Math.max(0.5, alPasar * 0.94);
      ultimo = deprisa ? ahora : 0;
      ajustar(pleno * (deprisa ? alPasar : 1));

      const parada = Math.min(focos.length - 1, Math.max(0, Math.floor(x / vista + 1e-4)));
      const cx = x - parada * vista;
      camara.position.set(cx, 0, ojo.d);
      camara.updateMatrixWorld();
      delFoco.position.set(cx, 190, 330);
      for (const l of lamparas) {
        const e = focos[parada + l.k];
        l.grupo.visible = e !== undefined;
        if (e === undefined) continue;
        const f = ojo.d / (ojo.d - l.grupo.position.z);
        l.grupo.scale.setScalar(e / f);
        l.grupo.position.y = (ojo.y - m.techo) / f;
      }
      for (const a of altavoces) {
        a.grupo.visible = parada + a.k < focos.length;
        a.grupo.children.forEach((o) => o.name === 'piloto' && (o.visible = suena));
      }
      motor.render(escena, camara);
      apliques.forEach((a, i) => {
        v.copy(a);
        const f = ojo.d / (ojo.d - v.z);
        llamas[i].x = vista / 2 + (v.x - cx) * f;
        llamas[i].y = ojo.y - v.y * f;
        llamas[i].escala = f * tamanoVela;
      });
    },
    sonar: (si) => {
      suena = si;
    },
    soltar() {
      vaciar();
      brillo.dispose();
      for (const g of [punto, alfombra, ...Object.values(deCandelabro), ...Object.values(deFoco), ...Object.values(deAltavoz)]) g.dispose();
      Object.values(mat).forEach((x) => x.dispose());
      sombra.map?.dispose();
      sombra.dispose();
      nogal.dispose();
      escena.environment?.dispose();
      general.shadow.map?.dispose();
      motor.dispose();
      motor.forceContextLoss();
    },
  };
}
