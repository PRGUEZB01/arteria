import { StyleSheet, Text, View } from 'react-native';

import { listaArtistas, recorridoCompleto, retratoDe } from '@/data/catalogo';
import { compositorDe, piezas } from '@/data/musica';
import { Pagina, personalEstilos } from '@/features/personal/pagina';
import { EnlaceWeb } from '@/ui/enlace-web';
import { color, letra } from '@/ui/tema';

interface Props {
  titulo: string;
  quien: string;
  origen: string;
  licencia: string;
  licenciaUrl?: string;
}

/** Quien ha hecho la foto o toca la pieza. La licencia solo sale cuando obliga a citarla. */
function Credito({ titulo, quien, origen, licencia, licenciaUrl }: Props) {
  return (
    <View style={estilos.credito}>
      <EnlaceWeb url={origen} texto={titulo} />
      <Text style={estilos.quien}>{quien}</Text>
      {licencia.startsWith('CC BY') && licenciaUrl && <EnlaceWeb url={licenciaUrl} texto={licencia} />}
    </View>
  );
}

/**
 * Único sitio de la app con licencias. Las CC BY obligan a nombrar al autor, enlazar la licencia y decir si se ha
 * cambiado algo: no se puede quitar. La lista completa, con lo que es de dominio público, está en `CREDITOS.md`.
 */
export default function Creditos() {
  return (
    <Pagina titulo="Créditos" volverA="/coleccion">
      {() => (
        <View style={estilos.columna}>
          <View>
            <Text style={personalEstilos.subtitulo} accessibilityRole="header">
              Músicos
            </Text>
            {piezas.map((p) => (
              <Credito
                key={p.id}
                titulo={`${compositorDe(p).corto}. ${p.obra}. ${p.parte}`}
                quien={p.interprete}
                origen={p.fuente_url}
                licencia={p.licencia}
                licenciaUrl={p.licencia_url}
              />
            ))}
          </View>
          <View>
            <Text style={personalEstilos.subtitulo} accessibilityRole="header">
              Fotógrafos
            </Text>
            {listaArtistas().flatMap((a) => {
              const r = retratoDe(a);
              return r?.derechos.autor_fotografia && !r.obra ? (
                <Credito
                  key={a.id}
                  titulo={`Retrato de ${a.nombre}`}
                  quien={r.derechos.autor_fotografia}
                  origen={r.derechos.web_origen}
                  licencia={r.derechos.licencia}
                  licenciaUrl={r.derechos.url_licencia}
                />
              ) : (
                []
              );
            })}
            {recorridoCompleto().flatMap((o) =>
              o.derechos.autor_fotografia ? (
                <Credito
                  key={o.id}
                  titulo={`${o.titulo}, de ${o.artista.nombre}`}
                  quien={o.derechos.autor_fotografia}
                  origen={o.derechos.web_origen}
                  licencia={o.derechos.licencia}
                  licenciaUrl={o.derechos.url_licencia}
                />
              ) : (
                []
              ),
            )}
          </View>
          <Text style={personalEstilos.nota}>
            Las fotos se ven enteras, a menor tamaño que las originales. En 3D, las esculturas se muestran sin el fondo de la foto, y esos
            recortes tienen la misma licencia que ella. En la música, salvo en El Archiduque, se ha igualado el volumen.
          </Text>
          <Text style={personalEstilos.nota}>
            Los textos, también los de «Interpretación artística», los redacta una inteligencia artificial a partir de las fuentes que se enlazan al final de
            cada ficha: museos, catálogos y publicaciones. No los firma ningún especialista.
          </Text>
          <Text style={personalEstilos.nota}>
            Los marcos son un adorno, no los originales de los cuadros. Algunos se han hecho con inteligencia artificial.
          </Text>
        </View>
      )}
    </Pagina>
  );
}

const estilos = StyleSheet.create({
  columna: { width: '100%', maxWidth: 680, alignSelf: 'center', gap: 34 },
  credito: { alignItems: 'center', paddingVertical: 7 },
  quien: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, color: color.bruma, textAlign: 'center' },
});
