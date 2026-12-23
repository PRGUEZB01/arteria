import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type Campo, CAMPOS, opcionesDe } from '@/data/catalogo';
import { filtrosDe } from '@/data/salas';
import { ponerFiltro, useBusqueda } from '@/features/galeria/filtros';
import { IconoHecho } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';
import { Ventana } from '@/ui/ventana';

/** Ventana con las opciones de un filtro. Solo salen las que darían alguna obra, y se dice cuántas. */
export default function Filtrar() {
  const { campo, galeria } = useLocalSearchParams<{ campo: Campo; galeria: string }>();
  const router = useRouter();
  const { filtros } = useBusqueda(galeria);
  const datos = CAMPOS[campo];
  if (!datos) return <Redirect href="/explorar" />;
  const opciones = opcionesDe(campo, { ...filtros, ...filtrosDe(galeria) });
  if (campo === 'museo') opciones.sort((a, b) => b.cuantas - a.cuantas);
  const elegir = (id?: string) => {
    ponerFiltro(galeria, { [campo]: id });
    if (router.canGoBack()) router.back();
    else router.replace('/explorar');
  };
  const total = opciones.reduce((n, o) => n + o.cuantas, 0);
  return (
    <Ventana titulo={datos.nombre}>
      <View accessibilityRole="radiogroup">
        {[{ id: undefined, nombre: datos.todos, detalle: undefined, cuantas: total }, ...opciones].map((o) => {
          const puesta = filtros[campo] === o.id;
          return (
            <Pressable
              key={o.id ?? 'todos'}
              accessibilityRole="radio"
              accessibilityState={{ checked: puesta }}
              aria-checked={puesta}
              onPress={() => elegir(o.id)}
              style={estilos.opcion}>
              <View style={estilos.marca}>{puesta && <IconoHecho tinta={color.oroClaro} medida={22} />}</View>
              <View style={{ flex: 1 }}>
                <Text style={[estilos.nombre, puesta && { color: color.oroClaro }]}>{o.nombre}</Text>
                {o.detalle && <Text style={estilos.detalle}>{o.detalle}</Text>}
              </View>
              <Text style={estilos.cuantas}>{o.cuantas}</Text>
            </Pressable>
          );
        })}
      </View>
    </Ventana>
  );
}

const estilos = StyleSheet.create({
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 54,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#2b3c56',
  },
  marca: { width: 24 },
  nombre: { fontFamily: letra.titulo, fontSize: 21, lineHeight: 25, color: color.marfil },
  detalle: { fontFamily: letra.texto, fontSize: 14, lineHeight: 18, color: color.beige },
  cuantas: { fontFamily: letra.texto, fontSize: 16, color: color.beige },
});
