import { Link, useIsFocused } from 'expo-router';
import { type ComponentRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CATEGORIAS, type DatosPuerta, epocaDe, MOVIMIENTOS_EN_SALA, obraPorId, piezaDeObra } from '@/data/catalogo';
import { estilosDeSala } from '@/data/estilos';
import type { Pieza } from '@/data/tipos';
import type { HuecoSala } from '@/features/sala/sala';
import { BotonRedondo } from '@/ui/boton-redondo';
import { Cuadro } from '@/ui/cuadro';
import { Foco, focoTumbado } from '@/ui/foco';
import { IconoBajar } from '@/ui/iconos';
import { Marco } from '@/ui/marco';
import { useOrdenador } from '@/ui/ordenador';
import { dejarDePrecargar, precargarPantallas, precargarSala, precargarSalas } from '@/ui/precarga';
import { color, letra, TOPE_LETRA } from '@/ui/tema';

import { centroDe, EN_FILA, enFila, repartir } from './reparto';

const GROSOR = 13;
/** Lo que tapan el foco y la tabla del bar, por arriba, y el rodapié, por abajo, en una pantalla de pie. */
const [FOCO, RODAPIE] = [102, 34];
/** El rodapié que se talla en la pared, que no se tapa. */
const MOLDURA = 28;

/** Las puertas de la casa llevan marco dorado, también la de esculturas. */
const dorada = (p: Pieza): Pieza => (p.marco === 'moderno' ? { ...p, marco: 'gallones' } : p);

interface PuertaProps {
  sala: DatosPuerta;
  /** Medidas de la puerta sin su texto. */
  w: number;
  h: number;
  orden: number;
  /** Ancho de la pantalla, para saber qué foto habrá que tener lista al entrar. */
  ancho: number;
  /** Líneas de texto bajo el nombre: dos si hay sitio (siglo y años) o solo los años. */
  lineas?: number;
  /** Tamaño de la letra del nombre. */
  letraNombre?: number;
}

/** La puerta de una sala: su obra lleva a la sala, y su nombre, a la explicación del movimiento (Retratos y Esculturas no la tienen). */
function Puerta({ sala, w, h, orden, ancho, lineas = 2, letraNombre = w < 156 ? 19 : 23 }: PuertaProps) {
  const obra = obraPorId(sala.portada);
  const { siglos, anios } = epocaDe(sala.id);
  const estilo = estilosDeSala(sala.id)[0];
  return (
    <Animated.View entering={FadeInDown.delay(200 + Math.min(orden, 5) * 110).duration(600)} style={[estilos.puerta, { width: w }]}>
      {obra && (
        <Link href={{ pathname: '/sala/[categoria]', params: { categoria: sala.id } }} asChild>
          <Pressable accessibilityLabel={`Entrar en la sala ${sala.nombre}`} style={{ height: h, justifyContent: 'flex-end' }} onPressIn={() => precargarSala(sala.id, ancho)}>
            <Cuadro pieza={dorada(piezaDeObra(obra))} ancho={w} alto={h} grosor={GROSOR} />
          </Pressable>
        </Link>
      )}
      <Link href={estilo ? { pathname: '/estilo/[id]', params: { id: estilo.id } } : { pathname: '/sala/[categoria]', params: { categoria: sala.id } }} asChild>
        <Pressable
          accessibilityLabel={estilo ? `${sala.nombre}, ${anios}. Conocer el movimiento` : `Entrar en la sala ${sala.nombre}, ${anios}`}
          onPressIn={estilo ? undefined : () => precargarSala(sala.id, ancho)}
          style={({ pressed }) => [estilos.rotulo, pressed && { opacity: 0.6 }]}
        >
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilos.categoria, { fontSize: letraNombre, lineHeight: Math.ceil(letraNombre * 1.12) }, estilo && estilos.conoce]}>
            {sala.nombre.replace('Siglo de Oro', 'Siglo\u00a0de\u00a0Oro')}
          </Text>
          {lineas > 1 && (
            <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.epoca}>
              {siglos}
            </Text>
          )}
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.epoca}>
            {anios}
          </Text>
        </Pressable>
      </Link>
    </Animated.View>
  );
}

