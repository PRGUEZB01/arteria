import { Link, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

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
import { anotarVisita, useEnMiColeccion } from '@/data/guardado';
import { idDeGrupo } from '@/data/salas';
import type { ObraCompleta } from '@/data/tipos';
import { BotonContemplar } from '@/features/contemplar/boton-contemplar';
import { Escenario } from '@/features/ficha/escenario';
import { HojaFicha } from '@/features/ficha/hoja';
import { ObrasEnFila } from '@/features/ficha/obras-en-fila';
import { Apartado, Dato, ficha, Fuentes, OrigenImagen } from '@/features/ficha/partes';
import { Corazon } from '@/features/personal/corazon';
import { Boton } from '@/ui/boton';
import { IconoColeccion, IconoCompartir, IconoHecho } from '@/ui/iconos';
import { color, letra, mayuscula } from '@/ui/tema';

const DATO = { fecha: 'fecha', tecnica: 'técnica', dimensiones: 'dimensiones' } as const;
const enumerar = (partes: string[]) => (partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`);

function Acciones({ obra }: { obra: ObraCompleta }) {
  const router = useRouter();
  const guardada = useEnMiColeccion(obra.id);
  return (
    <View style={[ficha.enlaces, { marginTop: 18 }]}>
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

function Contenido({ obra }: { obra: ObraCompleta }) {
  const textos = fichaDe(obra.id);
  const { artista } = obra;
  const autor = obra.atribucion ?? artista.nombre;
  const cercanas = relacionadasCon(obra);
  const otras = obrasDeArtista(artista.id).filter((o) => o.id !== obra.id);
  // El número de inventario se guarda para comprobar los datos, pero no se enseña.
  const sin = (obra.sin_contrastar ?? []).filter((s) => s !== 'inventario');
  const museo = museoDe(obra);
  const movimiento = movimientoDe(obra);
  const siglo = sigloDe(obra);
  const grupo = (campo: Campo, valor: string) => ({ pathname: '/grupo/[id]', params: { id: idDeGrupo(campo, valor) } }) as const;
  const irAlArtista = { pathname: '/artista/[id]', params: { id: artista.id } } as const;
  return (
    <>
      <Text style={ficha.titulo} accessibilityRole="header">
        {obra.titulo}
      </Text>
      <Link href={irAlArtista} style={[ficha.autor, estilos.autor]}>
        {autor}
      </Link>
      <Acciones obra={obra} />

      <View style={ficha.datos}>
        <Dato nombre="Fecha" valor={obra.fecha && mayuscula(obra.fecha)} nota={sin.includes('fecha')} />
        <Dato nombre="Técnica" valor={obra.tecnica} nota={sin.includes('tecnica')} />
        <Dato nombre="Dimensiones" valor={obra.dimensiones && mayuscula(obra.dimensiones)} nota={sin.includes('dimensiones')} />
        <Dato nombre="Movimiento" valor={textos?.movimiento ?? null} enlace={movimiento && grupo('movimiento', movimiento.id)} />
        <Dato nombre="Época" valor={siglo && `Siglo ${siglo}`} enlace={siglo ? grupo('siglo', siglo) : null} />
        <Dato nombre="Museo" valor={obra.museo} enlace={museo && grupo('museo', museo.id)} />
      </View>
      {sin.length > 0 && (
        <Text style={ficha.nota}>* Dato de Wikidata, sin comprobar todavía en el museo: {enumerar(sin.map((s) => DATO[s]))}.</Text>
      )}

      {textos && (
        <>
          <Apartado titulo="Qué representa">
            <Text style={ficha.texto}>{textos.descripcion}</Text>
          </Apartado>
          <Apartado titulo="Contexto histórico">
            <Text style={ficha.texto}>{textos.contexto}</Text>
          </Apartado>
          <Apartado titulo="Dato curioso">
            <Text style={ficha.texto}>{textos.curiosidad}</Text>
          </Apartado>
          <View style={ficha.papel}>
            <Text style={[ficha.subtitulo, { color: color.tinta }]} accessibilityRole="header">
              Interpretación artística
            </Text>
            <Text style={[ficha.texto, { color: color.tinta }]}>{textos.interpretacion}</Text>
            <Text style={ficha.papelAviso}>Es una lectura de especialistas, no un dato comprobable.</Text>
          </View>
        </>
      )}

      <Apartado titulo={artista.nombre}>
        <Text style={ficha.texto}>{artista.resumen}</Text>
        <View style={ficha.enlaces}>
          <Link href={irAlArtista} asChild>
            <Pressable accessibilityRole="link" style={estilos.conocer}>
              <Text style={estilos.conocerTexto}>Conocer al artista</Text>
            </Pressable>
          </Link>
          <Link href={{ pathname: '/relaciones/[id]', params: { id: artista.id } }} style={ficha.boton}>
            Ver sus relaciones
          </Link>
        </View>
        {otras.length > 0 && <ObrasEnFila obras={otras} />}
      </Apartado>
      <Apartado titulo="Sigue por aquí">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <ObrasEnFila obras={cercanas.map((c) => c.obra)} motivos={cercanas.map((c) => c.motivo)} seguidas />
        </ScrollView>
      </Apartado>

      <OrigenImagen titulo="Origen de la imagen" derechos={obra.derechos} autor={autor} museo={obra.museo} fichaMuseo={obra.ficha_museo} />
      <Fuentes lista={fuentesDe(obra.id)} />
    </>
  );
}

/** Ficha completa: la obra arriba y, al deslizar, la hoja con todo lo que se sabe de ella. */
export default function FichaObra() {
  const { id } = useLocalSearchParams<{ id: string }>();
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
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Corazon obra={obra} redondo />
          <BotonContemplar obra={obra.id} sala="todas" />
        </View>
      }>
      <Contenido obra={obra} />
    </HojaFicha>
  );
}

const estilos = StyleSheet.create({
  autor: { alignSelf: 'flex-start', textDecorationLine: 'underline', textDecorationColor: color.oro },
  conocer: { backgroundColor: color.oro, paddingHorizontal: 16, paddingVertical: 12 },
  conocerTexto: { fontFamily: letra.textoFuerte, fontSize: 15, lineHeight: 20, color: color.tinta },
});
