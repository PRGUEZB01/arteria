import { Link, useIsFocused } from 'expo-router';
import { type ComponentRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CATEGORIAS, type DatosPuerta, epocaDe, MOVIMIENTOS_EN_SALA, obraPorId, obrasDe, piezaDeObra } from '@/data/catalogo';
import type { Pieza } from '@/data/tipos';
import type { HuecoSala } from '@/features/sala/sala';
import { BotonRedondo } from '@/ui/boton-redondo';
import { Cuadro } from '@/ui/cuadro';
import { IconoBajar } from '@/ui/iconos';
import { Marco } from '@/ui/marco';
import { useOrdenador } from '@/ui/ordenador';
import { dejarDePrecargar, precargarPantallas, precargarSala, precargarSalas } from '@/ui/precarga';
import { color, letra, TOPE_LETRA } from '@/ui/tema';

import { repartir } from './reparto';

const GROSOR = 13;
/** Lo que tapan el foco, por arriba, y el rodapié, por abajo, en una pantalla de pie. */
const [FOCO, RODAPIE] = [62, 34];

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
  /** Líneas de texto bajo el nombre: tres si hay sitio (siglo, años y obras), dos (años y obras) o solo los años. */
  lineas?: number;
}

/** La puerta de una sala: una de sus obras, su nombre, las fechas que cubre y cuántas tiene. */
function Puerta({ sala, w, h, orden, ancho, lineas = 3 }: PuertaProps) {
  const obra = obraPorId(sala.portada);
  const { siglos, anios } = epocaDe(sala.id);
  return (
    <Animated.View entering={FadeInDown.delay(200 + Math.min(orden, 5) * 110).duration(600)} style={{ width: w }}>
      <Link href={{ pathname: '/sala/[categoria]', params: { categoria: sala.id } }} asChild>
        <Pressable style={estilos.puerta} onPressIn={() => precargarSala(sala.id, ancho)}>
          {obra && (
            <View style={{ height: h, justifyContent: 'flex-end' }}>
              <Cuadro pieza={dorada(piezaDeObra(obra))} ancho={w} alto={h} grosor={GROSOR} />
            </View>
          )}
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilos.categoria, w < 156 && { fontSize: 19 }]}>
            {sala.nombre.replace('Siglo de Oro', 'Siglo\u00a0de\u00a0Oro')}
          </Text>
          {lineas > 2 && (
            <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.epoca}>
              {siglos}
            </Text>
          )}
          <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.epoca}>
            {anios}
          </Text>
          {lineas > 1 && (
            <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.texto}>
              {obrasDe(sala.id).length} obras
            </Text>
          )}
        </Pressable>
      </Link>
    </Animated.View>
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

/** Las obras se desvanecen al llegar a la cornisa y al rodapié, en vez de cortarse. */
const DESVANECER =
  Platform.OS === 'web'
    ? ({ maskImage: 'linear-gradient(to bottom, transparent 16px, #000 50px, #000 calc(100% - 40px), transparent)', overscrollBehaviorY: 'contain' } as ViewStyle)
    : null;

