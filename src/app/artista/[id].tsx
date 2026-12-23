import { Link, Redirect, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
  aniosDe,
  artistaPorId,
  biografiaDe,
  caraDe,
  fuentesDeArtista,
  movimientoDeTexto,
  obrasDeArtista,
  retratoDe,
} from '@/data/catalogo';
import { idDeGrupo } from '@/data/salas';
import type { Artista, Biografia, Relacion, TipoRelacion } from '@/data/tipos';
import { LineaDeVida } from '@/features/artista/linea-de-vida';
import { Escenario } from '@/features/ficha/escenario';
import { HojaFicha } from '@/features/ficha/hoja';
import { ObrasEnFila } from '@/features/ficha/obras-en-fila';
import { Apartado, Dato, ficha, Fuentes, SaberMas } from '@/features/ficha/partes';
import { Desplegable } from '@/ui/desplegable';
import { color, letra } from '@/ui/tema';

const GRUPOS: Record<TipoRelacion, string> = {
  maestro: 'Maestros',
  influencia: 'Influencias',
  contemporaneo: 'Contemporáneos',
  discipulo: 'Discípulos y colaboradores',
  influyo: 'Artistas a los que influyó',
};

function Creencias({ creencias }: { creencias: Biografia['creencias'] }) {
  const { consta, evidencias, obra } = creencias;
  return (
    <Desplegable titulo="Religión y creencias">
      <Text style={ficha.texto}>{consta}</Text>
      {evidencias.length > 0 ? (
        <>
          <Text style={estilos.rotulo}>En qué se basa</Text>
          {evidencias.map((e) => (
            <View key={e} style={estilos.prueba}>
              <View style={estilos.rombo} />
              <Text style={[ficha.texto, { flex: 1 }]}>{e}</Text>
            </View>
          ))}
        </>
      ) : (
        <Text style={ficha.texto}>Las fuentes consultadas no aportan ninguna prueba.</Text>
      )}
      {obra && (
        <>
          <Text style={estilos.rotulo}>En su obra</Text>
          <Text style={ficha.texto}>{obra}</Text>
        </>
      )}
    </Desplegable>
  );
}

function Relaciones({ lista, artista }: { lista: Relacion[]; artista: string }) {
  return (
    <Apartado titulo="Artistas relacionados">
      <View style={[ficha.enlaces, { marginTop: 4, marginBottom: 14 }]}>
        <Link href={{ pathname: '/relaciones/[id]', params: { id: artista } }} style={ficha.boton}>
          Verlos en un árbol
        </Link>
      </View>
      {(Object.keys(GRUPOS) as TipoRelacion[]).map((tipo) => {
        const grupo = lista.filter((r) => r.tipo === tipo);
        if (!grupo.length) return null;
        return (
          <View key={tipo} style={estilos.grupo}>
            <Text style={estilos.rotulo}>{GRUPOS[tipo]}</Text>
            {grupo.map((r) => (
              <View key={r.nombre} style={estilos.relacion}>
                {r.artista ? (
                  <Link href={{ pathname: '/artista/[id]', params: { id: r.artista } }} style={[estilos.nombre, estilos.enlazado]}>
                    {r.nombre}
                  </Link>
                ) : (
                  <Text style={estilos.nombre}>{r.nombre}</Text>
                )}
                <Text style={estilos.detalle}>{r.texto}</Text>
                {r.obra && (
                  <Link href={{ pathname: '/obra/[id]', params: { id: r.obra } }} style={[estilos.detalle, estilos.enlazado]}>
                    Ver su retrato
                  </Link>
                )}
              </View>
            ))}
          </View>
        );
      })}
    </Apartado>
  );
}

