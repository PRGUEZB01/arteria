import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { compositorDe, compositores, type Pieza, piezaPorId, piezasDe, reloj, tramo } from '@/data/musica';
import { Barra } from '@/features/musica/barra';
import { alternar, irA, saltar, tocar, tocarAlAzar, useMusica } from '@/features/musica/reproductor';
import { BotonRedondo } from '@/ui/boton-redondo';
import { EnlaceWeb } from '@/ui/enlace-web';
import { Filtro } from '@/ui/filtro';
import { IconoAleatorio, IconoPausa, IconoPiezaAnterior, IconoPiezaSiguiente, IconoReproducir } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';
import { Ventana } from '@/ui/ventana';

/** Lo que está puesto: por dónde va y los mandos. */
function Sonando({ pieza }: { pieza: Pieza }) {
  const suena = useMusica((m) => m.suena);
  const cargando = useMusica((m) => m.cargando);
  const segundo = useMusica((m) => m.segundo);
  const { desde, hasta } = tramo(pieza);
  const parte = pieza.partes?.findLast((p) => p.segundo <= segundo);
  return (
    <View style={estilos.sonando}>
      <View accessibilityLiveRegion="polite">
        <Text style={estilos.autor}>{compositorDe(pieza).nombre}</Text>
        <Text style={estilos.obra}>{pieza.obra}</Text>
        <Text style={estilos.parte}>{parte?.nombre ?? pieza.parte}</Text>
        <Text style={estilos.interprete}>{cargando && suena ? 'Cargando…' : pieza.interprete}</Text>
      </View>
      <Barra segundo={segundo - desde} total={hasta - desde} alMover={(s) => irA(desde + s)} />
      <View style={estilos.mandos}>
        <BotonRedondo etiqueta="Pieza anterior" alPulsar={() => saltar(-1)}>
          <IconoPiezaAnterior tinta={color.cal} />
        </BotonRedondo>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={suena ? 'Pausar' : 'Reproducir'}
          onPress={alternar}
          style={({ pressed }) => [estilos.principal, pressed && { opacity: 0.8 }]}>
          {suena ? <IconoPausa tinta={color.tinta} medida={30} /> : <IconoReproducir tinta={color.tinta} medida={30} />}
        </Pressable>
        <BotonRedondo etiqueta="Pieza siguiente" alPulsar={() => saltar(1)}>
          <IconoPiezaSiguiente tinta={color.cal} />
        </BotonRedondo>
      </View>
      {pieza.partes && (
        <View style={estilos.fila}>
          {pieza.partes.map((p) => (
            <Filtro key={p.nombre} texto={p.nombre} activo={p === parte} alPulsar={() => irA(p.segundo)} />
          ))}
        </View>
      )}
    </View>
  );
}

function Fila({ pieza }: { pieza: Pieza }) {
  const puesta = useMusica((m) => m.pieza === pieza.id);
  const suena = useMusica((m) => m.suena) && puesta;
  const { desde, hasta } = tramo(pieza);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: puesta }}
      accessibilityLabel={`${pieza.obra} ${pieza.parte} ${pieza.interprete} ${reloj(hasta - desde)}. ${suena ? 'Pausar' : 'Reproducir'}`}
      onPress={() => (puesta ? alternar() : tocar(pieza.id))}
      style={({ pressed }) => [estilos.pieza, pressed && { opacity: 0.75 }]}>
      {suena ? <IconoPausa tinta={color.luz} medida={24} /> : <IconoReproducir tinta={puesta ? color.luz : color.cal} medida={24} />}
      <View style={{ flex: 1 }}>
        <Text style={[estilos.filaObra, puesta && { color: color.luz }]}>{pieza.obra}</Text>
        <Text style={estilos.filaParte}>{pieza.parte}</Text>
        <Text style={estilos.interprete}>{pieza.interprete}</Text>
      </View>
      <Text style={estilos.duracion}>{reloj(hasta - desde)}</Text>
    </Pressable>
  );
}

