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
  const ancho = Math.floor((contenido - 8 * (porFila - 1)) / porFila);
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
            style={[estilos.boton, { width: ancho }, elegido && estilos.puesto]}>
            <View style={{ flex: 1 }}>
              <Text style={[estilos.nombre, elegido && { color: color.oroClaro }]}>{CAMPOS[c].nombre}</Text>
              <Text style={estilos.valor} numberOfLines={1}>
                {valor}
              </Text>
            </View>
            <IconoBajar tinta={elegido ? color.oroClaro : color.beige} medida={16} />
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 52,
    paddingLeft: 12,
    paddingRight: 10,
    borderWidth: 1,
    borderColor: color.oroOscuro,
    backgroundColor: 'rgba(9, 15, 26, 0.7)',
  },
  puesto: { borderColor: color.oroClaro, backgroundColor: '#3a2a12' },
  nombre: { fontFamily: letra.texto, fontSize: 13, lineHeight: 16, color: color.beige },
  valor: { fontFamily: letra.textoFuerte, fontSize: 15, lineHeight: 20, color: color.marfil },
});
