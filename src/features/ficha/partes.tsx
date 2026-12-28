import { type Href, Link } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Fuente, RegistroImagen } from '@/data/tipos';
import { color, letra } from '@/ui/tema';

export const enlaceWeb = (url: string) => url as `https://${string}`;

interface PropsDato {
  nombre: string;
  valor: string | null;
  nota?: boolean;
  /** Pantalla con las demás obras que comparten este dato. */
  enlace?: Href | null;
}

export function Dato({ nombre, valor, nota, enlace }: PropsDato) {
  return (
    <View style={ficha.dato}>
      <Text style={ficha.datoNombre}>{nombre}</Text>
      {enlace && valor ? (
        <Link href={enlace} style={[ficha.datoValor, ficha.subrayado]}>
          {valor}
        </Link>
      ) : (
        <Text style={ficha.datoValor}>
          {valor ?? 'Sin dato'}
          {nota && valor ? ' *' : ''}
        </Text>
      )}
    </View>
  );
}

export function Apartado({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={ficha.apartado}>
      <Text style={ficha.subtitulo} accessibilityRole="header">
        {titulo}
      </Text>
      {children}
    </View>
  );
}

interface PropsSaberMas {
  derechos: RegistroImagen;
  fichaMuseo: string | null;
  fuentes: Fuente[];
}

/** Enlaces de la ficha: el museo y las fuentes. El origen de las fotos y las licencias están solo en la pantalla de créditos. */
export function SaberMas({ derechos, fichaMuseo, fuentes }: PropsSaberMas) {
  return (
    <Apartado titulo="Para saber más">
      {fichaMuseo && (
          <Link href={enlaceWeb(fichaMuseo)} target="_blank" style={ficha.boton}>
            Ver la página del museo
          </Link>
      )}
      {derechos.autor_fotografia && <Text style={ficha.nota}>Fotografía: {derechos.autor_fotografia}</Text>}
      <View style={{ marginTop: 12 }}>
        <Fuentes lista={fuentes} />
      </View>
    </Apartado>
  );
}

export function Fuentes({ lista }: { lista: Fuente[] }) {
  return lista.map((f) => (
    <Link key={f.url} href={enlaceWeb(f.url)} target="_blank" style={ficha.fuente}>
      {f.nombre}
    </Link>
  ));
}

export const ficha = StyleSheet.create({
  titulo: { fontFamily: letra.titulo, fontSize: 46, lineHeight: 46, letterSpacing: -1.4, color: color.cal },
  autor: { fontFamily: letra.titulo, fontSize: 23, lineHeight: 29, letterSpacing: -0.3, color: color.cal, marginTop: 10 },
  /** Datos de la obra como en la pared de un museo: una línea debajo de otra, sin tabla. */
  linea: { fontFamily: letra.texto, fontSize: 17, lineHeight: 25, color: color.bruma },
  datos: { marginTop: 26, gap: 7 },
  dato: { flexDirection: 'row', gap: 14 },
  datoNombre: { width: 122, fontFamily: letra.texto, fontSize: 16, lineHeight: 23, color: color.bruma },
  datoValor: { flex: 1, fontFamily: letra.texto, fontSize: 16, lineHeight: 23, color: color.cal },
  nota: { fontFamily: letra.texto, fontSize: 15, lineHeight: 21, color: color.bruma, marginTop: 10 },
  apartado: { marginTop: 42 },
  subtitulo: { fontFamily: letra.titulo, fontSize: 25, lineHeight: 29, letterSpacing: -0.5, color: color.cal, marginBottom: 8 },
  texto: { fontFamily: letra.texto, fontSize: 18, lineHeight: 28, color: '#e3e6ea' },
  /** La frase que se lee desde lejos. */
  grande: { fontFamily: letra.titulo, fontSize: 27, lineHeight: 35, letterSpacing: -0.4, color: color.cal },
  obras: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, marginTop: 14 },
  obra: { width: 132 },
  obraTitulo: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: color.cal, marginTop: 9 },
  subrayado: { color: color.cal, textDecorationLine: 'underline' },
  enlaces: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 26, rowGap: 2, marginTop: 14 },
  boton: { fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 21, paddingVertical: 11, color: color.cal, textDecorationLine: 'underline' },
  fuente: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, paddingVertical: 7, color: color.cal, textDecorationLine: 'underline' },
});
