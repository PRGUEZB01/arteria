import { Asset } from 'expo-asset';
import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { barajar, compositorDe, piezaPorId } from '@/data/musica';
import { MUSICA } from '@/data/musica-archivos';
import { DETALLES, VIDA } from '@/data/victor';
import { dejarTrozo, tocarTrozo } from '@/features/musica/reproductor';
import { sePuedeOir } from '@/features/sin-internet/guardado';
import { useHueco } from '@/ui/hueco';
import { TOPE_LETRA } from '@/ui/tema';
import { Textura } from '@/ui/textura';

import { Bocadillo, NOMBRE, type Opcion } from './bocadillo';
import { type Aviso, Comentarios, Cuenta, type Sitio, Taza } from './cafe';
import { AZUCARES, CAFES, colorDe, comentarios, LECHES, type Pedido, QUE_CAFE, queToca, SORBOS, type Toca } from './comanda';
import DIBUJO from './dibujo.json';
import { BARRA, FONDO, pedirBar } from './dibujos';
import { DE_MI, ensena, MAS_DE_MI, otraIgual, queMas, saludo, TODO_DE_MI, trasElCafe, vacia, VUELTA } from './frases';
import { Muestra, Terrones } from './muestras';
import { bocadillo, encuadrar } from './medidas';
import { apuntarVida, comentados, otraHistoria, vidaOida } from './memoria';
import { estilosPapel, papel } from './papel';
import { Reloj } from './reloj';
import { callarBar, useMurmullo } from './sonido';
import { parlamentos } from './turno';
import { Vapor } from './vapor';
import { type Gesto, Victor } from './victor';

/**
 * Qué está pasando. `invita`: se ha tocado a don Víctor. En las demás, menos en `cafe`, está abierto el bocadillo:
 * `menu`, las tres cosas que se le pueden pedir; `historia`, una curiosidad, que acaba enseñando sus `obras` si las hay;
 * `pide`, el café a medio pedir; `vida`, las partes de lo que cuenta de sí mismo, y `parte`, una de ellas.
 */
type Momento =
  | { es: 'nada' }
  | { es: 'invita' }
  | { es: 'menu'; texto: string }
  | { es: 'historia'; dice: string[]; va: number; obras: string[] }
  | { es: 'pide'; pedido: Partial<Pedido> }
  | { es: 'cafe'; pedido: Pedido; sorbos: number; taza: number; toca: Toca | null; dice: string[]; aviso?: Aviso }
  | { es: 'vida'; texto: string }
  | { es: 'parte'; cual: number; va: number };

/** La última pieza que ha sonado con un café, para que no se repita en el siguiente. */
let anterior: string | null = null;

