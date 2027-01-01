import { Link, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { obraPorId, piezaDeObra, SALAS } from '@/data/catalogo';
import { artistasDeEstilo, estiloPorId, estilosDeSala } from '@/data/estilos';
import type { Estilo } from '@/data/tipos';
import { Escenario } from '@/features/ficha/escenario';
import { HojaFicha } from '@/features/ficha/hoja';
import { Apartado, ficha, enlaceWeb } from '@/features/ficha/partes';
import { enCartela } from '@/features/sala/medidas';
import { Boton } from '@/ui/boton';
import { Cuadro } from '@/ui/cuadro';
import { Placa } from '@/ui/placa';
import { color, letra } from '@/ui/tema';

const aEstilo = (id: string) => ({ pathname: '/estilo/[id]', params: { id } }) as const;

/** Una idea con su nombre delante: las claves para reconocerlo y los caminos que hay dentro. */
function Puntos({ lista }: { lista: { titulo: string; texto: string }[] }) {
  return lista.map((p) => (
    <View key={p.titulo} style={estilos.punto}>
      <Text style={estilos.puntoTitulo}>{p.titulo}</Text>
      <Text style={ficha.texto}>{p.texto}</Text>
    </View>
  ));
}

/** Lo que había antes o lo que vino después, con la puerta a su explicación. */
function Paso({ titulo, texto, estilo }: { titulo: string; texto: string; estilo?: string }) {
  const otro = estilo && estiloPorId(estilo);
  return (
    <Apartado titulo={titulo}>
      <Text style={ficha.texto}>{texto}</Text>
      {otro && (
        <View style={ficha.enlaces}>
          <Link href={aEstilo(otro.id)} style={ficha.boton}>
            Conocer: {otro.nombre}
          </Link>
        </View>
      )}
    </Apartado>
  );
}

function Contenido({ estilo: e }: { estilo: Estilo }) {
  const router = useRouter();
  const hermanos = estilosDeSala(e.sala);
  const sala = SALAS.find((s) => s.id === e.sala);
  const aLaSala = () => router.push({ pathname: '/sala/[categoria]', params: { categoria: e.sala } });
  const curiosa = e.curiosidad.obra ? obraPorId(e.curiosidad.obra) : undefined;
  return (
    <>
      {hermanos.length > 1 && (
        <View style={estilos.hermanos}>
          {hermanos.map((h) => (
            <Link key={h.id} href={aEstilo(h.id)} replace style={[estilos.hermano, h.id === e.id && estilos.elegido]} aria-current={h.id === e.id ? 'page' : undefined}>
              {h.nombre}
            </Link>
          ))}
        </View>
      )}
      <Placa style={ficha.placa} dentro={ficha.placaDentro}>
        <Text style={[ficha.titulo, e.nombre.length > 16 && estilos.largo]} accessibilityRole="header">
          {e.nombre}
        </Text>
        <Text style={estilos.cuando}>{e.cuando}</Text>
        <Text style={ficha.linea}>{e.donde}</Text>
      </Placa>
      <Text style={[ficha.grande, { marginTop: 30 }]}>{e.resumen}</Text>
      <View style={[ficha.enlaces, { marginTop: 22 }]}>
        <Boton texto="Entrar en la sala" principal alPulsar={aLaSala} />
      </View>

      <Apartado titulo="Por qué se llama así">
        <Text style={ficha.texto}>{e.origen}</Text>
      </Apartado>
      <Apartado titulo="El mundo de entonces">
        <Text style={ficha.texto}>{e.mundo}</Text>
      </Apartado>
      <Apartado titulo="Cómo reconocerlo" destacado>
        <Puntos lista={e.claves} />
      </Apartado>
      <Apartado titulo="Míralo en estas obras">
        <View style={estilos.obras}>
          {e.ver.map(({ obra, mira }) => {
            const o = obraPorId(obra);
            return (
              o && (
                <Link key={obra} href={{ pathname: '/obra/[id]', params: { id: obra } }} asChild>
                  <Pressable style={estilos.obra}>
                    <View style={estilos.hueco}>
                      <Cuadro pieza={piezaDeObra(o)} ancho={232} alto={190} grosor={14} />
                    </View>
                    <Text style={estilos.obraTitulo}>{enCartela(o)}</Text>
                    <Text style={estilos.mira}>{mira}</Text>
                  </Pressable>
                </Link>
              )
            );
          })}
        </View>
      </Apartado>
      <Apartado titulo="Cómo se hacía">
        <Text style={ficha.texto}>{e.tecnica}</Text>
      </Apartado>
      <Apartado titulo="Qué se pintaba">
        <Text style={ficha.texto}>{e.temas}</Text>
      </Apartado>
      <Apartado titulo="Los caminos que hay dentro">
        <Puntos lista={e.dentro.map((p) => ({ titulo: p.nombre, texto: p.texto }))} />
      </Apartado>
      <Apartado titulo="Sus artistas en la colección">
        <View style={estilos.nombres}>
          {artistasDeEstilo(e).map((a) => (
            <Link key={a.id} href={{ pathname: '/artista/[id]', params: { id: a.id } }} style={estilos.nombre}>
              {a.nombre}
            </Link>
          ))}
        </View>
      </Apartado>
      <Paso titulo="Qué había antes" {...e.antes} />
      <Paso titulo="Qué vino después" {...e.despues} />
      <Apartado titulo="Dato curioso">
        <Text style={ficha.texto}>{e.curiosidad.texto}</Text>
        {curiosa && (
          <View style={ficha.enlaces}>
            <Link href={{ pathname: '/obra/[id]', params: { id: curiosa.id } }} style={ficha.boton}>
              Ver {enCartela(curiosa)}
            </Link>
          </View>
        )}
      </Apartado>
      <Apartado titulo="Dónde verlo">
        <Text style={ficha.texto}>{e.donde_ver}</Text>
      </Apartado>
      <View style={[ficha.enlaces, { marginTop: 40 }]}>
        <Boton texto={`Entrar en ${sala?.nombre ?? 'la sala'}`} principal alPulsar={aLaSala} />
      </View>
      <Apartado titulo="Para saber más">
        {e.fuentes.map((f) => (
          <Link key={f.url} href={enlaceWeb(f.url)} target="_blank" style={ficha.fuente}>
            {f.nombre}
          </Link>
        ))}
        <View style={ficha.enlaces}>
          <Link href="/estilos" style={ficha.boton}>
            Ver todos los movimientos
          </Link>
        </View>
      </Apartado>
    </>
  );
}

/** La explicación de un movimiento. Se llega tocando el nombre de su sala en el inicio, desde el menú o desde la ficha de una obra. */
export default function PaginaEstilo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const estilo = estiloPorId(id);
  const preside = estilo && obraPorId(estilo.ver[0].obra);
  if (!estilo || !preside) return <Redirect href="/estilos" />;
  return (
    <HojaFicha key={id} titulo={estilo.nombre} parte={0.52} escenario={(hueco) => <Escenario pieza={piezaDeObra(preside)} {...hueco} />}>
      <Contenido estilo={estilo} />
    </HojaFicha>
  );
}

