import { useIsFocused } from 'expo-router';
import { memo, type ReactNode, startTransition, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, interpolate, type SharedValue, useAnimatedRef, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ObraCompleta } from '@/data/tipos';
import { BotonContemplar } from '@/features/contemplar/boton-contemplar';
import { recoger } from '@/features/contemplar/memoria';
import { BotonInstalar } from '@/features/instalar/boton-instalar';
import { Altavoz } from '@/features/musica/altavoz';
import { AccionesObra } from '@/features/personal/acciones-obra';
import { useAmbiental } from '@/ui/ambiental';
import { BotonRedondo } from '@/ui/boton-redondo';
import { Foco } from '@/ui/foco';
import { IconoAnterior, IconoSiguiente } from '@/ui/iconos';
import { AMBITO, Capa, Recorrido } from '@/ui/recorrido';
import { color, letra } from '@/ui/tema';

import { Columnas, ParedFondo, Polvo, Tarima } from './ambiente';
import { colocar } from './medidas';
import { ObraExpuesta } from './obra-expuesta';
import { medirVentanas, tieneVentanas, Ventanas } from './ventanas';

/** Obras a cada lado que se dibujan. Las demás se guardan ocultas, sin gastar nada. */
const CERCA = 2;
/** Lo que se deja libre a cada lado de la obra en las salas con ventanas. */
const PARA_VENTANA = 62;
/** En la web, lo ya cargado no se borra: así las fotos no se vuelven a pedir al volver atrás. */
const GUARDA = Platform.OS === 'web';

export interface Estancia {
  id: string;
  obra?: ObraCompleta;
  /** Contenido propio, como la portada. Recibe el hueco disponible. */
  contenido?: (hueco: { ancho: number; alto: number }) => ReactNode;
}

interface PaginaProps {
  estancia: Estancia;
  indice: number;
  x: SharedValue<number>;
  vista: number;
  alto: number;
  altoPared: number;
  lateral: number;
}

/** Una parada del recorrido: gira y se aleja al salir, y su foco se enciende al llegar. */
const Pagina = memo(function Pagina({ estancia, indice, x, vista, alto, altoPared, lateral }: PaginaProps) {
  const respira = useAmbiental('obra');
  const oscila = useAmbiental('luz');
  const { obra } = estancia;
  const sitio = obra && colocar(obra, { ancho: Math.min(vista, 820), alto, altoPared, lateral });
  return (
    <>
      <Capa
        x={x}
        mueve="luz"
        segun="parada"
        calcular={(v) => {
          'worklet';
          return { opacity: interpolate(Math.abs(v / vista - indice), [0, 0.3, 0.75], [1, 0.75, 0.06], Extrapolation.CLAMP) };
        }}
        style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: 'top' }, oscila]}>
          {sitio ? (
            <Foco
              x={vista / 2}
              ancho={Math.round(Math.min(vista * 1.5, 1300))}
              alto={alto}
              centroY={sitio.luz.centroY}
              anchoObra={sitio.luz.ancho}
              altoObra={sitio.luz.alto}
              sueloY={altoPared}
            />
          ) : (
            <View style={{ opacity: 0.5 }}>
              <Foco
                x={vista / 2}
                ancho={vista * 1.5}
                alto={alto}
                centroY={alto * 0.42}
                anchoObra={Math.min(vista * 0.9, 900)}
                altoObra={alto * 0.56}
              />
            </View>
          )}
        </Animated.View>
      </Capa>
      <Capa
        x={x}
        mueve="giro"
        segun="parada"
        calcular={(v) => {
          'worklet';
          const d = v / vista - indice;
          return {
            transform: [
              { perspective: 900 },
              { translateX: d * vista * 0.2 },
              { rotateY: `${d * -48}deg` },
              { scale: 1 - Math.min(1, Math.abs(d)) * 0.2 },
            ],
          };
        }}
        style={[StyleSheet.absoluteFill, { pointerEvents: 'box-none' }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { pointerEvents: 'box-none' }, respira]}>
          {obra && sitio ? <ObraExpuesta obra={obra} sitio={sitio} /> : estancia.contenido?.({ ancho: vista, alto })}
        </Animated.View>
      </Capa>
    </>
  );
});

