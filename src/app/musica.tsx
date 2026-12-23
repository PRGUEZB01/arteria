import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { compositorDe, compositores, type Pieza, piezaPorId, piezasDe, reloj, tramo } from '@/data/musica';
import { Barra } from '@/features/musica/barra';
import { CreditoPieza } from '@/features/musica/credito-pieza';
import { alternar, irA, saltar, tocar, useMusica } from '@/features/musica/reproductor';
import { BotonRedondo } from '@/ui/boton-redondo';
import { Desplegable } from '@/ui/desplegable';
import { EnlaceWeb } from '@/ui/enlace-web';
import { Filtro } from '@/ui/filtro';
import { IconoPausa, IconoPiezaAnterior, IconoPiezaSiguiente, IconoReproducir } from '@/ui/iconos';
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
          <IconoPiezaAnterior tinta={color.oroClaro} />
        </BotonRedondo>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={suena ? 'Pausar' : 'Reproducir'}
          onPress={alternar}
          style={({ pressed }) => [estilos.principal, pressed && { opacity: 0.8 }]}>
          {suena ? <IconoPausa tinta={color.tinta} medida={30} /> : <IconoReproducir tinta={color.tinta} medida={30} />}
        </Pressable>
        <BotonRedondo etiqueta="Pieza siguiente" alPulsar={() => saltar(1)}>
          <IconoPiezaSiguiente tinta={color.oroClaro} />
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
      accessibilityLabel={`${pieza.obra} ${pieza.parte} ${reloj(hasta - desde)}. ${suena ? 'Pausar' : 'Reproducir'}`}
      onPress={() => (puesta ? alternar() : tocar(pieza.id))}
      style={({ pressed }) => [estilos.pieza, puesta && estilos.puesta, pressed && { opacity: 0.75 }]}>
      {suena ? <IconoPausa tinta={color.oroClaro} medida={22} /> : <IconoReproducir tinta={color.oro} medida={22} />}
      <View style={{ flex: 1 }}>
        <Text style={estilos.filaObra}>{pieza.obra}</Text>
        <Text style={estilos.filaParte}>{pieza.parte}</Text>
      </View>
      <Text style={estilos.duracion}>{reloj(hasta - desde)}</Text>
    </Pressable>
  );
}

/** Lo que se abre al tocar el altavoz de la sala. */
export default function Musica() {
  const pieza = piezaPorId(useMusica((m) => m.pieza));
  const [elegido, setElegido] = useState(pieza?.compositor ?? compositores[0].id);
  const compositor = compositores.find((c) => c.id === elegido)!;
  return (
    <Ventana titulo="Música para la visita" detalle={pieza ? undefined : 'Elige una pieza. Seguirá sonando mientras recorres las salas.'}>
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
      <View style={{ gap: 8 }}>
        {piezasDe(elegido).map((p) => (
          <Fila key={p.id} pieza={p} />
        ))}
      </View>
      {compositor.enlace && (
        <View style={{ gap: 8 }}>
          <EnlaceWeb url={compositor.enlace.url} texto={compositor.enlace.texto} boton />
          <Text style={estilos.credito}>{compositor.enlace.detalle}</Text>
        </View>
      )}
      <Desplegable key={elegido} titulo="Quién toca y con qué licencia">
        {piezasDe(elegido).map((p) => (
          <CreditoPieza key={p.id} pieza={p} />
        ))}
      </Desplegable>
    </Ventana>
  );
}

const estilos = StyleSheet.create({
  sonando: { gap: 10, padding: 14, backgroundColor: '#16273f', borderWidth: 1, borderColor: color.oroOscuro },
  autor: { fontFamily: letra.texto, fontSize: 14, lineHeight: 18, color: color.beige },
  obra: { fontFamily: letra.titulo, fontSize: 23, lineHeight: 26, color: color.oroClaro },
  parte: { fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 22, color: color.marfil },
  interprete: { fontFamily: letra.texto, fontSize: 14, lineHeight: 19, color: color.beige },
  mandos: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22 },
  principal: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: color.oroClaro },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  compositor: { fontFamily: letra.titulo, fontSize: 24, lineHeight: 28, color: color.oroClaro },
  pieza: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    minHeight: 58,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#2b3c56',
  },
  puesta: { borderColor: color.oro, backgroundColor: '#2c2417' },
  filaObra: { fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 21, color: color.marfil },
  filaParte: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.beige },
  duracion: { fontFamily: letra.texto, fontSize: 14, lineHeight: 18, color: color.beige },
  credito: { fontFamily: letra.texto, fontSize: 14, lineHeight: 20, color: color.beige },
});