const estilos = StyleSheet.create({
  largo: { fontSize: 34, lineHeight: 36 },
  cuando: { fontFamily: letra.titulo, fontSize: 21, lineHeight: 27, letterSpacing: -0.2, color: color.oroClaro, marginTop: 8, marginBottom: 4, textAlign: 'center' },
  hermanos: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 26, marginBottom: 14 },
  hermano: { fontFamily: letra.textoFuerte, fontSize: 17, lineHeight: 22, paddingVertical: 11, color: color.bruma, textAlign: 'center' },
  elegido: { color: color.luz, borderBottomWidth: 2, borderColor: color.oro },
  punto: { marginTop: 14 },
  puntoTitulo: { fontFamily: letra.textoFuerte, fontSize: 18, lineHeight: 25, color: color.luz, textAlign: 'center' },
  obras: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 30, rowGap: 30, marginTop: 14 },
  obra: { width: 246, alignItems: 'center' },
  hueco: { height: 190, justifyContent: 'flex-end' },
  obraTitulo: { fontFamily: letra.titulo, fontSize: 19, lineHeight: 23, letterSpacing: -0.3, color: color.cal, marginTop: 12, textAlign: 'center' },
  mira: { fontFamily: letra.texto, fontSize: 17, lineHeight: 24, color: '#cdd7e4', marginTop: 4, textAlign: 'center' },
  nombres: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 22 },
  nombre: { fontFamily: letra.texto, fontSize: 18, lineHeight: 24, paddingVertical: 10, color: color.cal, textDecorationLine: 'underline', textAlign: 'center' },
});