/** Sala de museo en profundidad. Se desliza de obra en obra. */
export function Sala({ estancias, sala }: { estancias: Estancia[]; sala: string }) {
  const lista = useAnimatedRef<Animated.ScrollView>();
  const margen = useSafeAreaInsets();
  const [hueco, setHueco] = useState({ ancho: 0, alto: 0 });
  const [actual, setActual] = useState(0);
  const indice = useRef(0);
  const [montadas, setMontadas] = useState<number[]>([]);
  const x = useSharedValue(0);

  const { ancho: vista, alto } = hueco;
  const techo = margen.top + (alto < 480 ? 34 : 58);
  const altoSuelo = Math.round(Math.min(210, Math.max(84, alto * 0.21)));
  const altoSala = alto - techo;
  const altoPared = altoSala - altoSuelo;
  const ultimo = estancias.length - 1;
  const lateral = tieneVentanas(sala) ? PARA_VENTANA : 0;
  const obras = estancias.flatMap((e) => e.obra ?? []);
  const ventanas =
    lateral && alto > 0
      ? medirVentanas(
          obras.map((obra) => colocar(obra, { ancho: Math.min(vista, 820), alto: altoSala, altoPared, lateral })),
          vista,
          altoPared,
        )
      : null;
  const verVentanas = ventanas && (
    <View style={estilos.fondo}>
      <Ventanas x={x} m={ventanas} vista={vista} altoPared={altoPared} altoSala={altoSala} arriba={techo} paradas={estancias.length} />
    </View>
  );

  const alCambiar = (i: number) => {
    setActual(i);
    if (GUARDA) setMontadas((m) => [...new Set([...m, ...estancias.keys()].filter((k) => m.includes(k) || Math.abs(k - i) <= CERCA))]);
  };
  // Con la sala en reposo se van preparando las demás obras, de una en una.
  useEffect(() => {
    if (!GUARDA || !vista) return;
    const falta = [...estancias.keys()]
      .filter((k) => !montadas.includes(k) && Math.abs(k - actual) > CERCA)
      .sort((a, b) => Math.abs(a - actual) - Math.abs(b - actual))[0];
    if (falta === undefined) return;
    const t = setTimeout(() => startTransition(() => setMontadas((m) => [...m, falta])), 450);
    return () => clearTimeout(t);
  }, [actual, montadas, vista, estancias]);
  const ir = (i: number) => lista.current?.scrollTo({ x: Math.max(0, Math.min(ultimo, i)) * vista, animated: true });

  const visible = useIsFocused();
  // Al volver del modo «solo la obra», la sala sigue por la última que se vio.
  useEffect(() => {
    if (!visible || !vista) return;
    const id = recoger();
    const i = id ? estancias.findIndex((e) => e.obra?.id === id) : -1;
    if (i >= 0) lista.current?.scrollTo({ x: i * vista, animated: false });
  }, [visible, vista, estancias, lista]);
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
    <View
      style={[estilos.sala, AMBITO]}
      onLayout={(e) => setHueco({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}>
      {alto > 0 && (
        <>
          <View style={estilos.fondo}>
            <Tarima techo x={x} ancho={vista} alto={techo} largoSala={ultimo * vista} />
            <View style={estilos.cornisa} />
            <ParedFondo x={x} ancho={vista} alto={altoPared - 6} largoSala={ultimo * vista} />
            <View style={estilos.rodapie} />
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
            alCambiar={alCambiar}
            style={{ position: 'absolute', left: 0, right: 0, top: techo, height: altoSala }}>
            {(i) => {
              const cerca = Math.abs(i - actual) <= CERCA;
              if (!cerca && !montadas.includes(i)) return null;
              return (
                <View style={[StyleSheet.absoluteFill, { pointerEvents: 'box-none', display: cerca ? 'flex' : 'none' }]}>
                  <Pagina estancia={estancias[i]} indice={i} x={x} vista={vista} alto={altoSala} altoPared={altoPared} lateral={lateral} />
                </View>
              );
            }}
          </Recorrido>

          {/* Las paredes laterales están más cerca que los cuadros: al deslizar, pasan por delante. */}
          {ventanas?.pared && verVentanas}
          <Polvo ancho={vista} alto={alto} />
          {!ventanas?.pared && (
            <View style={estilos.fondo}>
              <Columnas x={x} vista={vista} arriba={techo - 10} alto={alto - techo + 10 - altoSuelo * 0.34} paradas={estancias.length} />
            </View>
          )}

          <Text
            // En Inicio, el medallón del menú ocupa el centro de abajo.
            style={[estilos.cuenta, { bottom: margen.bottom + (sala === 'todas' ? 86 : 32) }]}
            accessibilityLiveRegion="polite"
            accessibilityLabel={`${actual + 1} de ${estancias.length}`}>
            {actual + 1} de {estancias.length}
          </Text>
          <View style={[estilos.ojo, { top: margen.top + 7 }]}>
            <BotonContemplar obra={estancias[actual]?.obra?.id ?? estancias.find((e) => e.obra)?.obra?.id ?? ''} sala={sala} />
          </View>
          {sala === 'todas' && actual === 0 && !estancias[0].obra && <BotonInstalar arriba={margen.top} />}
          <Altavoz alto={alto} altoSuelo={altoSuelo} abajo={margen.bottom} ancha={vista >= 900} />
          <AccionesObra obra={estancias[actual]?.obra} juntas={vista >= 900} abajo={margen.bottom + 21} />
          {vista >= 900 && (
            <View style={estilos.mandos}>
              <BotonRedondo etiqueta="Anterior" alPulsar={() => ir(actual - 1)} desactivado={actual === 0}>
                <IconoAnterior tinta={color.oroClaro} />
              </BotonRedondo>
              <BotonRedondo etiqueta="Siguiente" alPulsar={() => ir(actual + 1)} desactivado={actual === ultimo}>
                <IconoSiguiente tinta={color.oroClaro} />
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
  fondo: { ...StyleSheet.absoluteFill, pointerEvents: 'none', overflow: 'hidden' },
  cornisa: {
    height: 6,
    marginBottom: -6,
    zIndex: 1,
    backgroundColor: '#4a2b17',
    borderTopWidth: 1,
    borderTopColor: color.oro,
    borderBottomWidth: 2,
    borderBottomColor: '#0c0603',
  },
  rodapie: { height: 12, marginBottom: -6, zIndex: 1, backgroundColor: color.nogal, borderTopWidth: 2, borderTopColor: '#8a5c36' },
  cuenta: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontFamily: letra.textoFuerte,
    fontSize: 17,
    lineHeight: 22,
    color: color.oroClaro,
    pointerEvents: 'none',
  },
  ojo: { position: 'absolute', right: 12 },
  mandos: { position: 'absolute', right: 20, bottom: 20, flexDirection: 'row', gap: 8 },
});