function Contenido({ artista }: { artista: Artista }) {
  const { nacimiento: n, fallecimiento: m } = artista;
  const bio = biografiaDe(artista.id);
  const retrato = retratoDe(artista);
  const obras = obrasDeArtista(artista.id);
  const movimiento = movimientoDeTexto(artista.movimiento);
  return (
    <>
      <Text style={ficha.titulo} accessibilityRole="header">
        {artista.nombre}
      </Text>
      <Text style={ficha.autor}>{aniosDe(artista)}</Text>
      <Text style={[ficha.texto, { marginTop: 14 }]}>{artista.resumen}</Text>

      <View style={ficha.datos}>
        {artista.nombre_completo !== artista.nombre && <Dato nombre="Nombre completo" valor={artista.nombre_completo ?? null} />}
        <Dato nombre="Nació" valor={`${n.lugar}, ${n.fecha ?? n.anio}`} />
        <Dato nombre="Murió" valor={`${m.lugar}, ${m.fecha ?? m.anio}`} />
        <Dato nombre="Nacionalidad" valor={artista.nacionalidad ?? null} />
        <Dato nombre="Profesión" valor={artista.profesion ?? null} />
        <Dato nombre="Época" valor={artista.periodo ?? null} />
        <Dato
          nombre="Movimiento"
          valor={artista.movimiento ?? null}
          enlace={movimiento && { pathname: '/grupo/[id]', params: { id: idDeGrupo('movimiento', movimiento.id) } }}
        />
      </View>
      {artista.nota && <Text style={ficha.nota}>{artista.nota}</Text>}

      <View style={ficha.papel}>
        <Text style={[ficha.subtitulo, { color: color.tinta }]} accessibilityRole="header">
          Por qué es importante
        </Text>
        <Text style={[ficha.texto, { color: color.tinta }]}>{artista.importancia}</Text>
      </View>

      {bio ? (
        <>
          <LineaDeVida hitos={bio.hitos} />
          <View style={estilos.bloques}>
            <Desplegable titulo="Vida y trayectoria" inicial>
              {bio.vida.map((p) => (
                <Text key={p} style={ficha.texto}>
                  {p}
                </Text>
              ))}
            </Desplegable>
            <Desplegable titulo="Formación e influencias">
              <Text style={ficha.texto}>{bio.formacion}</Text>
            </Desplegable>
            <Desplegable titulo="Evolución de su arte">
              <Text style={ficha.texto}>{bio.evolucion}</Text>
            </Desplegable>
            <Desplegable titulo="Su época">
              <Text style={ficha.texto}>{bio.epoca}</Text>
            </Desplegable>
            <Creencias creencias={bio.creencias} />
            <Desplegable titulo="Reconocimientos">
              <Text style={ficha.texto}>{bio.reconocimientos}</Text>
            </Desplegable>
            <Desplegable titulo="Legado">
              <Text style={ficha.texto}>{bio.legado}</Text>
              <Text style={estilos.rotulo}>Dónde ver su obra</Text>
              <Text style={ficha.texto}>{bio.donde}</Text>
            </Desplegable>
          </View>
        </>
      ) : (
        <Text style={[ficha.nota, { marginTop: 26 }]}>La biografía completa de este artista todavía no está escrita.</Text>
      )}

      <Apartado titulo="Sus obras">
        <ObrasEnFila obras={obras} />
      </Apartado>
      {bio && <Relaciones lista={bio.relaciones} artista={artista.id} />}
      {retrato ? (
        <>
          <Text style={[ficha.nota, { marginTop: 30, marginBottom: -14 }]}>
            Retrato: {retrato.titulo}, de {retrato.autor}, {retrato.fecha}. {retrato.museo}.{retrato.nota ? ` ${retrato.nota}` : ''}
          </Text>
          <SaberMas derechos={retrato.derechos} fichaMuseo={retrato.ficha_museo ?? null} fuentes={fuentesDeArtista(artista.id)} />
        </>
      ) : (
        <Apartado titulo="Para saber más">
          <Fuentes lista={fuentesDeArtista(artista.id)} />
        </Apartado>
      )}
    </>
  );
}

/** Ficha de un artista: lectura rápida arriba y, debajo, la biografía completa en bloques que se abren. */
export default function FichaArtista() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const artista = artistaPorId(id);
  if (!artista) return <Redirect href="/artistas" />;
  const retrato = retratoDe(artista);
  const cara = caraDe(artista);
  const pie = !retrato
    ? `${cara.titulo}, una de sus obras`
    : retrato.autor === artista.nombre && !retrato.nota
      ? `${retrato.titulo}, ${retrato.fecha}`
      : retrato.nota
        ? `Posible autorretrato, ${retrato.fecha}`
        : `Retrato por ${retrato.autor}, ${retrato.fecha}`;
  return (
    <HojaFicha titulo={artista.nombre} escenario={(hueco) => <Escenario pieza={cara} pie={pie} {...hueco} />}>
      <Contenido artista={artista} />
    </HojaFicha>
  );
}

const estilos = StyleSheet.create({
  bloques: { marginTop: 26, borderTopWidth: 1, borderTopColor: '#2b3c56' },
  rotulo: { fontFamily: letra.textoFuerte, fontSize: 15, lineHeight: 20, color: color.beige, marginTop: 6 },
  prueba: { flexDirection: 'row', gap: 12 },
  rombo: { width: 7, height: 7, marginTop: 10, marginLeft: 3, backgroundColor: color.oro, transform: [{ rotate: '45deg' }] },
  grupo: { marginBottom: 14 },
  relacion: { paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#2b3c56' },
  nombre: { alignSelf: 'flex-start', fontFamily: letra.titulo, fontSize: 21, lineHeight: 26, color: color.marfil },
  enlazado: { color: color.oroClaro, textDecorationLine: 'underline', textDecorationColor: color.oro },
  detalle: { fontFamily: letra.texto, fontSize: 15, lineHeight: 21, color: color.beige, marginTop: 2 },
});
