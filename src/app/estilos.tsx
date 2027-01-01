import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { obraPorId, piezaDeObra } from '@/data/catalogo';
import { DE_TEMA, ESTILOS } from '@/data/estilos';
import type { Estilo } from '@/data/tipos';
import { Pagina, personalEstilos } from '@/features/personal/pagina';
import { Cuadro } from '@/ui/cuadro';
import { color, letra } from '@/ui/tema';

function Entrada({ estilo: e, w }: { estilo: Estilo; w: number }) {
  const obra = obraPorId(e.ver[0].obra);
  return (
    <Link href={{ pathname: '/estilo/[id]', params: { id: e.id } }} asChild>
      <Pressable style={{ width: w, alignItems: 'center' }}>
        <View style={{ height: w * 0.9, justifyContent: 'flex-end' }}>{obra && <Cuadro pieza={piezaDeObra(obra)} ancho={w} alto={w * 0.9} grosor={12} />}</View>
        <Text style={[estilos.nombre, w < 170 && { fontSize: 19, lineHeight: 22 }]}>{e.nombre}</Text>
        <Text style={estilos.cuando}>{e.cuando}</Text>
      </Pressable>
    </Link>
  );
}

/** Todos los movimientos, por orden de época. */
export default function Estilos() {
  return (
    <Pagina titulo="Estilos y movimientos" volverA="/">
      {({ contenido }) => {
        const columnas = Math.max(2, Math.floor(contenido / 220));
        const w = Math.min(230, (contenido - 20 * (columnas - 1)) / columnas);
        const grupo = (lista: Estilo[]) => (
          <View style={estilos.rejilla}>
            {lista.map((e) => (
              <Entrada key={e.id} estilo={e} w={w} />
            ))}
          </View>
        );
        return (
          <>
            <Text style={personalEstilos.cuenta}>Cinco siglos de pintura, del más antiguo al más moderno</Text>
            {grupo(ESTILOS.filter((e) => !DE_TEMA.includes(e.id)))}
            <Text style={[personalEstilos.subtitulo, { marginTop: 44 }]} accessibilityRole="header">
              También tienen su explicación
            </Text>
            {grupo(ESTILOS.filter((e) => DE_TEMA.includes(e.id)))}
          </>
        );
      }}
    </Pagina>
  );
}

const estilos = StyleSheet.create({
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20, rowGap: 34, marginTop: 24 },
  nombre: { fontFamily: letra.titulo, fontSize: 23, lineHeight: 26, letterSpacing: -0.4, color: color.cal, marginTop: 12, textAlign: 'center' },
  cuando: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.oroClaro, marginTop: 3, textAlign: 'center' },
});