/** Lo primero de la ventana: un toque y suena todo, sin tener que elegir. */
function Aleatorio() {
  const activo = useMusica((m) => m.aleatorio);
  const suena = useMusica((m) => m.suena) && activo;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}
      accessibilityLabel={suena ? 'Aleatorio, sonando. Pausar' : 'Aleatorio. Suenan todas seguidas, sin parar'}
      onPress={activo ? alternar : tocarAlAzar}
      style={({ pressed }) => [estilos.azar, activo && estilos.azarPuesto, pressed && { opacity: 0.8 }]}>
      <View style={estilos.azarTitulo}>
        {suena ? <IconoPausa tinta={color.luz} medida={26} /> : <IconoAleatorio tinta={activo ? color.luz : color.tinta} medida={26} />}
        <Text style={[estilos.azarTexto, activo && { color: color.luz }]}>Aleatorio</Text>
      </View>
      <Text style={[estilos.azarDetalle, activo && { color: color.bruma }]}>Suenan todas seguidas, sin parar</Text>
    </Pressable>
  );
}

/** Lo que se abre al tocar el altavoz de la sala. */
export default function Musica() {
  const pieza = piezaPorId(useMusica((m) => m.pieza));
  const [elegido, setElegido] = useState(pieza?.compositor ?? compositores[0].id);
  const compositor = compositores.find((c) => c.id === elegido)!;
  return (
    <Ventana titulo="Música para la visita" detalle="Seguirá sonando mientras recorres las salas.">
      <Aleatorio />
      {pieza && <Sonando pieza={pieza} />}
      <View style={estilos.fila}>
        {compositores.map((c) => (
          <Filtro key={c.id} texto={c.corto} activo={c.id === elegido} alPulsar={() => setElegido(c.id)} />
        ))}
      </View>
      <View>
        <Text style={estilos.compositor} accessibilityRole="header">
          {compositor.nombre}
        </Text>
        <Text style={estilos.interprete}>
          {compositor.nacimiento}-{compositor.fallecimiento}
        </Text>
      </View>
      <View>
        {piezasDe(elegido).map((p) => (
          <Fila key={p.id} pieza={p} />
        ))}
      </View>
      {compositor.enlace && (
        <View style={{ alignItems: 'center', gap: 8 }}>
          <EnlaceWeb url={compositor.enlace.url} texto={compositor.enlace.texto} boton />
          <Text style={estilos.credito}>{compositor.enlace.detalle}</Text>
        </View>
      )}
    </Ventana>
  );
}

const estilos = StyleSheet.create({
  azar: { alignItems: 'center', justifyContent: 'center', minHeight: 72, paddingVertical: 11, paddingHorizontal: 18, backgroundColor: color.cal, borderWidth: 1, borderColor: color.cal },
  azarPuesto: { backgroundColor: 'transparent', borderColor: color.luz },
  azarTitulo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  azarTexto: { fontFamily: letra.titulo, fontSize: 25, lineHeight: 29, letterSpacing: -0.5, color: color.tinta },
  azarDetalle: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: '#3a475b', textAlign: 'center' },
  sonando: { gap: 10, marginTop: 6, marginBottom: 14 },
  autor: { fontFamily: letra.texto, fontSize: 16, lineHeight: 21, color: color.bruma, textAlign: 'center' },
  obra: { fontFamily: letra.titulo, fontSize: 28, lineHeight: 31, letterSpacing: -0.6, color: color.cal, marginTop: 2, textAlign: 'center' },
  parte: { fontFamily: letra.texto, fontSize: 18, lineHeight: 25, color: color.cal, marginTop: 2, textAlign: 'center' },
  interprete: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.bruma, textAlign: 'center' },
  mandos: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 26 },
  principal: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: color.cal },
  fila: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 22, rowGap: 2 },
  compositor: { fontFamily: letra.titulo, fontSize: 25, lineHeight: 29, letterSpacing: -0.5, color: color.cal, textAlign: 'center' },
  pieza: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, paddingVertical: 9 },
  filaObra: { fontFamily: letra.titulo, fontSize: 18, lineHeight: 22, letterSpacing: -0.2, color: color.cal, textAlign: 'center' },
  filaParte: { fontFamily: letra.texto, fontSize: 16, lineHeight: 21, color: color.bruma, textAlign: 'center' },
  duracion: { minWidth: 34, fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: color.bruma, textAlign: 'center' },
  credito: { fontFamily: letra.texto, fontSize: 15, lineHeight: 21, color: color.bruma, textAlign: 'center' },
});
