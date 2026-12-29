import { useIsFocused, useRouter } from 'expo-router';
import { memo, type ReactNode, startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { Extrapolation, interpolate, type SharedValue, useAnimatedRef, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ObraCompleta } from '@/data/tipos';
import { BotonContemplar } from '@/features/contemplar/boton-contemplar';
import { consultar, olvidar, recordar } from '@/features/contemplar/memoria';
import { BotonInstalar } from '@/features/instalar/boton-instalar';
import { Altavoz, sitioAltavoz } from '@/features/musica/altavoz';
import { AccionesObra } from '@/features/personal/acciones-obra';
import { EN_3D, Mobiliario } from '@/features/sala3d/mobiliario';
import { BotonRedondo } from '@/ui/boton-redondo';
import { escalaLampara, Foco } from '@/ui/foco';
import { useHueco } from '@/ui/hueco';
import { IconoAnterior, IconoSiguiente } from '@/ui/iconos';
import { Letrero } from '@/ui/letrero';
import { useOrdenador } from '@/ui/ordenador';
import { AMBITO, Capa, Recorrido } from '@/ui/recorrido';
import { color } from '@/ui/tema';
import { Textura } from '@/ui/textura';

import { Columnas, ParedFondo, Polvo, Tarima } from './ambiente';
import { ElegirHoja } from './elegir-hoja';
import { conVelas, luzDe, sitioObjeto } from './luces';
import { LuzPropia } from './luz-propia';
import { alturas, ANCHO_TRAMO, colocar, sitioLetrero } from './medidas';
import { ObraExpuesta } from './obra-expuesta';
import { medirVentanas, tieneVentanas, Ventanas } from './ventanas';

/** Obras a cada lado que se ven dibujadas. */
const CERCA = 2;
/** Lo que se deja libre a cada lado de la obra en las salas con ventanas. */
const PARA_VENTANA = 62;
/** En la web, lo ya cargado no se borra: así las fotos no se vuelven a pedir al volver atrás. */
const GUARDA = Platform.OS === 'web';
/** Cada obra en su propia capa, para que al pasar solo haya que moverla. */
const SUELTA = Platform.OS === 'web' ? ({ willChange: 'transform' } as ViewStyle) : null;

export interface HuecoSala {
  ancho: number;
  alto: number;
  /** Desde el techo hasta el suelo. */
  altoPared: number;
  /** Lo que se le dé gira al pasar de lado, como las obras. */
  girar: (contenido: ReactNode, style?: ViewStyle) => ReactNode;
}
export interface Estancia {
  id: string;
  obra?: ObraCompleta;
  /** Contenido propio, como la portada. Recibe el hueco disponible. */
  contenido?: (hueco: HuecoSala) => ReactNode;
  /**
   * El contenido se recorre hacia abajo y gira él mismo lo de dentro. Si lo que gira contiene una lista que baja, el
   * navegador no deja pasar de lado cuando el dedo empieza sobre ella.
   */
  baja?: boolean;
}

type Abrir = (que: 'visor' | 'obra') => void;

interface PaginaProps {
  estancia: Estancia;
  indice: number;
  x: SharedValue<number>;
  vista: number;
  alto: number;
  altoPared: number;
  lateral: number;
  ordenador: boolean;
  /** La que se está viendo: las demás no reciben toques, porque giradas pueden quedar por delante de ella sin que se vea. */
  activa: boolean;
  nombre?: string;
  /** Los muebles se ven en 3D, así que aquí no se dibujan. */
  en3D: boolean;
  /** Espacio de abajo que ocupa el propio móvil. */
  abajo: number;
  alAbrir: Abrir;
}

/** Una parada del recorrido: gira y se aleja al salir, y su foco se enciende al llegar. */
const Pagina = memo(function Pagina({ estancia, indice, x, vista, alto, altoPared, lateral, ordenador, activa, nombre, en3D, abajo, alAbrir }: PaginaProps) {
  const { obra } = estancia;
  const sitio = obra && colocar(obra, { ancho: ordenador ? vista : Math.min(vista, ANCHO_TRAMO), alto, altoPared, lateral, ordenador });
  const encendida = (luz: ReactNode, style: ViewStyle, clave: string) => (
    <Capa
      key={clave}
      x={x}
      mueve="luz"
      segun="parada"
      calcular={(v) => {
        'worklet';
        return { opacity: interpolate(Math.abs(v / vista - indice), [0, 0.3, 0.7], [1, 0.75, 0], Extrapolation.CLAMP) };
      }}
      style={style}
    >
      {luz}
    </Capa>
  );
  // Los mismos valores que en `recorrido.tsx`. Con 0,2 la cartela de un cuadro muy ancho asomaba por el borde estando en la obra de al lado.
  const acerca = vista > alto ? 0.16 : 0.2;
  const girar = (contenido: ReactNode, style?: ViewStyle) => (
    <Capa
      x={x}
      mueve="giro"
      segun="parada"
      calcular={(v) => {
        'worklet';
        const d = v / vista - indice;
        return {
          transform: [
            { perspective: Math.max(900, vista * 2.3) },
            { translateX: d * vista * acerca },
            { rotateY: `${d * -48}deg` },
            { scale: 1 - Math.min(1, Math.abs(d)) * 0.2 },
          ],
        };
      }}
      style={style}
    >
      {contenido}
    </Capa>
  );
  const zona = sitio
    ? { centroY: sitio.luz.centroY, anchoObra: sitio.luz.ancho, altoObra: sitio.luz.alto }
    : { centroY: alto * 0.42, anchoObra: Math.min(vista * 0.9, 900), altoObra: alto * 0.56 };
  // Algunas obras tienen su propia luz y, en el suelo, un objeto que sale en ellas.
  const propia = sitio && luzDe(obra);
  const objeto = sitio && propia?.objeto && sitioObjeto(propia.objeto, sitio, { obra, ancho: vista, alto, altoPared, ordenador });
  const luz = { x: vista / 2, alto, ...zona, sueloY: sitio ? altoPared : undefined, capa: encendida };
  const toques = activa ? estilos.libre : estilos.quieta;
  const propio = <View style={toques}>{estancia.contenido?.({ ancho: vista, alto, altoPared, girar })}</View>;
  return (
    <>
      <View style={[estilos.luces, !sitio && { opacity: 0.5 }]}>
        {propia ? <LuzPropia {...luz} luz={propia} objeto={objeto} /> : <Foco {...luz} soloLuz={en3D} />}
      </View>
      {propia?.objeto && objeto && (
        <View style={[{ position: 'absolute', left: objeto.izquierda, top: objeto.arriba, width: objeto.ancho, height: objeto.alto, pointerEvents: 'none' }, SUELTA]}>
          <Textura fuente={propia.objeto.dibujo} />
        </View>
      )}
      {estancia.baja
        ? propio
        : girar(
            obra && sitio ? (
              // Su capa mide lo que la obra, no lo que la pantalla.
              <View style={[{ position: 'absolute', top: sitio.arriba, left: (vista - sitio.luz.ancho) / 2, width: sitio.luz.ancho }, SUELTA]}>
                <ObraExpuesta obra={obra} sitio={sitio} activa={activa} alAbrir={alAbrir} />
              </View>
            ) : (
              propio
            ),
            toques,
          )}
      {/* De pie en el suelo, a la derecha, donde no llega ninguna obra. No gira con ella: está más cerca que la pared. */}
      {ordenador && nombre && (
        <View style={[estilos.quieta, SUELTA]}>
          <Letrero nombre={nombre} {...sitioLetrero({ ancho: vista, alto, altoPared, lateral })} />
        </View>
      )}
      {/* Apoyado en el suelo de cada parada: pasa con ella, y se ve por un lado o por otro según dónde esté. */}
      <Altavoz x={x} indice={indice} vista={vista} alto={alto} altoSuelo={alto - altoPared} abajo={abajo} ancha={vista >= 900} lateral={lateral} activa={activa} soloToque={en3D} />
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
  const { techo, altoSuelo, altoSala, altoPared } = alturas(alto, margen.top, ordenador);
  const ultimo = estancias.length - 1;
  const lateral = tieneVentanas(sala) ? PARA_VENTANA : 0;
  const ventanas =
    lateral && alto > 0
      ? medirVentanas(
          obras.map((obra) => colocar(obra, { ancho: ordenador ? vista : Math.min(vista, ANCHO_TRAMO), alto: altoSala, altoPared, lateral, ordenador })),
          vista,
          altoPared,
        )
      : null;
  const verVentanas = ventanas && (
    <View style={estilos.fondo}>
      <Ventanas x={x} m={ventanas} vista={vista} altoPared={altoPared} altoSala={altoSala} arriba={techo} paradas={estancias.length} />
    </View>
  );

  // En la sala de prueba, columnas, focos, candelabros y altavoz son de verdad en tres dimensiones. Hasta que cargan se ven los de siempre.
  const [en3D, setEn3D] = useState(false);
  const deAltavoz = sitioAltavoz({ alto: altoSala, altoSuelo, abajo: margen.bottom, ancha: vista >= 900 });
  const medidas3D = {
    vista,
    alto,
    techo,
    altoPared,
    altoSuelo,
    ordenador,
    focos: obras.map((obra) => {
      const { luz } = colocar(obra, { ancho: ordenador ? vista : Math.min(vista, ANCHO_TRAMO), alto: altoSala, altoPared, lateral, ordenador });
      return escalaLampara(luz.centroY, luz.alto);
    }),
    altavoz: { x: deAltavoz.izquierda + deAltavoz.ancho / 2, pie: alto - deAltavoz.abajo, alto: deAltavoz.alto },
  };

  const alCambiar = (i: number) => {
    setActual(i);
    if (GUARDA) setMontadas((m) => [...new Set([...m, ...estancias.keys()].filter((k) => m.includes(k) || Math.abs(k - i) <= CERCA))]);
  };
  // Con la sala en reposo se van preparando las obras siguientes, de una en una.
  useEffect(() => {
    if (!GUARDA || !vista) return;
    const falta = [...estancias.keys()]
      .filter((k) => !montadas.includes(k) && Math.abs(k - actual) > CERCA)
      .sort((a, b) => Math.abs(a - actual) - Math.abs(b - actual))[0];
    if (falta === undefined) return;
    const t = setTimeout(() => startTransition(() => setMontadas((m) => [...m, falta])), 220);
    return () => clearTimeout(t);
  }, [actual, montadas, vista, estancias]);
  const ir = (i: number) => lista.current?.scrollTo({ x: Math.max(0, Math.min(ultimo, i)) * vista, animated: true });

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
    <View style={[estilos.sala, AMBITO]} onLayout={medir}>
      {alto > 0 && (
        <>
          <View style={estilos.fondo}>
            <Tarima techo x={x} ancho={vista} alto={techo} largoSala={ultimo * vista} />
            <ParedFondo x={x} ancho={vista} alto={altoPared} largoSala={ultimo * vista} />
            <Tarima x={x} ancho={vista} alto={altoSuelo} largoSala={ultimo * vista} />
          </View>

          {ventanas && !ventanas.pared && verVentanas}
          <Recorrido
            lista={lista}
            x={x}
            total={estancias.length}
            vista={vista}
            alto={altoSala}
            actual={indice}
            tapado={tapado}
            alCambiar={alCambiar}
            style={{ position: 'absolute', left: 0, right: 0, top: techo, height: altoSala }}
          >
            {(i) => {
              const cerca = Math.abs(i - actual) <= CERCA;
              if (!cerca && !montadas.includes(i)) return null;
              return (
                <View style={[estilos.libre, { display: cerca ? 'flex' : 'none' }]}>
                  <Pagina
                    estancia={estancias[i]}
                    indice={i}
                    x={x}
                    vista={vista}
                    alto={altoSala}
                    altoPared={altoPared}
                    lateral={lateral}
                    ordenador={ordenador}
                    activa={i === actual}
                    nombre={nombre}
                    en3D={en3D}
                    abajo={margen.bottom}
                    alAbrir={alAbrir}
                  />
                </View>
              );
            }}
          </Recorrido>

          {/* Las paredes laterales están más cerca que los cuadros: al deslizar, pasan por delante. */}
          {ventanas?.pared && verVentanas}
          <Polvo ancho={vista} alto={alto} />
          {EN_3D.includes(sala) && (
            <Mobiliario medidas={medidas3D} lista={lista} velas={conVelas(estancias[actual]?.obra)} alEstar={setEn3D} />
          )}
          {!ventanas?.pared && !en3D && (
            <View style={estilos.fondo}>
              <Columnas
                velas={!estancias.some((e) => conVelas(e.obra)) ? 'ninguna' : conVelas(estancias[actual]?.obra) ? 'encendidas' : 'apagadas'}
                x={x} vista={vista} arriba={techo - 10} alto={alto - techo + 10 - altoSuelo * 0.34} paradas={estancias.length} ordenador={ordenador} />
            </View>
          )}

          {obras.length > 0 ? (
            <>
              <ElegirHoja obras={obras} actual={actual} abajo={margen.bottom} alto={alto} alElegir={saltar} />
              <View style={[estilos.ojo, { top: margen.top + (alto < 480 ? -5 : 7) }]}>
                <BotonContemplar obra={(estancias[actual].obra ?? obras[0]).id} sala={sala} />
              </View>
            </>
          ) : (
            <>
              {/* El medallón del menú ocupa el centro de abajo. */}
              <View style={[estilos.puntos, { bottom: margen.bottom + 92 }]}>
                {estancias.map((e, i) => (
                  <View key={e.id} style={[estilos.punto, i === actual && estilos.puntoActual]} />
                ))}
              </View>
              {actual === 0 && <BotonInstalar arriba={margen.top + (alto < 480 ? -12 : 0)} />}
            </>
          )}
          <AccionesObra obra={estancias[actual]?.obra} juntas={vista >= 900} abajo={margen.bottom + 21} />
          {vista >= 900 && (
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
  fondo: { ...StyleSheet.absoluteFill, pointerEvents: 'none', overflow: 'hidden' },
  /** Deja pasar los toques a lo de detrás. Tiene que ir aquí: puesto en línea, el navegador no hace caso a `box-none`. */
  libre: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none' },
  quieta: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  puntos: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8, pointerEvents: 'none' },
  punto: { width: 7, height: 7, borderRadius: 4, backgroundColor: color.cal, opacity: 0.35 },
  puntoActual: { opacity: 1 },
  ojo: { position: 'absolute', right: 8 },
  mandos: { position: 'absolute', right: 20, bottom: 20, flexDirection: 'row', gap: 8 },
});
