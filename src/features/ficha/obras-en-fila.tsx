import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { piezaDeObra } from '@/data/catalogo';
import type { ObraCompleta } from '@/data/tipos';
import { enCartela } from '@/features/sala/medidas';
import { Cuadro } from '@/ui/cuadro';
import { color, letra } from '@/ui/tema';

import { ficha } from './partes';

interface Props {
  obras: ObraCompleta[];
  seguidas?: boolean;
  /** Una línea por obra que explica por qué está ahí. */
  motivos?: string[];
  /** Se viene de buscar obras: la ficha que se abra seguirá proponiendo otras. */
  busqueda?: boolean;
}

/** Obras en pequeño, enteras y con marco, que llevan a su ficha. `seguidas` las pone en una sola línea, para deslizar. */
export function ObrasEnFila({ obras, seguidas, motivos, busqueda }: Props) {
  return (
    <View style={[ficha.obras, seguidas && { flexWrap: 'nowrap' }]}>
      {obras.map((o, i) => (
        <Link key={o.id} href={{ pathname: '/obra/[id]', params: busqueda ? { id: o.id, desde: 'busqueda' } : { id: o.id } }} asChild>
          <Pressable style={ficha.obra}>
            <View style={estilos.hueco}>
              <Cuadro pieza={piezaDeObra(o)} ancho={132} alto={132} grosor={11} />
            </View>
            <Text style={ficha.obraTitulo} numberOfLines={3}>
              {enCartela(o)}
            </Text>
            {motivos && <Text style={estilos.motivo}>{motivos[i]}</Text>}
          </Pressable>
        </Link>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  hueco: { height: 132, justifyContent: 'flex-end' },
  motivo: { fontFamily: letra.texto, fontSize: 13, lineHeight: 17, color: color.bruma, marginTop: 3, textAlign: 'center' },
});
