import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { piezaDeObra } from '@/data/catalogo';
import type { ObraCompleta } from '@/data/tipos';
import { Cartela } from '@/ui/cartela';
import { Foto } from '@/ui/foto';
import { Marco } from '@/ui/marco';
import { Pedestal } from '@/ui/pedestal';

import { type Colocacion, SEPARACION } from './medidas';

interface Props {
  obra: ObraCompleta;
  sitio: Colocacion;
  /** La sala decide qué obra se abre: siempre la que está en el centro. */
  alAbrir: (que: 'visor' | 'obra') => void;
}

/** Una obra en su sitio, con marco o pedestal. Al pulsarla se abre el visor. */
export function ObraExpuesta({ obra, sitio, alAbrir }: Props) {
  const { foto, pedestal, alLado } = sitio;
  const abrir = (que: 'visor' | 'obra') => (e: { preventDefault: () => void }) => {
    e.preventDefault();
    alAbrir(que);
  };
  const detalle = `${obra.artista.nombre}${obra.fecha ? `, ${obra.fecha}` : ''}`;
  const etiqueta = `Ver de cerca: ${obra.titulo}, de ${obra.artista.nombre}`;
  const leer = `${obra.titulo}. ${detalle}. Leer ficha`;
  const ficha = { pathname: '/obra/[id]', params: { id: obra.id } } as const;
  const pieza = piezaDeObra(obra);
  const imagen = <Foto pieza={pieza} ancho={foto.ancho} alto={foto.alto} grande />;

  return (
    <View style={estilos.centrado}>
      <Link href={{ pathname: '/visor/[id]', params: { id: obra.id } }} asChild onPress={abrir('visor')}>
        {pedestal ? (
          <Pressable accessibilityLabel={etiqueta} style={StyleSheet.flatten([estilos.vitrina, { width: foto.ancho, height: foto.alto }])}>
            {imagen}
          </Pressable>
        ) : (
          <Pressable accessibilityLabel={etiqueta}>
            <Marco ancho={foto.ancho} alto={foto.alto} grosor={sitio.grosor} modelo={pieza.marco}>
              {imagen}
            </Marco>
          </Pressable>
        )}
      </Link>
      {pedestal ? (
        <Link href={ficha} asChild onPress={abrir('obra')}>
          <Pressable accessibilityLabel={leer}>
            <Pedestal ancho={pedestal.ancho} alto={pedestal.alto} titulo={alLado ? undefined : obra.titulo} detalle={detalle} />
          </Pressable>
        </Link>
      ) : alLado ? null : (
        <View style={estilos.pie}>
          <Link href={ficha} asChild onPress={abrir('obra')}>
            <Pressable accessibilityLabel={leer}>
              <Cartela titulo={obra.titulo} detalle={detalle} ancho={sitio.anchoCartela} />
            </Pressable>
          </Link>
        </View>
      )}
      {alLado && (
        <View style={[estilos.lado, { width: sitio.anchoCartela, marginLeft: sitio.luz.ancho / 2 + SEPARACION, bottom: pedestal ? pedestal.alto + 8 : 4 }]}>
          <Link href={ficha} asChild onPress={abrir('obra')}>
            <Pressable accessibilityLabel={leer}>
              <Cartela titulo={obra.titulo} detalle={detalle} ancho={sitio.anchoCartela} />
            </Pressable>
          </Link>
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  centrado: { alignItems: 'center' },
  pie: { marginTop: 14 },
  lado: { position: 'absolute', left: '50%', alignItems: 'center' },
  vitrina: {
    borderWidth: 2,
    borderBottomWidth: 0,
    // Oscuro: un filo claro se veía como una raya suelta al deslizar.
    borderColor: '#120c07',
    backgroundColor: '#0c1220',
    boxShadow: '0px 10px 24px rgba(3, 8, 16, 0.6)',
  },
});
