import { useIsFocused, useRouter } from 'expo-router';
import { Fragment, memo, type ReactNode, startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedRef, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ObraCompleta } from '@/data/tipos';
import { BotonContemplar } from '@/features/contemplar/boton-contemplar';
import { consultar, olvidar, recordar } from '@/features/contemplar/memoria';
import { BotonInstalar } from '@/features/instalar/boton-instalar';
import { Altavoz, sitioAltavoz } from '@/features/musica/altavoz';
import { AccionesObra } from '@/features/personal/acciones-obra';
import { BotonRedondo } from '@/ui/boton-redondo';
import { deslizar } from '@/ui/deslizar';
import { escalaFoco, Foco, focoTumbado } from '@/ui/foco';
import { cercania, geometriaDe, type Geometria } from '@/ui/geometria';
import { useHueco } from '@/ui/hueco';
import { IconoAnterior, IconoSiguiente } from '@/ui/iconos';
import { Letrero } from '@/ui/letrero';
import { esTumbado, useOrdenador } from '@/ui/ordenador';
import { ambito, Capa, Recorrido, web } from '@/ui/recorrido';
import { color } from '@/ui/tema';
import { Textura } from '@/ui/textura';

import { Columna, ColumnaTumbada, FiloDeSuelo, Pared, Polvo, SueloYTecho, type Velas } from './ambiente';
import { ElegirHoja } from './elegir-hoja';
import { conVelas, luzDe, sitioObjeto } from './luces';
import { LuzPropia } from './luz-propia';
import { alturas, ANCHO_TRAMO, colocar, COLUMNA_TUMBADA, LADO_TUMBADO, letreroTumbado, sitioCartela, sitioLetrero } from './medidas';
import { ObraExpuesta } from './obra-expuesta';
import { type MedidasVentana, medirVentanas, tieneVentanas, VENTANA_TUMBADA, Ventanas } from './ventanas';

/** Obras a cada lado que se ven dibujadas. */
const CERCA = 2;
/** Con la sala en reposo, hasta qué obra se va teniendo lista. */
const PREPARADAS = 5;
/** Lo que se deja libre a cada lado de la obra en las salas con ventanas. */
const PARA_VENTANA = 62;
/** En la web, lo ya cargado no se borra: así las fotos no se vuelven a pedir al volver atrás. */
const GUARDA = Platform.OS === 'web';
/** Cada pared en su propia capa: el navegador la dibuja una vez y luego solo la mueve. */
const ENTERA = web({ willChange: 'transform' });
export interface HuecoSala {
  ancho: number;
  alto: number;
  /** Desde el techo hasta el suelo. */
  altoPared: number;
  /** Móvil en horizontal. */
  tumbado: boolean;
}
/** El foco del que cuelga algo: su centro y su tamaño (1 es el del dibujo de `Lampara`). */
export interface DelFoco {
  x: number;
  escala: number;
  activa: boolean;
  /** Móvil en horizontal. */
  tumbado: boolean;
}

export interface Estancia {
  id: string;
  obra?: ObraCompleta;
  /** Contenido propio, como la portada. Recibe el hueco disponible. */
  contenido?: (hueco: HuecoSala) => ReactNode;
  /** Con el móvil en horizontal, los focos de ese contenido. Están fijos en la pared, por detrás de las columnas. */
  luces?: (hueco: HuecoSala) => ReactNode;
  /** Algo que cuelga del foco, por delante de lo que hay en la pared. */
  cuelga?: (foco: DelFoco) => ReactNode;
}

type Abrir = (que: 'visor' | 'obra') => void;

interface PaginaProps {
  estancia: Estancia;
  /** La obra que hay al otro lado de la columna. */
  siguiente?: ObraCompleta;
  indice: number;
  x: SharedValue<number>;
  g: Geometria;
  lateral: number;
  ventanas: MedidasVentana | null;
  ordenador: boolean;
  tumbado: boolean;
  /** La que se está viendo: las demás no reciben toques. */
  activa: boolean;
  /** La que se está viendo o una de las dos de al lado. Solo en ellas arde el fuego y cae la lluvia. */
  vecina: boolean;
  velas: Velas;
  nombre?: string;
  /** Espacio de abajo que ocupa el propio móvil. */
  abajo: number;
  alAbrir: Abrir;
}

