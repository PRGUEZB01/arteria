import { StyleSheet, Text, View } from 'react-native';

import type { Pieza } from '@/data/musica';
import { EnlaceWeb } from '@/ui/enlace-web';
import { color, letra } from '@/ui/tema';

/** Quién toca una pieza, de dónde sale la grabación y con qué licencia. */
export function CreditoPieza({ pieza: p, autor }: { pieza: Pieza; autor?: string }) {
  return (
    <View style={{ gap: 3 }}>
      <Text style={estilos.titulo}>
        {autor && `${autor}. `}
        {p.obra}. {p.parte}
      </Text>
      <Text style={estilos.texto}>
        {p.interprete}
        {p.anio ? `, ${p.anio}` : ''}. {p.cambios}
      </Text>
      <View style={estilos.fila}>
        <EnlaceWeb url={p.fuente_url} texto={p.fuente} />
        {p.licencia_url ? (
          <EnlaceWeb url={p.licencia_url} texto={`Licencia ${p.licencia}`} />
        ) : (
          <Text style={[estilos.texto, { lineHeight: 30 }]}>{p.licencia}</Text>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 21, color: color.marfil },
  texto: { fontFamily: letra.texto, fontSize: 14, lineHeight: 20, color: color.beige },
  fila: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 },
});
