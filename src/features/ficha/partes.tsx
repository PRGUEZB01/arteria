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
    <Text style={ficha.dato}>
      <Text style={ficha.datoNombre}>{nombre}: </Text>
      {enlace && valor ? (
        <Link href={enlace} style={ficha.subrayado}>
          {valor}
        </Link>
      ) : (
        `${valor ?? 'Sin dato'}${nota && valor ? ' *' : ''}`
      )}
    </Text>
  );
}

/** Con `destacado` va entre dos filetes dorados, para que no se confunda con el texto de alrededor. */
export function Apartado({ titulo, destacado, children }: { titulo: string; destacado?: boolean; children: ReactNode }) {
  return (
    <View style={[ficha.apartado, destacado && ficha.destacado]}>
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
  titulo: { fontFamily: letra.titulo, fontSize: 40, lineHeight: 41, letterSpacing: -1.1, color: color.cal, textAlign: 'center' },
  autor: { fontFamily: letra.titulo, fontSize: 23, lineHeight: 29, letterSpacing: -0.3, color: color.cal, marginTop: 10, textAlign: 'center' },
  /** Datos de la obra como en la pared de un museo: una línea debajo de otra, sin tabla. */
  linea: { fontFamily: letra.texto, fontSize: 17, lineHeight: 25, color: color.bruma, textAlign: 'center' },
  datos: { marginTop: 26, gap: 7 },
  dato: { fontFamily: letra.texto, fontSize: 17, lineHeight: 25, color: color.cal, textAlign: 'center' },
  datoNombre: { color: color.bruma },
  nota: { fontFamily: letra.texto, fontSize: 15, lineHeight: 21, color: color.bruma, marginTop: 10, textAlign: 'center' },
  apartado: { marginTop: 42 },
  destacado: { paddingTop: 22, paddingBottom: 26, paddingHorizontal: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.oro, backgroundColor: 'rgba(210, 171, 92, 0.07)' },
  subtitulo: { fontFamily: letra.titulo, fontSize: 25, lineHeight: 29, letterSpacing: -0.5, color: color.cal, marginBottom: 8, textAlign: 'center' },
  texto: { fontFamily: letra.texto, fontSize: 18, lineHeight: 28, color: '#e3e6ea', textAlign: 'center' },
  /** Nombre y datos de la pieza, enmarcados como su cartela en la sala. */
  placa: { marginTop: 4 },
  placaDentro: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
  /** La frase que se lee desde lejos. */
  grande: { fontFamily: letra.titulo, fontSize: 27, lineHeight: 35, letterSpacing: -0.4, color: color.cal, textAlign: 'center' },
  obras: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 18, marginTop: 14 },
  /** Fila que se desliza: si cabe entera, queda centrada. */
  seguidas: { flexGrow: 1, justifyContent: 'center' },
  obra: { width: 132, alignItems: 'center' },
  obraTitulo: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: color.cal, marginTop: 9, textAlign: 'center' },
  subrayado: { color: color.cal, textDecorationLine: 'underline' },
  enlaces: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 26, rowGap: 2, marginTop: 14 },
  boton: { fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 21, paddingVertical: 11, color: color.cal, textDecorationLine: 'underline', textAlign: 'center' },
  fuente: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, paddingVertical: 7, color: color.cal, textDecorationLine: 'underline', textAlign: 'center' },
});
