import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { piezaDeObra } from '@/data/catalogo';
import type { ObraCompleta } from '@/data/tipos';
import { Cuadro } from '@/ui/cuadro';
import { color, letra } from '@/ui/tema';

/** Una obra en una línea: la foto entera, el título y, a la derecha, sus botones. */
export function FilaObra({ obra, detalle, children }: { obra: ObraCompleta; detalle?: string; children?: ReactNode }) {
  return (
    <View style={estilos.fila}>
      <Link href={{ pathname: '/obra/[id]', params: { id: obra.id } }} asChild>
        <Pressable style={estilos.enlace}>
          <View style={estilos.foto}>
            <Cuadro pieza={piezaDeObra(obra)} ancho={62} alto={66} grosor={5} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.titulo} numberOfLines={2}>
              {obra.titulo}
            </Text>
            <Text style={estilos.detalle} numberOfLines={1}>
              {detalle ?? obra.artista.nombre}
            </Text>
          </View>
        </Pressable>
      </Link>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 7 },
  enlace: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68 },
  foto: { width: 62, alignItems: 'center' },
  titulo: { fontFamily: letra.titulo, fontSize: 18, lineHeight: 21, letterSpacing: -0.2, color: color.cal, textAlign: 'center' },
  detalle: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.bruma, marginTop: 1, textAlign: 'center' },
});