/** Entrada de la casa: las salas por movimientos. Si no caben en la pared, se recorren hacia abajo. */
export function PortadaMovimientos({ ancho, alto, altoPared, girar }: HuecoSala) {
  const ordenador = useOrdenador();
  const visible = useIsFocused();
  const caja = useRef<ComponentRef<typeof ScrollView>>(null);
  const bajado = useRef(0);
  const tapado = useRef(false);
  const [alFinal, setAlFinal] = useState(false);
  /** Por dónde va la pared cuando se para. Las puertas giran alrededor del centro de lo que se ve, no del de toda la pared. */
  const [parada, setParada] = useState(0);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);
  usePrecarga(MOVIMIENTOS_EN_SALA, ancho);

  const { columnas, w, h, arriba, abajo, entre, visto, largo } = repartir(MOVIMIENTOS_EN_SALA.length, { ancho, altoPared, ordenador });
  const sobra = largo - visto;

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
        style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: visto }, DESVANECER]}
        contentContainerStyle={{ minHeight: visto }}
        showsVerticalScrollIndicator={false}
        // En la web no se puede desactivar: también impediría pasar de lado. Si cabe todo, no hay nada que recorrer.
        scrollEnabled={Platform.OS === 'web' || sobra > 0}
        scrollEventThrottle={32}
        onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
          if (tapado.current || !layoutMeasurement.height) return;
          bajado.current = contentOffset.y;
          clearTimeout(espera.current);
          espera.current = setTimeout(() => setParada(Math.round(contentOffset.y)), 120);
          setAlFinal(contentOffset.y + layoutMeasurement.height > contentSize.height - 24);
        }}
      >
        {girar(
          <View style={[estilos.rejilla, { maxWidth: (w + 14) * columnas, rowGap: entre }]}>
            {MOVIMIENTOS_EN_SALA.map((s, i) => (
              <Puerta key={s.id} sala={s} orden={i} {...{ w, h, ancho }} />
            ))}
          </View>,
          { ...estilos.pared, minHeight: visto, paddingTop: arriba, paddingBottom: abajo, transformOrigin: `50% ${Math.round(parada + visto / 2)}px` },
        )}
      </ScrollView>
      {sobra > 8 && !alFinal && (
        <View style={[estilos.bajar, { top: altoPared - 40 }]}>
          <BotonRedondo sobreFoto etiqueta="Ver más salas hacia abajo" alPulsar={() => caja.current?.scrollTo({ y: bajado.current + h + 60, animated: true })}>
            <IconoBajar tinta={color.luz} />
          </BotonRedondo>
        </View>
      )}
      {alto >= 440 && (
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={estilos.aviso}>
          {ordenador ? 'Pulsa la flecha para ver más salas' : 'Desliza a un lado para ver más salas'}
        </Text>
      )}
    </>
  );
}

/** Al lado, las cuatro primeras salas. */
export function Portada({ ancho, alto, altoPared }: HuecoSala) {
  usePrecarga(CATEGORIAS, ancho);
  const apaisado = ancho > alto;
  const columnas = apaisado ? 4 : 2;
  const w = Math.min((ancho - 76) / columnas - 14, apaisado ? 210 : 190);
  // De pie se cuelgan entre el foco y el rodapié, para aprovechar toda la pared.
  const altoUtil = apaisado ? alto - 158 : altoPared - FOCO - RODAPIE - 22;
  const hueco = altoUtil / Math.ceil(CATEGORIAS.length / columnas);
  const texto = (n: number) => 43 + 19 * n;
  // En pantallas bajas se quitan líneas antes que encoger las obras.
  const lineas = [3, 2].find((n) => hueco - texto(n) >= Math.min(w * 1.05, 150)) ?? 1;
  const h = Math.max(70, Math.min(w * 1.25, hueco - texto(lineas)));
  return (
    <View style={apaisado ? estilos.centro : [estilos.colgadas, { height: altoPared }]}>
      <View style={[estilos.rejilla, { maxWidth: (w + 14) * columnas, rowGap: 22 }]}>
        {CATEGORIAS.map((s, i) => (
          <Puerta key={s.id} sala={s} orden={i} {...{ w, h, ancho, lineas }} />
        ))}
      </View>
    </View>
  );
}

/** Al final: un marco iluminado y vacío para la sección que está por llegar. */
export function SeccionMusica({ ancho, alto }: HuecoSala) {
  const w = Math.round(Math.min(ancho * 0.72, 460, alto * 0.8));
  const h = Math.round(w * (alto < 480 ? 0.5 : 0.78));
  return (
    <View style={estilos.centro}>
      <Marco ancho={w} alto={h} grosor={26} modelo="laurel">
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
  bajar: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'box-none' },
  categoria: { fontFamily: letra.titulo, fontSize: 23, lineHeight: 26, letterSpacing: -0.5, color: color.cal, marginTop: 10, textAlign: 'center' },
  aviso: { position: 'absolute', left: 0, right: 0, bottom: 114, fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: '#cdd7e4', textAlign: 'center', pointerEvents: 'none' },
  epoca: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: color.oroClaro, textAlign: 'center' },
  texto: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: '#cdd7e4', textAlign: 'center' },
  lienzo: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 18, backgroundColor: color.hoja },
  seccion: { fontFamily: letra.titulo, fontSize: 38, lineHeight: 39, letterSpacing: -1, color: color.cal, textAlign: 'center' },
  pronto: { fontFamily: letra.texto, fontSize: 19, lineHeight: 26, color: color.bruma, textAlign: 'center' },
});
