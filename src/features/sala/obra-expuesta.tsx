import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { piezaDeObra } from '@/data/catalogo';
import type { ObraCompleta } from '@/data/tipos';
import { Escultura } from '@/features/escultura/escultura';
import { bultoDe, modeloDe } from '@/features/escultura/modelos';
import { PeanaBulto } from '@/features/escultura/peana-bulto';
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
  const modelo = modeloDe(obra.id);
  const bulto = bultoDe(obra.id);
  const imagen = <Foto pieza={pieza} ancho={foto.ancho} alto={foto.alto} grande />;

  return (
    <View style={estilos.centrado}>
      {bulto && pedestal && <PeanaBulto bulto={bulto} escultura={foto} pedestal={pedestal} />}
      <Link href={{ pathname: '/visor/[id]', params: { id: obra.id } }} asChild onPress={abrir('visor')}>
        {bulto ? (
          // La escultura y su pedestal ya están dibujados detrás: aquí solo se pulsa.
          <Pressable accessibilityLabel={etiqueta} style={{ width: foto.ancho, height: foto.alto }} />
        ) : modelo ? (
          // En 3D no hay foto ni borde: la escultura se apoya de verdad en su pedestal.
          <Pressable accessibilityLabel={etiqueta} style={{ width: foto.ancho, height: foto.alto }}>
            <View style={estilos.contacto} />
            <Escultura modelo={modelo} ancho={foto.ancho} alto={foto.alto} />
          </Pressable>
        ) : pedestal ? (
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
            <Pedestal ancho={pedestal.ancho} alto={pedestal.alto} titulo={alLado ? undefined : obra.titulo} detalle={detalle} sinCaja={!!bulto} />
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
  /** Sombra de la peana en el pedestal. */
  contacto: {
    position: 'absolute',
    left: '27%',
    right: '27%',
    bottom: -3,
    height: 6,
    borderRadius: 6,
    backgroundColor: 'rgba(6, 2, 0, 0.6)',
    boxShadow: '0px 0px 12px 6px rgba(6, 2, 0, 0.55)',
  },
  lado: { position: 'absolute', left: '50%', alignItems: 'center' },
  vitrina: {
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: '#80602a',
    backgroundColor: '#0c1220',
    boxShadow: '0px 10px 24px rgba(3, 8, 16, 0.6)',
  },
});
