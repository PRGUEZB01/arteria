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

interface PropsOrigen {
  titulo: string;
  derechos: RegistroImagen;
  autor: string;
  museo: string;
  obra?: string;
  fichaMuseo: string | null;
}

/** Apartado obligatorio de toda imagen: qué es, de quién, de dónde sale y con qué licencia. */
export function OrigenImagen({ titulo, derechos, autor, museo, obra, fichaMuseo }: PropsOrigen) {
  return (
    <View style={ficha.origen}>
      <Text style={ficha.subtitulo} accessibilityRole="header">
        {titulo}
      </Text>
      <Dato nombre="Imagen" valor="Fotografía de la obra auténtica" />
      {obra && <Dato nombre="Obra" valor={obra} />}
      <Dato nombre="Autor de la obra" valor={autor} />
      <Dato nombre="Institución propietaria" valor={museo} />
      <Dato nombre="Fotografía" valor={derechos.autor_fotografia ?? 'Autor no indicado en la fuente'} />
      <Dato nombre="Fuente original" valor={derechos.institucion_origen} />
      <View style={ficha.dato}>
        <Text style={ficha.datoNombre}>Licencia</Text>
        <Link href={enlaceWeb(derechos.url_licencia)} target="_blank" style={[ficha.datoValor, ficha.subrayado]}>
          {derechos.licencia}
        </Link>
      </View>
      <Dato nombre="Cambios" valor={derechos.modificaciones} />
      <View style={ficha.enlaces}>
        <Link href={enlaceWeb(derechos.web_origen)} target="_blank" style={[ficha.boton, ficha.principal]}>
          Ver la web de origen de la foto
        </Link>
        {fichaMuseo && (
          <Link href={enlaceWeb(fichaMuseo)} target="_blank" style={ficha.boton}>
            Ver la página del museo
          </Link>
        )}
      </View>
    </View>
  );
}

export function Fuentes({ lista }: { lista: Fuente[] }) {
  return (
    <Apartado titulo="Fuentes de esta ficha">
      {lista.map((f) => (
        <Link key={f.url} href={enlaceWeb(f.url)} target="_blank" style={ficha.fuente}>
          {f.nombre}
        </Link>
      ))}
    </Apartado>
  );
}

export const ficha = StyleSheet.create({
  titulo: { fontFamily: letra.titulo, fontSize: 36, lineHeight: 38, color: color.oroClaro },
  autor: { fontFamily: letra.textoFuerte, fontSize: 18, lineHeight: 25, color: color.marfil, marginTop: 6 },
  datos: { marginTop: 20, borderTopWidth: 1, borderTopColor: '#2b3c56' },
  dato: { flexDirection: 'row', gap: 14, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#2b3c56' },
  datoNombre: { width: 126, fontFamily: letra.texto, fontSize: 15, lineHeight: 21, color: color.beige },
  datoValor: { flex: 1, fontFamily: letra.textoFuerte, fontSize: 15, lineHeight: 21, color: color.marfil },
  nota: { fontFamily: letra.texto, fontSize: 14, lineHeight: 19, color: color.beige, marginTop: 10 },
  apartado: { marginTop: 30 },
  subtitulo: { fontFamily: letra.titulo, fontSize: 26, lineHeight: 30, color: color.oroClaro, marginBottom: 8 },
  texto: { fontFamily: letra.texto, fontSize: 17, lineHeight: 26, color: color.marfil },
  papel: { marginTop: 32, padding: 18, backgroundColor: '#e2cd9b', boxShadow: '0px 10px 24px rgba(3, 8, 16, 0.45)' },
  papelAviso: { fontFamily: letra.texto, fontSize: 14, lineHeight: 19, color: '#5c4524', marginTop: 10 },
  obras: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 14 },
  obra: { width: 132, alignItems: 'center' },
  obraTitulo: { fontFamily: letra.texto, fontSize: 14, lineHeight: 18, color: color.marfil, marginTop: 8, textAlign: 'center' },
  origen: { marginTop: 34, padding: 18, borderWidth: 1, borderColor: color.oroOscuro, backgroundColor: 'rgba(5, 11, 22, 0.55)' },
  subrayado: { color: color.oroClaro, textDecorationLine: 'underline' },
  enlaces: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  boton: {
    fontFamily: letra.textoFuerte,
    fontSize: 15,
    lineHeight: 20,
    color: color.oroClaro,
    borderWidth: 1,
    borderColor: color.oro,
    paddingHorizontal: 14,
    paddingVertical: 11,
    textDecorationLine: 'none',
  },
  principal: { backgroundColor: color.oro, color: color.tinta },
  fuente: {
    fontFamily: letra.texto,
    fontSize: 16,
    lineHeight: 22,
    paddingVertical: 7,
    color: color.oroClaro,
    textDecorationLine: 'underline',
  },
});
