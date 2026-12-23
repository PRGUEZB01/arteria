import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { piezaDeObra } from '@/data/catalogo';
import type { SalaPropia } from '@/data/personal';
import { obrasPorId } from '@/data/salas';
import { Cuadro } from '@/ui/cuadro';
import { useIdentificador } from '@/ui/identificador';
import { color, letra } from '@/ui/tema';

export const cuantas = (n: number) => (n === 0 ? 'Vacía' : n === 1 ? '1 obra' : `${n} obras`);

/** Entrada a una sala propia, con sus tres primeras obras colgadas. */
export function PuertaSala({ sala, ancho }: { sala: SalaPropia; ancho: number }) {
  const id = useIdentificador();
  const obras = obrasPorId(sala.obras);
  const w = Math.floor((ancho - 32 - 24) / 3);
  return (
    <Link href={{ pathname: '/mi-sala/[id]', params: { id: sala.id } }} asChild>
      <Pressable style={StyleSheet.flatten([estilos.puerta, { width: ancho }])}>
        <View style={estilos.colgados}>
          <Svg width={ancho} height={142} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id={id} cx="50%" cy="40%" rx="52%" ry="70%">
                <Stop offset="0" stopColor={color.luz} stopOpacity={0.5} />
                <Stop offset="0.55" stopColor={color.paredIluminada} stopOpacity={0.3} />
                <Stop offset="1" stopColor={color.paredIluminada} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width={ancho} height={142} fill={`url(#${id})`} />
          </Svg>
          {obras.slice(0, 3).map((o) => (
            <Cuadro key={o.id} pieza={piezaDeObra(o)} ancho={w} alto={104} grosor={8} />
          ))}
          {!obras.length && <Text style={estilos.vacia}>Aún no tiene obras</Text>}
        </View>
        <View style={estilos.rotulo}>
          <Text style={estilos.nombre} numberOfLines={1}>
            {sala.nombre}
          </Text>
          <Text style={estilos.cuenta}>{cuantas(obras.length)}</Text>
        </View>
      </Pressable>
    </Link>
  );
}

const estilos = StyleSheet.create({
  puerta: { borderWidth: 1, borderColor: color.oroOscuro, backgroundColor: 'rgba(9, 18, 33, 0.72)' },
  colgados: { height: 142, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, overflow: 'hidden' },
  rotulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 50,
    paddingHorizontal: 16,
    backgroundColor: color.nogal,
    borderTopWidth: 2,
    borderTopColor: color.oro,
  },
  nombre: { flex: 1, fontFamily: letra.titulo, fontSize: 23, lineHeight: 28, color: color.oroClaro },
  cuenta: { fontFamily: letra.texto, fontSize: 15, color: color.beige },
  vacia: { fontFamily: letra.texto, fontSize: 15, color: color.beige },
});
