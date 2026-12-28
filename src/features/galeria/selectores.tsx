import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type Campo, CAMPOS, type Filtros, ORDEN_CAMPOS } from '@/data/catalogo';
import { IconoBajar } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

interface Props {
  galeria: string;
  filtros: Filtros;
  /** Campos que ya fija la propia galería y no se pueden cambiar. */
  fijos: Filtros;
  contenido: number;
}

/** Un botón por filtro, siempre a la vista. Cada uno abre su lista de opciones. */
export function Selectores({ galeria, filtros, fijos, contenido }: Props) {
  const router = useRouter();
  const campos = ORDEN_CAMPOS.filter((c) => !(c in fijos));
  const porFila = contenido >= 640 || campos.length === 3 ? campos.length : 2;
  const ancho = Math.floor((contenido - 22 * (porFila - 1)) / porFila);
  const abrir = (campo: Campo) => router.push({ pathname: '/filtrar/[campo]', params: { campo, galeria } });
  return (
    <View style={estilos.fila}>
      {campos.map((c) => {
        const elegido = CAMPOS[c].opciones.find((o) => o.id === filtros[c]);
        const valor = elegido?.nombre ?? CAMPOS[c].todos.split(' ')[0];
        return (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityLabel={`${CAMPOS[c].nombre} ${valor}. Cambiar el filtro`}
            onPress={() => abrir(c)}
            style={[estilos.boton, { width: ancho }]}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.nombre}>{CAMPOS[c].nombre}</Text>
              <Text style={[estilos.valor, elegido && { color: color.luz }]} numberOfLines={1}>
                {valor}
              </Text>
            </View>
            <IconoBajar tinta={elegido ? color.luz : color.bruma} medida={16} />
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 4, marginTop: 12 },
  boton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 54, borderBottomWidth: 1, borderBottomColor: color.linea },
  nombre: { fontFamily: letra.texto, fontSize: 14, lineHeight: 17, color: color.bruma },
  valor: { fontFamily: letra.titulo, fontSize: 18, lineHeight: 23, letterSpacing: -0.2, color: color.cal },
});
