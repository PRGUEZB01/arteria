import { type Href, Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { artistaPorId, CAMPOS, caraDe, type Sugerencia } from '@/data/catalogo';
import { idDeGrupo } from '@/data/salas';
import { Cuadro } from '@/ui/cuadro';
import { color, letra } from '@/ui/tema';

const destino = ({ clase, id }: Sugerencia): Href => {
  if (clase === 'artista') return { pathname: '/artista/[id]', params: { id } };
  if (clase === 'sala') return { pathname: '/galeria/[categoria]', params: { categoria: id } };
  return { pathname: '/grupo/[id]', params: { id: idDeGrupo(clase, id) } };
};

/** Artistas, museos, movimientos y épocas que coinciden con lo escrito. */
export function Sugerencias({ lista }: { lista: Sugerencia[] }) {
  if (!lista.length) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: 26, paddingTop: 12 }}>
      {lista.slice(0, 12).map((s) => {
        const artista = s.clase === 'artista' && artistaPorId(s.id);
        const clase = s.clase === 'artista' ? 'Artista' : CAMPOS[s.clase].nombre;
        return (
          <Link key={`${s.clase}-${s.id}`} href={destino(s)} asChild>
            <Pressable style={estilos.tarjeta}>
              {artista && <Cuadro pieza={caraDe(artista)} ancho={40} alto={48} grosor={4} />}
              <View>
                <Text style={estilos.clase}>
                  {clase}, {s.detalle}
                </Text>
                <Text style={estilos.nombre}>{s.nombre}</Text>
              </View>
            </Pressable>
          </Link>
        );
      })}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 5 },
  clase: { fontFamily: letra.texto, fontSize: 14, lineHeight: 18, color: color.bruma, textAlign: 'center' },
  nombre: { fontFamily: letra.titulo, fontSize: 19, lineHeight: 23, letterSpacing: -0.3, color: color.cal, textAlign: 'center' },
});
