import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { piezaDeObra } from '@/data/catalogo';
import type { ObraCompleta } from '@/data/tipos';
import { Cartela } from '@/ui/cartela';
import { Foto } from '@/ui/foto';
import { Marco } from '@/ui/marco';
import { Pedestal } from '@/ui/pedestal';

import { type Colocacion, GROSOR_MARCO, SEPARACION } from './medidas';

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
  const leer = `${obra.titulo}. ${detalle}. Leer la ficha`;
  const ficha = { pathname: '/obra/[id]', params: { id: obra.id } } as const;
  const imagen = <Foto pieza={piezaDeObra(obra)} ancho={foto.ancho} alto={foto.alto} grande />;

  return (
    <View style={estilos.centrado}>
      <Link href={{ pathname: '/visor/[id]', params: { id: obra.id } }} asChild onPress={abrir('visor')}>
        {pedestal ? (
          <Pressable accessibilityLabel={etiqueta} style={StyleSheet.flatten([estilos.vitrina, { width: foto.ancho, height: foto.alto }])}>
            {imagen}
          </Pressable>
        ) : (
          <Pressable accessibilityLabel={etiqueta}>
            <Marco ancho={foto.ancho} alto={foto.alto} grosor={GROSOR_MARCO}>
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
        <View style={[estilos.pie, { width: foto.ancho + GROSOR_MARCO * 2 }]}>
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
  pie: { alignItems: 'flex-start', marginTop: 16 },
  lado: { position: 'absolute', left: '50%', alignItems: 'flex-start' },
  vitrina: {
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: '#80602a',
    backgroundColor: '#0c1220',
    boxShadow: '0px 10px 24px rgba(3, 8, 16, 0.6)',
  },
});