/** Una parada de la sala: su pared, con la luz y la obra en un solo dibujo, la columna de su derecha y lo que hay en el suelo. */
const Pagina = memo(function Pagina({ estancia, siguiente, indice, x, g, lateral, ventanas, ordenador, tumbado, activa, vecina, velas, nombre, abajo, alAbrir }: PaginaProps) {
  const { obra } = estancia;
  const { vista, altoPared, paso } = g;
  const alto = g.alto - g.techo;
  const sitio = obra && colocar(obra, { ancho: ordenador || tumbado ? vista : Math.min(vista, ANCHO_TRAMO), alto, altoPared, lateral, ordenador, tumbado });
  const centroX = sitio?.tumbada?.centroX ?? vista / 2;
  /** Algo que está más cerca que la pared (`k`, comparado con ella), y por eso pasa más deprisa. */
  const masCerca = (contenido: ReactNode, k: number, toques?: ViewStyle) => (
    <Capa
      x={x}
      mueve="cerca"
      segun="parada"
      calcular={(v) => {
        'worklet';
        return { transform: [{ translateX: (indice - v / vista) * (vista / k - vista) }] };
      }}
      // Sin ancho propio: así la capa mide lo que mide la cosa, y no la pantalla entera.
      style={[estilos.quieta, toques, { right: undefined, width: 0 }, web({ '--cerca': k.toFixed(4) })]}
    >
      {contenido}
    </Capa>
  );
  const enSuelo = (contenido: ReactNode, pie: number, toques?: ViewStyle) => masCerca(contenido, cercania(g, pie), toques);
  const zona = sitio
    ? { centroY: sitio.luz.centroY, anchoObra: sitio.luz.ancho, altoObra: sitio.luz.alto }
    : { centroY: alto * 0.42, anchoObra: Math.min(vista * 0.9, 900), altoObra: alto * 0.56 };
  // Algunas obras tienen su propia luz y, en el suelo, un objeto que sale en ellas.
  const propia = sitio && luzDe(obra);
  const objeto = sitio && !tumbado && propia?.objeto && sitioObjeto(propia.objeto, sitio, { obra, ancho: vista, alto, altoPared, ordenador });
  const luz = { x: centroX, alto, ...zona, sueloY: sitio ? altoPared : undefined };
  const hueco = { ancho: vista, alto, altoPared, tumbado };
  const deLetrero = nombre && tumbado ? letreroTumbado(vista, altoPared, lateral) : null;
  /** Una columna entre dos obras: lleva velas si las llevan las dos. Si solo las lleva la que se mira, se apagan al pasar. */
  const alPasar = (suyas: ReactNode) => (
    <Capa
      x={x}
      mueve="velas"
      segun="parada"
      calcular={(v) => {
        'worklet';
        return { opacity: Math.max(0, 1 - Math.abs(indice - v / vista) / 0.44) };
      }}
      style={StyleSheet.absoluteFill}
    >
      {suyas}
    </Capa>
  );
  const toques = activa ? estilos.libre : estilos.quieta;
  const deAltavoz = !obra && sitioAltavoz({ alto, altoSuelo: alto - altoPared, abajo, ancha: vista >= 900, tumbado });
  return (
    <>
      <View style={[toques, ENTERA]}>
        <Pared g={g} />
        {/* La del foco no pasa de su pared. La que es propia de una obra se funde en el suelo con la de al lado. */}
        <View style={[estilos.luces, (!propia || tumbado) && { overflow: 'hidden' }, !sitio && !tumbado && { opacity: 0.5 }]}>
          {propia ? (
            <LuzPropia {...luz} ancho={vista} luz={propia} objeto={objeto || undefined} />
          ) : sitio || !tumbado ? (
            <Foco {...luz} />
          ) : (
            estancia.luces?.(hueco)
          )}
        </View>
        {/* Con el móvil en horizontal, una sola columna justo en la unión de las dos paredes: en cada obra se ve la mitad. Tapa el cambio de luz de una sala a otra. */}
        {tumbado &&
          sitio &&
          !ventanas &&
          [...(indice ? [] : [0]), vista].map((c) => (
            <ColumnaTumbada key={c} g={g} centro={c} velas={conVelas(obra) ? 'encendidas' : 'ninguna'} fuego={vecina} capa={c && !conVelas(siguiente) ? alPasar : undefined} />
          ))}
        {/* En el inicio se ven enteras. Van detrás de lo que se toca: la flecha de bajar está delante de una. */}
        {tumbado && !sitio && [COLUMNA_TUMBADA.centro, vista - COLUMNA_TUMBADA.centro].map((c) => <ColumnaTumbada key={c} g={g} centro={c} velas={velas} fuego={vecina} />)}
        {obra && sitio ? (
          <View style={{ position: 'absolute', top: sitio.arriba, left: centroX - sitio.luz.ancho / 2, width: sitio.luz.ancho, pointerEvents: 'box-none' }}>
            <ObraExpuesta obra={obra} sitio={sitio} activa={activa} alAbrir={alAbrir} />
          </View>
        ) : (
          <View style={toques}>{estancia.contenido?.(hueco)}</View>
        )}
        {estancia.cuelga?.({ x: vista / 2, escala: tumbado ? focoTumbado(altoPared) : escalaFoco(zona.centroY, zona.altoObra), activa, tumbado })}
        {/* Con el móvil en horizontal, el letrero de pie va en la esquina, pegado a la pared. */}
        {deLetrero && <Letrero nombre={nombre!} {...deLetrero} pequeno />}
        {ventanas && (ventanas.pared || vecina) && <Ventanas m={ventanas} altoPared={altoPared} altoSala={alto} />}
      </View>
      {/* En Retratos, entre obra y obra está el muro de las ventanas. */}
      {!tumbado &&
        !ventanas?.pared &&
        [...(indice ? [] : [-1]), 1].map((lado) => (
          <Fragment key={lado}>{masCerca(<Columna g={g} centro={(vista + lado * paso) / 2} velas={velas} fuego={vecina} />, vista / paso)}</Fragment>
        ))}
      {propia?.objeto &&
        objeto &&
        enSuelo(
          <View style={{ position: 'absolute', left: objeto.izquierda, top: objeto.arriba, width: objeto.ancho, height: objeto.alto }}>
            <Textura fuente={propia.objeto.dibujo} />
          </View>,
          objeto.y,
        )}
      {/* De pie en el suelo, a la derecha, donde no llega ninguna obra. */}
      {ordenador && nombre && enSuelo(<Letrero nombre={nombre} {...sitioLetrero({ ancho: vista, alto, altoPared, lateral })} />, sitioLetrero({ ancho: vista, alto, altoPared, lateral }).pie)}
      {/* El altavoz solo está en el menú principal: en las salas, la música se enciende y se apaga arriba. */}
      {deAltavoz && enSuelo(<Altavoz x={x} indice={indice} vista={vista} sitio={deAltavoz} activa={activa} />, alto - deAltavoz.abajo, toques)}
    </>
  );
});