/** Con el móvil en horizontal: lo que ocupan por arriba el foco y la tabla del bar que cuelga de él. */
const bajoElFoco = (altoPared: number) => Math.round(88 * focoTumbado(altoPared)) + 4;

/** Con el móvil en horizontal: los focos de una fila de puertas. Están fijos en el techo; lo que se desliza son los cuadros. */
export function LucesDeFila({ total = EN_FILA, ancho, altoPared }: HuecoSala & { total?: number }) {
  const visto = altoPared - MOLDURA;
  const arriba = bajoElFoco(altoPared);
  const { w, h } = enFila(total, ancho, visto, arriba);
  return (
    <View style={{ height: visto, width: ancho, overflow: 'hidden' }}>
      {Array.from({ length: total }, (_, i) => (
        <Foco key={i} x={centroDe(i, total, ancho)} alto={visto} centroY={arriba + h / 2} anchoObra={w} altoObra={h} escala={focoTumbado(altoPared)} />
      ))}
    </View>
  );
}

/** Con el móvil en horizontal: una fila de puertas, que ocupa la pared entera. */
function Fila({ salas, ancho, altoPared, desde }: { salas: DatosPuerta[]; ancho: number; altoPared: number; desde: number }) {
  const visto = altoPared - MOLDURA;
  const arriba = bajoElFoco(altoPared);
  const { w, h, letra: tamano, tramo } = enFila(salas.length, ancho, visto, arriba);
  return (
    <View style={[{ height: visto, width: ancho, overflow: 'hidden' }, PAGINA]}>
      {salas.map((s, i) => (
        <View key={s.id} style={[estilos.enFila, { left: centroDe(i, salas.length, ancho) - tramo / 2, width: tramo, top: arriba }]}>
          <Puerta sala={s} orden={desde + i} {...{ w, h, ancho }} lineas={1} letraNombre={tamano} />
        </View>
      ))}
    </View>
  );
}

/** Con el inicio en reposo, se deja lista la primera obra de cada sala. */
function usePrecarga(salas: DatosPuerta[], ancho: number) {
  const visible = useIsFocused();
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      precargarPantallas();
      precargarSalas(
        salas.map((s) => s.id),
        ancho,
      );
    }, 900);
    return () => {
      clearTimeout(t);
      dejarDePrecargar();
    };
  }, [salas, ancho, visible]);
}

/** Con el móvil en horizontal se baja de fila en fila, sin quedarse a medias. */
const PAGINA = Platform.OS === 'web' ? ({ scrollSnapAlign: 'start', scrollSnapStop: 'always' } as ViewStyle) : null;
const POR_PAGINAS = Platform.OS === 'web' ? ({ scrollSnapType: 'y mandatory', overscrollBehaviorY: 'contain' } as ViewStyle) : null;
const FILAS = Array.from({ length: Math.ceil(MOVIMIENTOS_EN_SALA.length / EN_FILA) }, (_, i) => MOVIMIENTOS_EN_SALA.slice(i * EN_FILA, (i + 1) * EN_FILA));

/** Las obras se desvanecen al llegar a la cornisa y al rodapié, en vez de cortarse. */
const DESVANECER =
  Platform.OS === 'web'
    ? ({ maskImage: 'linear-gradient(to bottom, transparent 16px, #000 50px, #000 calc(100% - 40px), transparent)', overscrollBehaviorY: 'contain' } as ViewStyle)
    : null;

/** Lo mismo con el móvil en horizontal, donde están más cerca de la una y del otro. */
const DESVANECER_TUMBADO =
  Platform.OS === 'web' ? ({ maskImage: 'linear-gradient(to bottom, transparent 27px, #000 48px, #000 calc(100% - 5px), transparent)' } as ViewStyle) : null;

