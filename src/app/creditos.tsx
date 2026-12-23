import { StyleSheet, Text, View } from 'react-native';

import { listaArtistas, recorridoCompleto, retratoDe } from '@/data/catalogo';
import { compositorDe, piezas } from '@/data/musica';
import type { RegistroImagen } from '@/data/tipos';
import { CreditoPieza } from '@/features/musica/credito-pieza';
import { Pagina, personalEstilos } from '@/features/personal/pagina';
import { Desplegable } from '@/ui/desplegable';
import { EnlaceWeb } from '@/ui/enlace-web';
import { color, letra } from '@/ui/tema';

function CreditoFoto({ titulo, derechos: d }: { titulo: string; derechos: RegistroImagen }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={estilos.titulo}>{titulo}</Text>
      {d.autor_fotografia && <Text style={personalEstilos.nota}>Foto: {d.autor_fotografia}</Text>}
      <View style={estilos.fila}>
        <EnlaceWeb url={d.web_origen} texto="Foto original" />
        <EnlaceWeb url={d.url_licencia} texto={d.licencia} />
      </View>
    </View>
  );
}

/** Todas las fotos y grabaciones de la app, con su autor, su origen y su licencia. */
export default function Creditos() {
  const obras = recorridoCompleto();
  const retratos = listaArtistas().flatMap((a) => retratoDe(a) ?? []);
  return (
    <Pagina titulo="Créditos y licencias" volverA="/coleccion">
      {() => (
        <View style={estilos.columna}>
          <Text style={estilos.texto}>
            ARTÉRIA es gratuita y no se vende. Solo usa fotos y grabaciones de dominio público o con licencia que permite compartirlas. Las
            obras se ven enteras: a las fotos solo se les ha reducido el tamaño.
          </Text>
          <Desplegable titulo={`Fotos de las obras (${obras.length})`}>
            {obras.map((o) => (
              <CreditoFoto key={o.id} titulo={`${o.titulo}, de ${o.artista.nombre}`} derechos={o.derechos} />
            ))}
          </Desplegable>
          <Desplegable titulo={`Retratos de artistas (${retratos.length})`}>
            {retratos.map((r) => (
              <CreditoFoto key={r.imagen} titulo={r.titulo} derechos={r.derechos} />
            ))}
          </Desplegable>
          <Desplegable titulo={`Música (${piezas.length})`}>
            {piezas.map((p) => (
              <CreditoPieza key={p.id} pieza={p} autor={compositorDe(p).nombre} />
            ))}
          </Desplegable>
          <Text style={personalEstilos.nota}>
            Los textos se han escrito para la app a partir de las fuentes que se citan en cada ficha. Letras: Cormorant Garamond y Source
            Sans 3, con licencia SIL Open Font.
          </Text>
        </View>
      )}
    </Pagina>
  );
}

const estilos = StyleSheet.create({
  columna: { width: '100%', maxWidth: 680, alignSelf: 'center', gap: 16 },
  texto: { fontFamily: letra.texto, fontSize: 17, lineHeight: 25, color: color.marfil },
  titulo: { fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 21, color: color.marfil },
  fila: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 },
});