/** Sala de museo en profundidad. Se desliza de obra en obra. */
export function Sala({ estancias, sala, nombre }: { estancias: Estancia[]; sala: string; nombre?: string }) {
  const lista = useAnimatedRef<Animated.ScrollView>();
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const [hueco, medir] = useHueco(true);
  const buscar = (id?: string) => estancias.findIndex((e) => e.id === id);
  const [actual, setActual] = useState(() => Math.max(0, buscar(consultar(sala))));
  const indice = useRef(actual);
  const tapado = useRef(false);
  const abriendo = useRef(false);
  const [montadas, setMontadas] = useState<number[]>([]);
  const x = useSharedValue(0);

  const { ancho: vista, alto } = hueco;
  const obras = estancias.flatMap((e) => e.obra ?? []);
  const ordenador = useOrdenador() && obras.length > 0;
  const tumbado = esTumbado(vista, alto);
  const { techo, altoSuelo, altoSala, altoPared } = alturas(alto, margen.top, ordenador, tumbado);
  const ultimo = estancias.length - 1;
  const lateral = tieneVentanas(sala) ? (tumbado ? VENTANA_TUMBADA : PARA_VENTANA) : 0;
  const ventanas =
    lateral && alto > 0
      ? medirVentanas(
          obras.map((obra) => colocar(obra, { ancho: ordenador || tumbado ? vista : Math.min(vista, ANCHO_TRAMO), alto: altoSala, altoPared, lateral, ordenador, tumbado })),
          vista,
          altoPared,
        )
      : null;
  const g = geometriaDe({ vista, alto, techo, altoPared, ordenador, paradas: estancias.length });
  const cartela = sitioCartela(vista, altoPared, lateral);
  /** Con el móvil en horizontal, los botones de la obra van debajo de su cartela. */
  const deCartela = tumbado ? { left: cartela.izquierda, right: cartela.derecha, bottom: cartela.pie } : undefined;
  const velas = !estancias.some((e) => conVelas(e.obra)) ? 'ninguna' : conVelas(estancias[actual]?.obra) ? 'encendidas' : 'apagadas';

  // Sin prisa: preparar la obra siguiente no debe frenar el paso de la que llega.
  const alCambiar = (i: number) =>
    startTransition(() => {
      setActual(i);
      if (GUARDA) setMontadas((m) => [...new Set([...m, ...estancias.keys()].filter((k) => m.includes(k) || Math.abs(k - i) <= CERCA))]);
    });
  // Con la sala en reposo se van preparando las obras siguientes, de una en una.
  useEffect(() => {
    if (!GUARDA || !vista) return;
    const falta = [...estancias.keys()]
      .filter((k) => !montadas.includes(k) && Math.abs(k - actual) > CERCA && Math.abs(k - actual) <= PREPARADAS)
      .sort((a, b) => Math.abs(a - actual) - Math.abs(b - actual))[0];
    if (falta === undefined) return;
    const t = setTimeout(() => startTransition(() => setMontadas((m) => [...m, falta])), 450);
    return () => clearTimeout(t);
  }, [actual, montadas, vista, estancias]);
  const ir = (i: number) => deslizar(lista.current, Math.max(0, Math.min(ultimo, i)) * vista);

  /** Va a una obra elegida en la lista. Si está lejos, sin recorrer las de en medio. */
  const saltar = (i: number) => {
    if (Math.abs(i - actual) <= 1) return ir(i);
    indice.current = i;
    alCambiar(i);
    lista.current?.scrollTo({ x: i * vista, animated: false });
  };

  const visible = useIsFocused();
  // Al volver de otra pantalla, la sala está donde se dejó, o en la última obra que se vio en el modo «solo la obra».
  useLayoutEffect(() => {
    tapado.current = !visible;
    abriendo.current = false;
    if (!vista) return;
    if (!visible) {
      if (consultar(sala) === undefined) recordar(sala, estancias[indice.current].id);
      return;
    }
    const guardada = estancias.findIndex((e) => e.id === consultar(sala));
    olvidar(sala);
    if (guardada >= 0 && guardada !== indice.current) {
      indice.current = guardada;
      setActual(guardada);
    }
    const colocarse = () => lista.current?.scrollTo({ x: indice.current * vista, animated: false });
    colocarse();
    // Algunos navegadores devuelven la lista al principio un instante después de volver a enseñarla.
    const t = requestAnimationFrame(colocarse);
    return () => cancelAnimationFrame(t);
  }, [visible, vista, estancias, lista, sala]);
  // Si el móvil descarga la página con la sala abierta, al recuperarla sigue por la misma obra.
  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;
    const cambio = () => (document.hidden ? recordar(sala, estancias[indice.current].id) : olvidar(sala));
    document.addEventListener('visibilitychange', cambio);
    return () => document.removeEventListener('visibilitychange', cambio);
  }, [visible, sala, estancias]);

  /**
   * Abre la obra que está en el centro de la pantalla. En un móvil lento, el toque puede llegar antes de que la página
   * sepa que la sala ya se ha movido, y se abría la obra anterior: por eso se espera un fotograma y se mira dónde está.
   */
  const alAbrir: Abrir = (que) => {
    if (abriendo.current) return;
    abriendo.current = true;
    requestAnimationFrame(() => {
      const caja = (lista.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
      const i = Platform.OS === 'web' && caja ? Math.round(caja.scrollLeft / caja.clientWidth) : indice.current;
      const id = estancias[i]?.obra?.id;
      if (id) router.push({ pathname: que === 'visor' ? '/visor/[id]' : '/obra/[id]', params: { id } });
      else abriendo.current = false;
    });
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') ir(actual + 1);
      if (e.key === 'ArrowLeft') ir(actual - 1);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  return (
    <View style={[estilos.sala, ambito(g)]} onLayout={medir}>
      {alto > 0 && (
        <>
          {tumbado ? <FiloDeSuelo alto={altoSuelo} /> : <SueloYTecho x={x} g={g} />}
          <Recorrido
            lista={lista}
            x={x}
            total={estancias.length}
            vista={vista}
            alto={alto}
            actual={indice}
            tapado={tapado}
            alCambiar={alCambiar}
            style={StyleSheet.absoluteFill}
          >
            {(i) => {
              const cerca = Math.abs(i - actual) <= CERCA;
              if (!cerca && !montadas.includes(i)) return null;
              return (
                <View style={[estilos.libre, { top: techo, display: cerca ? 'flex' : 'none' }]}>
                  <Pagina
                    estancia={estancias[i]}
                    siguiente={estancias[i + 1]?.obra}
                    indice={i}
                    x={x}
                    g={g}
                    lateral={lateral}
                    ventanas={ventanas}
                    ordenador={ordenador}
                    tumbado={tumbado}
                    activa={i === actual}
                    vecina={Math.abs(i - actual) <= 1}
                    velas={velas}
                    nombre={nombre}
                    abajo={margen.bottom}
                    alAbrir={alAbrir}
                  />
                </View>
              );
            }}
          </Recorrido>

          <Polvo ancho={vista} alto={alto} />
          {obras.length > 0 ? (
            <>
              <ElegirHoja obras={obras} actual={actual} abajo={margen.bottom} alto={alto} sitio={deCartela} alElegir={saltar} />
              <View style={[estilos.ojo, { top: margen.top + (tumbado ? -3 : 7) }, tumbado && { right: Math.max(LADO_TUMBADO, lateral) }]}>
                <BotonContemplar obra={(estancias[actual].obra ?? obras[0]).id} sala={sala} />
              </View>
            </>
          ) : (
            <>
              {/* El medallón del menú ocupa el centro de abajo. */}
              <View style={[estilos.puntos, { bottom: tumbado ? 4 : margen.bottom + 92 }]}>
                {estancias.map((e, i) => (
                  <View key={e.id} style={[estilos.punto, i === actual && estilos.puntoActual]} />
                ))}
              </View>
              {actual === 0 && !tumbado && <BotonInstalar arriba={margen.top} />}
            </>
          )}
          <AccionesObra obra={estancias[actual]?.obra} juntas={vista >= 900 && !tumbado} abajo={margen.bottom + 21} sitio={deCartela} />
          {vista >= 900 && !tumbado && (
            <View style={estilos.mandos}>
              <BotonRedondo etiqueta="Anterior" alPulsar={() => ir(actual - 1)} desactivado={actual === 0}>
                <IconoAnterior tinta={color.cal} />
              </BotonRedondo>
              <BotonRedondo etiqueta="Siguiente" alPulsar={() => ir(actual + 1)} desactivado={actual === ultimo}>
                <IconoSiguiente tinta={color.cal} />
              </BotonRedondo>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  sala: { flex: 1, backgroundColor: color.noche, overflow: 'hidden' },
  luces: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  /** Deja pasar los toques a lo de detrás. Tiene que ir aquí: puesto en línea, el navegador no hace caso a `box-none`. */
  libre: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none' },
  quieta: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  puntos: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8, pointerEvents: 'none' },
  punto: { width: 7, height: 7, borderRadius: 4, backgroundColor: color.cal, opacity: 0.35 },
  puntoActual: { opacity: 1 },
  ojo: { position: 'absolute', right: 8 },
  mandos: { position: 'absolute', right: 20, bottom: 20, flexDirection: 'row', gap: 8 },
});