/** Entrada de la casa: las salas por movimientos. Si no caben en la pared, se recorren hacia abajo. */
export function PortadaMovimientos({ ancho, alto, altoPared, tumbado }: HuecoSala) {
  const ordenador = useOrdenador();
  const visible = useIsFocused();
  const caja = useRef<ComponentRef<typeof ScrollView>>(null);
  const bajado = useRef(0);
  const tapado = useRef(false);
  const [alFinal, setAlFinal] = useState(false);
  usePrecarga(MOVIMIENTOS_EN_SALA, ancho);

  const reparto = repartir(MOVIMIENTOS_EN_SALA.length, { ancho, altoPared, ordenador });
  const { columnas, w, h, arriba, abajo, entre } = reparto;
  const visto = tumbado ? altoPared - MOLDURA : reparto.visto;
  const sobra = tumbado ? visto * (FILAS.length - 1) : reparto.largo - visto;
  const bajon = tumbado ? visto : h + 60;

  // Al volver de una sala, la pared sigue por donde se dejó: algunos navegadores la devuelven arriba.
  useLayoutEffect(() => {
    tapado.current = !visible;
    if (!visible) return;
    const colocar = () => caja.current?.scrollTo({ y: bajado.current, animated: false });
    colocar();
    const t = requestAnimationFrame(colocar);
    return () => cancelAnimationFrame(t);
  }, [visible]);

  return (
    <>
      <ScrollView
        ref={caja}
        // Si cabe todo no hay nada que desvanecer.
        style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: visto }, tumbado ? [POR_PAGINAS, DESVANECER_TUMBADO] : sobra > 0 && DESVANECER]}
        contentContainerStyle={{ minHeight: visto }}
        showsVerticalScrollIndicator={false}
        pagingEnabled={tumbado && Platform.OS !== 'web'}
        // En la web no se puede desactivar: también impediría pasar de lado. Si cabe todo, no hay nada que recorrer.
        scrollEnabled={Platform.OS === 'web' || sobra > 0}
        scrollEventThrottle={32}
        onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
          if (tapado.current || !layoutMeasurement.height) return;
          bajado.current = contentOffset.y;
          setAlFinal(contentOffset.y + layoutMeasurement.height > contentSize.height - 24);
        }}
      >
        {tumbado ? (
          FILAS.map((salas, i) => <Fila key={salas[0].id} salas={salas} ancho={ancho} altoPared={altoPared} desde={i * EN_FILA} />)
        ) : (
          <View style={[estilos.pared, { minHeight: visto, paddingTop: arriba, paddingBottom: abajo }]}>
            <View style={[estilos.rejilla, { maxWidth: (w + 14) * columnas, rowGap: entre }]}>
              {MOVIMIENTOS_EN_SALA.map((s, i) => (
                <Puerta key={s.id} sala={s} orden={i} {...{ w, h, ancho }} />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
      {sobra > 8 && !alFinal && (
        <View style={[estilos.bajar, { top: altoPared - 40 }, tumbado && estilos.bajarTumbado]}>
          <BotonRedondo sobreFoto etiqueta="Ver más salas hacia abajo" alPulsar={() => caja.current?.scrollTo({ y: bajado.current + bajon, animated: true })}>
            <IconoBajar tinta={color.luz} />
          </BotonRedondo>
        </View>
      )}
      {!tumbado && (
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.aviso}>
          {ordenador ? 'Pulsa la flecha para ver más salas' : 'Desliza a un lado para ver más salas'}
        </Text>
      )}
    </>
  );
}

/** Al lado, las cuatro primeras salas. */
export function Portada({ ancho, alto, altoPared, tumbado }: HuecoSala) {
  usePrecarga(CATEGORIAS, ancho);
  if (tumbado) return <Fila salas={CATEGORIAS} ancho={ancho} altoPared={altoPared} desde={0} />;
  const apaisado = ancho > alto;
  const columnas = apaisado ? 4 : 2;
  const w = Math.min((ancho - 76) / columnas - 14, apaisado ? 210 : 190);
  // De pie se cuelgan entre la tabla del bar y el rodapié, para aprovechar toda la pared.
  const entre = altoPared < 430 ? 10 : 22;
  const rodapie = altoPared < 430 ? 20 : RODAPIE;
  const altoUtil = apaisado ? alto - 158 : altoPared - FOCO - rodapie - entre;
  const hueco = altoUtil / Math.ceil(CATEGORIAS.length / columnas);
  const texto = (n: number) => 43 + 19 * n;
  // En pantallas bajas se quita una línea antes que encoger las obras.
  const lineas = hueco - texto(2) >= Math.min(w * 1.05, 150) ? 2 : 1;
  const h = Math.max(70, Math.min(w * 1.25, hueco - texto(lineas)));
  return (
    <View style={apaisado ? estilos.centro : [estilos.colgadas, { height: altoPared, paddingBottom: rodapie }]}>
      <View style={[estilos.rejilla, { maxWidth: (w + 14) * columnas, rowGap: entre }]}>
        {CATEGORIAS.map((s, i) => (
          <Puerta key={s.id} sala={s} orden={i} {...{ w, h, ancho, lineas }} />
        ))}
      </View>
    </View>
  );
}

/** Con el móvil en horizontal, el marco de la música va debajo de la tabla del bar. */
function musicaTumbada(ancho: number, altoPared: number) {
  const arriba = bajoElFoco(altoPared) + 4;
  const w = Math.round(Math.min(ancho - 240, 460));
  return { arriba, w, h: Math.round(Math.min(altoPared - MOLDURA - arriba - 14, w * 0.5)) };
}
export function LuzDeMusica({ ancho, altoPared }: HuecoSala) {
  const { arriba, w, h } = musicaTumbada(ancho, altoPared);
  return <Foco x={ancho / 2} alto={altoPared} centroY={arriba + h / 2} anchoObra={w} altoObra={h} escala={focoTumbado(altoPared)} />;
}

/** Al final: un marco iluminado y vacío para la sección que está por llegar. */
export function SeccionMusica({ ancho, alto, altoPared, tumbado }: HuecoSala) {
  const ancha = Math.round(Math.min(ancho * 0.72, 460, alto * 0.8));
  const { arriba, w, h } = tumbado ? musicaTumbada(ancho, altoPared) : { arriba: 0, w: ancha, h: Math.round(ancha * 0.78) };
  return (
    <View style={tumbado ? [estilos.enFila, { left: 0, right: 0, top: arriba }] : estilos.centro}>
      <Marco ancho={tumbado ? w - 52 : w} alto={tumbado ? h - 52 : h} grosor={26} modelo="laurel">
        <View style={estilos.lienzo}>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.seccion} accessibilityRole="header">
            Sección de música
          </Text>
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.pronto}>
            - próximamente -
          </Text>
        </View>
      </Marco>
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 96, pointerEvents: 'box-none' },
  colgadas: { alignItems: 'center', justifyContent: 'center', paddingTop: FOCO, paddingBottom: RODAPIE, pointerEvents: 'box-none' },
  pared: { alignItems: 'center', justifyContent: 'center' },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14 },
  puerta: { alignItems: 'center' },
  rotulo: { alignItems: 'center', paddingTop: 8, paddingHorizontal: 2 },
  enFila: { position: 'absolute', alignItems: 'center' },
  /** Sobre el medallón del menú. */
  bajarTumbado: { left: 'auto', right: 10, top: 'auto', bottom: 62 },
  bajar: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'box-none' },
  categoria: { fontFamily: letra.titulo, letterSpacing: -0.5, color: color.cal, textAlign: 'center' },
  /** Con una raya fina, como los demás enlaces: su nombre lleva a la explicación. */
  conoce: { textDecorationLine: 'underline', textDecorationColor: '#a8843f', ...(Platform.OS === 'web' && { textDecorationThickness: 1, textUnderlineOffset: 4 }) },
  aviso: { position: 'absolute', left: 0, right: 0, bottom: 108, paddingHorizontal: 108, fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: '#cdd7e4', textAlign: 'center', pointerEvents: 'none' },
  epoca: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: color.oroClaro, textAlign: 'center' },
  lienzo: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 18, backgroundColor: color.hoja },
  seccion: { fontFamily: letra.titulo, fontSize: 38, lineHeight: 39, letterSpacing: -1, color: color.cal, textAlign: 'center' },
  pronto: { fontFamily: letra.texto, fontSize: 19, lineHeight: 26, color: color.bruma, textAlign: 'center' },
});
