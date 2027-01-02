import { Link, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  type Campo,
  fichaDe,
  fuentesDe,
  movimientoDe,
  museoDe,
  obraPorId,
  obrasDeArtista,
  piezaDeObra,
  relacionadasCon,
  sigloDe,
} from '@/data/catalogo';
import { estiloDeObra } from '@/data/estilos';
import { anotarVisita, useEnMiColeccion } from '@/data/guardado';
import { idDeGrupo } from '@/data/salas';
import type { ObraCompleta } from '@/data/tipos';
import { BotonContemplar } from '@/features/contemplar/boton-contemplar';
import { Escenario } from '@/features/ficha/escenario';
import { bultoDe, modeloDe } from '@/features/escultura/modelos';
import { HojaFicha } from '@/features/ficha/hoja';
import { ObrasEnFila } from '@/features/ficha/obras-en-fila';
import { Apartado, ficha, SaberMas } from '@/features/ficha/partes';
import { Corazon } from '@/features/personal/corazon';
import { Boton } from '@/ui/boton';
import { Icono3D, IconoColeccion, IconoCompartir, IconoHecho } from '@/ui/iconos';
import { Placa } from '@/ui/placa';
import { color, mayuscula } from '@/ui/tema';

const DATO = { fecha: 'fecha', tecnica: 'técnica' } as const;
const enumerar = (partes: string[]) => (partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`);

function Acciones({ obra }: { obra: ObraCompleta }) {
  const router = useRouter();
  const guardada = useEnMiColeccion(obra.id);
  const tiene3D = !!(bultoDe(obra.id) || modeloDe(obra.id));
  return (
    <View style={[ficha.enlaces, { marginTop: 16 }]}>
      {tiene3D && (
        <View style={estilos.en3D}>
          <Boton texto="Ver en 3D" icono={Icono3D} principal alPulsar={() => router.push({ pathname: '/en-3d/[id]', params: { id: obra.id } })} />
        </View>
      )}
      <Boton
        texto={guardada ? 'En mi colección' : 'Añadir a mi colección'}
        icono={guardada ? IconoHecho : IconoColeccion}
        alPulsar={() => router.push({ pathname: '/guardar/[obra]', params: { obra: obra.id } })}
      />
      <Boton
        texto="Compartir"
        icono={IconoCompartir}
        alPulsar={() => router.push({ pathname: '/compartir/[obra]', params: { obra: obra.id } })}
      />
    </View>
  );
}

function Contenido({ obra, busqueda }: { obra: ObraCompleta; busqueda: boolean }) {
  const textos = fichaDe(obra.id);
  const { artista } = obra;
  const autor = obra.atribucion ?? artista.nombre;
  const cercanas = busqueda ? relacionadasCon(obra) : [];
  const otras = obrasDeArtista(artista.id).filter((o) => o.id !== obra.id);
  // El número de inventario y las medidas se guardan para comprobar los datos, pero no se enseñan.
  const sin = (obra.sin_contrastar ?? []).filter((s) => s === 'fecha' || s === 'tecnica');
  const museo = museoDe(obra);
  const movimiento = movimientoDe(obra);
  const siglo = sigloDe(obra);
  const estilo = estiloDeObra(obra);
  const grupo = (campo: Campo, valor: string) => ({ pathname: '/grupo/[id]', params: { id: idDeGrupo(campo, valor) } }) as const;
  const irAlArtista = { pathname: '/artista/[id]', params: { id: artista.id } } as const;
  return (
    <>
      <Placa style={ficha.placa} dentro={ficha.placaDentro}>
        <Text style={ficha.titulo} accessibilityRole="header">
          {obra.titulo}
        </Text>
        <Link href={irAlArtista} style={[ficha.autor, estilos.autor]}>
          {autor}
        </Link>
        <View style={{ marginTop: 10 }}>
          {obra.fecha && (
            <Text style={ficha.linea}>
              {mayuscula(obra.fecha)}
              {sin.includes('fecha') && ' *'}
            </Text>
          )}
          {obra.tecnica && (
            <Text style={ficha.linea}>
              {obra.tecnica}
              {sin.includes('tecnica') && ' *'}
            </Text>
          )}
          {museo ? (
            <Link href={grupo('museo', museo.id)} style={[ficha.linea, estilos.enlace]}>
              {obra.museo}
            </Link>
          ) : (
            <Text style={ficha.linea}>{obra.museo}</Text>
          )}
        </View>
      </Placa>
      <Acciones obra={obra} />
      {sin.length > 0 && (
        <Text style={ficha.nota}>* Dato de Wikidata, sin comprobar todavía en el museo: {enumerar(sin.map((s) => DATO[s]))}.</Text>
      )}

      {textos && (
        <>
          <Text style={[ficha.grande, { marginTop: 34 }]}>{textos.descripcion}</Text>
          {textos.destacable && (
            <Apartado titulo="Lo destacable">
              <Text style={ficha.texto}>{textos.destacable}</Text>
            </Apartado>
          )}
          <Apartado titulo="Contexto histórico">
            <Text style={ficha.texto}>{textos.contexto}</Text>
          </Apartado>
          <Apartado titulo="Dato curioso">
            <Text style={ficha.texto}>{textos.curiosidad}</Text>
          </Apartado>
          <Apartado titulo="Interpretación artística">
            <Text style={[ficha.nota, { marginTop: -4, marginBottom: 8 }]}>
              Este apartado lo ha escrito una inteligencia artificial. Es una forma de leer la obra, no un dato comprobable.
            </Text>
            <Text style={ficha.texto}>{textos.interpretacion}</Text>
          </Apartado>
        </>
      )}

      {estilo && (
        <Apartado titulo={estilo.nombre}>
          <Text style={ficha.texto}>{estilo.resumen}</Text>
          <View style={ficha.enlaces}>
            <Link href={{ pathname: '/estilo/[id]', params: { id: estilo.id } }} style={ficha.boton}>
              Conocer este movimiento
            </Link>
          </View>
        </Apartado>
      )}

      {busqueda && (movimiento || siglo) && (
        <Apartado titulo="Más obras como esta">
          <View style={[ficha.enlaces, { marginTop: 0 }]}>
            {movimiento && (
              <Link href={grupo('movimiento', movimiento.id)} style={ficha.boton}>
                {movimiento.nombre}
              </Link>
            )}
            {siglo && (
              <Link href={grupo('siglo', siglo)} style={ficha.boton}>
                Siglo {siglo}
              </Link>
            )}
          </View>
        </Apartado>
      )}

      <Apartado titulo={artista.nombre}>
        <Text style={ficha.texto}>{artista.resumen}</Text>
        <View style={ficha.enlaces}>
          <Link href={irAlArtista} style={ficha.boton}>
            Conocer al artista
          </Link>
          <Link href={{ pathname: '/relaciones/[id]', params: { id: artista.id } }} style={ficha.boton}>
            Ver sus relaciones
          </Link>
        </View>
        {otras.length > 0 && <ObrasEnFila obras={otras} busqueda={busqueda} />}
      </Apartado>
      {busqueda && (
        <Apartado titulo="Sigue por aquí">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ficha.seguidas}>
            <ObrasEnFila obras={cercanas.map((c) => c.obra)} motivos={cercanas.map((c) => c.motivo)} seguidas busqueda />
          </ScrollView>
        </Apartado>
      )}

      <SaberMas derechos={obra.derechos} fichaMuseo={obra.ficha_museo} fuentes={fuentesDe(obra.id)} />
    </>
  );
}

/**
 * Ficha completa: la obra arriba y, al deslizar, la hoja con todo lo que se sabe de ella. Las propuestas para seguir
 * («Más obras como esta» y «Sigue por aquí») solo salen si se viene de buscar obras; desde una sala, no.
 */
export default function FichaObra() {
  const { id, desde } = useLocalSearchParams<{ id: string; desde?: string }>();
  const obra = obraPorId(id);
  useEffect(() => {
    if (obra) anotarVisita(obra.id);
  }, [obra]);
  if (!obra) return <Redirect href="/explorar" />;
  return (
    <HojaFicha
      titulo={obra.titulo}
      escenario={(hueco) => <Escenario pieza={piezaDeObra(obra)} {...hueco} />}
      derecha={
        <View style={{ flexDirection: 'row' }}>
          <Corazon obra={obra} redondo />
          <BotonContemplar obra={obra.id} sala="todas" />
        </View>
      }>
      <Contenido obra={obra} busqueda={desde === 'busqueda'} />
    </HojaFicha>
  );
}

const estilos = StyleSheet.create({
  en3D: { width: '100%', alignItems: 'center', marginBottom: 4 },
  autor: { alignSelf: 'center', textDecorationLine: 'underline', textDecorationColor: color.bruma },
  enlace: { alignSelf: 'center', textDecorationLine: 'underline' },
});