/** El bar de don Víctor: la escena, el reloj en hora, el vapor y la conversación. */
export function Bar() {
  const [{ ancho, alto }, medir] = useHueco(true);
  const margen = useSafeAreaInsets();
  const visible = useIsFocused();
  const [momento, setMomento] = useState<Momento>({ es: 'nada' });
  const [callado, setCallado] = useState(false);
  /** La música del café, mientras dura: con otra taza sigue la misma. */
  const suena = useRef<{ toca: Toca; dice: string[] } | null>(null);
  useMurmullo(visible);
  const alAcabar = useCallback(() => setCallado(true), []);

  const { k, x, y, movil } = encuadrar({ ancho, alto, margen: margen.top });
  const panel = bocadillo({ ancho, alto });
  const abajo = Math.max(margen.bottom, 0) + (alto < 480 ? 8 : 14);
  const charla = momento.es !== 'nada' && momento.es !== 'invita' && momento.es !== 'cafe';
  const cafe = momento.es === 'cafe' ? momento : null;
  const alHablar = useCallback((habla: boolean) => setCallado(!habla), []);
  const alDecir = useCallback((texto: string) => comentados.add(texto), []);
  // Al irse del bar, se acaba el café y su música.
  useEffect(() => dejarTrozo, []);

  const sube = useSharedValue(0);
  useEffect(() => {
    sube.set(withTiming(charla || (cafe && alto < 480) ? -panel.sube : 0, { duration: 480 }));
  }, [charla, cafe, alto, panel.sube, sube]);
  // La escena aparece de una vez, cuando han llegado todos sus dibujos. Si alguno se retrasa, no se le espera más.
  const visto = useSharedValue(0);
  useEffect(() => {
    const abrir = () => visto.set(withTiming(1, { duration: 420 }));
    const t = setTimeout(abrir, 4000);
    const { width, height } = Dimensions.get('window');
    pedirBar({ ancho: width, alto: height }).then(abrir);
    return () => clearTimeout(t);
  }, [visto]);
  const escena = useAnimatedStyle(() => ({ opacity: visto.get(), transform: [{ translateY: sube.get() }] }));

  const pasar = (a: Momento) => {
    setCallado(false);
    setMomento(a);
  };
  const menu = (texto: string) => pasar({ es: 'menu', texto });
  const contar = () => {
    const { historia, vuelta } = otraHistoria();
    const obras = historia.obras ?? [];
    pasar({ es: 'historia', dice: [...(vuelta ? [VUELTA] : []), ...parlamentos(historia), ...(obras.length ? [ensena(obras.length)] : [])], va: 0, obras });
  };
  /** Pone una pieza al azar. Al acabar, se acaba el café; si no llega a sonar, se queda sin música. */
  const ponerMusica = () => {
    // Sin conexión, solo vale lo que esté guardado en el aparato.
    const pieza = piezaPorId(barajar(anterior).find((p) => sePuedeOir(Asset.fromModule(MUSICA[p]).uri)));
    if (!pieza) return null;
    const toca = queToca(pieza);
    anterior = pieza.id;
    callarBar(false);
    tocarTrozo(pieza.id, toca.desde, toca.hasta, (entero) => {
      suena.current = null;
      setMomento((m) => (m.es !== 'cafe' ? m : entero ? { es: 'menu', texto: trasElCafe(true) } : { ...m, toca: null, dice: m.dice.slice(0, 1) }));
    });
    return { toca, dice: ['', ...comentarios(toca, compositorDe(pieza), DETALLES, comentados)] };
  };
  const servir = (pedido: Pedido) => {
    suena.current ??= ponerMusica();
    const { toca, dice } = suena.current ?? { toca: null, dice: [''] };
    pasar({ es: 'cafe', pedido, sorbos: 0, taza: 0, toca, dice, aviso: { texto: AZUCARES[pedido.azucar].dice } });
  };
  const beber = () =>
    setMomento((m) => {
      if (m.es !== 'cafe') return m;
      const sorbos = m.sorbos + 1;
      return { ...m, sorbos, aviso: sorbos === SORBOS ? { texto: vacia() } : m.aviso };
    });
  const callar = () => {
    suena.current = null;
    dejarTrozo();
  };
  const terminar = () => {
    callar();
    menu(trasElCafe(false));
  };
  /** Con la taza vacía se puede repetir. La música no se corta. */
  const trasLaTaza: Opcion[] =
    cafe && cafe.sorbos >= SORBOS
      ? [
          { texto: 'Otra igual', alPulsar: () => setMomento({ ...cafe, sorbos: 0, taza: cafe.taza + 1, aviso: { texto: otraIgual() } }) },
          { texto: 'Otra distinta', alPulsar: () => pasar({ es: 'pide', pedido: {} }) },
          { texto: 'Terminar', claro: true, alPulsar: terminar },
        ]
      : [{ texto: 'Terminar', alPulsar: terminar }];
  const deVida = () => pasar({ es: 'vida', texto: vidaOida().length === 0 ? DE_MI : vidaOida().length < VIDA.length ? MAS_DE_MI : TODO_DE_MI });
  const abrirParte = (cual: number) => {
    apuntarVida(VIDA[cual].id);
    pasar({ es: 'parte', cual, va: 0 });
  };
  const otraCosa: Opcion = { texto: 'Otra cosa', claro: true, alPulsar: () => menu(queMas()) };
  const siga = (alPulsar: () => void): Opcion[] => [{ texto: 'Siga, siga…', alPulsar }];

  /** Lo que se ve en el bocadillo en cada momento. */
  const hoja = ((): { texto: string; opciones: Opcion[]; parte?: { va: number; de: number }; obras?: string[]; rie?: boolean } | null => {
    if (momento.es === 'menu')
      return {
        texto: momento.texto,
        opciones: [
          { texto: 'Cuéntame algo curioso', alPulsar: contar },
          { texto: 'Tomarme un café', alPulsar: () => pasar({ es: 'pide', pedido: {} }) },
          { texto: 'Háblame de ti', alPulsar: deVida },
        ],
      };
    if (momento.es === 'historia') {
      const { dice, va, obras } = momento;
      const ultimo = va === dice.length - 1;
      return {
        texto: dice[va],
        parte: { va: va + 1, de: dice.length },
        obras: ultimo ? obras : [],
        // Ríe al rematar la historia, que es lo último que dice antes de enseñar las obras.
        rie: va === dice.length - (obras.length ? 2 : 1),
        opciones: ultimo ? [{ texto: 'Cuéntame otra', alPulsar: contar }, otraCosa] : siga(() => pasar({ ...momento, va: va + 1 })),
      };
    }
    if (momento.es === 'pide') {
      const { cafe: c, leche: l } = momento.pedido;
      if (c === undefined) return { texto: QUE_CAFE, opciones: CAFES.map((x, i) => ({ texto: x.nombre, icono: <Muestra color={x.tinta} />, alPulsar: () => pasar({ es: 'pide', pedido: { cafe: i } }) })) };
      if (l === undefined) return { texto: CAFES[c].dice, opciones: LECHES.map((x, i) => ({ texto: x.nombre, icono: <Muestra color={colorDe(c, i)} />, alPulsar: () => pasar({ es: 'pide', pedido: { cafe: c, leche: i } }) })) };
      return { texto: LECHES[l].dice, opciones: AZUCARES.map((x, i) => ({ texto: x.nombre, icono: i ? <Terrones cuantos={i} /> : undefined, alPulsar: () => servir({ cafe: c, leche: l, azucar: i }) })) };
    }
    if (momento.es === 'vida')
      return { texto: momento.texto, opciones: [...VIDA.map((p, i) => ({ texto: p.titulo, claro: vidaOida().includes(p.id), etiqueta: vidaOida().includes(p.id) ? `${p.titulo}, ya contado` : undefined, alPulsar: () => abrirParte(i) })), otraCosa] };
    if (momento.es === 'parte') {
      const { cual, va } = momento;
      const { dice, rie } = VIDA[cual];
      const ultimo = va === dice.length - 1;
      const sigue = cual + 1 < VIDA.length;
      return {
        texto: dice[va],
        parte: { va: va + 1, de: dice.length },
        rie: rie && ultimo,
        opciones: ultimo ? [...(sigue ? [{ texto: 'Siguiente parte', alPulsar: () => abrirParte(cual + 1) }] : []), { texto: sigue ? 'Elegir otra' : 'Volver a las partes', claro: true, alPulsar: deVida }, ...(sigue ? [] : [otraCosa])] : siga(() => pasar({ ...momento, va: va + 1 })),
      };
    }
    return null;
  })();

  const [desde, hasta] = movil ? DIBUJO.movil : [0, DIBUJO.ancho];
  const capa = (arriba: number, hastaY: number) => ({ position: 'absolute', left: x + desde * k, top: y + arriba * k, width: (hasta - desde) * k, height: (hastaY - arriba) * k }) as const;
  const en = (p: number[]) => ({ x: x + p[0] * k, y: y + p[1] * k });
  const gesto: Gesto = (!hoja && !cafe) || callado ? 'escucha' : hoja?.rie ? 'rie' : 'habla';
  const caja = Victor.caja;
  const figura = { left: x + caja.x * k, top: y + caja.y * k };
  // Para el dedo cuenta lo que asoma por encima de la barra.
  const asoma = (DIBUJO.canto - 130 - caja.y) * k;
  // Los comentarios del café salen a los lados de don Víctor, por turnos. En un móvil de pie no caben, y salen por encima.
  const libre = ancho - (x + 1630 * k) - 10;
  const deLado = Math.min(libre, 300);
  const sitios: Sitio[] =
    libre >= 230
      ? ([1, -1] as const).map((lado) => ({ lado, ancho: deLado, x: lado > 0 ? x + 1630 * k : x + 1170 * k - deLado, abajo: alto - (y + 905 * k) }))
      : [{ lado: 0, ancho: Math.min(ancho - 40, 320), x: (ancho - Math.min(ancho - 40, 320)) / 2, abajo: alto - (y + 640 * k) }];

  return (
    <View style={estilos.todo} onLayout={medir}>
      <Animated.View style={[StyleSheet.absoluteFill, escena]}>
        <View style={[capa(0, DIBUJO.tapa), estilos.quieta]}>
          <Textura fuente={movil ? FONDO.movil : FONDO.ancho} />
        </View>
        <Reloj {...en(DIBUJO.reloj)} radio={DIBUJO.reloj[2] * k} />
        <Vapor {...en(DIBUJO.vapor[0])} k={k * 1.05} />
        <View style={[estilos.figura, figura]}>
          <Victor k={k} gesto={gesto} />
        </View>
        <View style={[capa(DIBUJO.arriba, DIBUJO.alto), estilos.quieta]}>
          <Textura fuente={movil ? BARRA.movil : BARRA.ancho} />
        </View>
        {DIBUJO.tazas.map((t, i) => (
          <Vapor key={i} {...en(t)} k={k * 0.62} fuerza={0.75} retraso={900 + i * 700} />
        ))}
        {cafe && <Taza key={cafe.taza} x={x + 1400 * k} y={y + 1572 * k} k={k * 0.86} pedido={cafe.pedido} sorbos={cafe.sorbos} alBeber={beber} />}
        {!charla && !cafe && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${NOMBRE}, el camarero`}
            aria-expanded={momento.es === 'invita'}
            onPress={() => setMomento({ es: momento.es === 'invita' ? 'nada' : 'invita' })}
            style={[estilos.figura, figura, { width: caja.ancho * k, height: asoma }]}
          />
        )}
        {momento.es === 'invita' && (
          <Animated.View entering={FadeInDown.duration(260)} style={[estilos.invita, { top: y + 1442 * k }]}>
            <Pressable accessibilityRole="button" onPress={() => menu(saludo())} style={({ pressed }) => [estilosPapel.hoja, estilos.pregunta, pressed && { opacity: 0.85 }]}>
              <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilosPapel.fuerte, { fontSize: 20, lineHeight: 26 }]}>
                ¿Charlamos un rato?
              </Text>
            </Pressable>
          </Animated.View>
        )}
      </Animated.View>
      {momento.es === 'nada' && alto >= 480 && (
        // Bajo el canto de la barra, donde no pisa el rótulo del café.
        <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilosPapel.texto, estilos.aviso, { top: y + (DIBUJO.canto + 78) * k }]}>
          Toca a don Víctor para hablar con él
        </Text>
      )}
      {cafe && (
        <>
          <Comentarios dice={cafe.dice} toca={cafe.toca} aviso={cafe.aviso} sitios={sitios} sube={Math.min(150, alto * 0.16)} alHablar={alHablar} alDecir={alDecir} />
          <Cuenta toca={cafe.toca} ancho={ancho} abajo={abajo} bajo={alto < 480} opciones={trasLaTaza} />
        </>
      )}
      {hoja && (
        <Bocadillo
          texto={hoja.texto}
          obras={hoja.obras ?? []}
          parte={hoja.parte}
          opciones={hoja.opciones}
          atento={visible}
          medidas={panel}
          abajo={abajo}
          alAcabar={alAcabar}
          alCerrar={() => {
            callar();
            setMomento({ es: 'nada' });
          }}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  // «clip» y no «hidden»: el dibujo sigue por debajo de la pantalla y, al enfocar un botón, el navegador lo desplazaba.
  todo: { flex: 1, overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden', backgroundColor: papel.noche },
  quieta: { pointerEvents: 'none' },
  figura: { position: 'absolute' },
  invita: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'box-none' },
  pregunta: { paddingHorizontal: 24, paddingVertical: 12, borderTopLeftRadius: 20, borderTopRightRadius: 26, borderBottomLeftRadius: 27, borderBottomRightRadius: 19 },
  aviso: { position: 'absolute', left: 24, right: 24, fontSize: 16, lineHeight: 21, color: '#f3dfa8', pointerEvents: 'none' },
});
