import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { piezaDeObra } from '@/data/catalogo';
import type { ObraCompleta } from '@/data/tipos';
import { Cartela } from '@/ui/cartela';
import { Foto } from '@/ui/foto';
import { Marco } from '@/ui/marco';
import { PlacaSala } from '@/ui/placa-sala';

import { CALLE, type Colocacion, SEPARACION } from './medidas';

interface Props {
  obra: ObraCompleta;
  sitio: Colocacion;
  /** Nombre de la sala, para su placa. Solo se pone en el ordenador. */
  nombre?: string;
  /** La sala decide qué obra se abre: siempre la que está en el centro. */
  alAbrir: (que: 'visor' | 'obra') => void;
}

/** Una obra en su sitio, con su marco y su cartela. Al pulsarla se abre el visor. */
export function ObraExpuesta({ obra, sitio, nombre, alAbrir }: Props) {
  const { foto, alLado } = sitio;
  const abrir = (que: 'visor' | 'obra') => (e: { preventDefault: () => void }) => {
    e.preventDefault();
    alAbrir(que);
  };
  const detalle = `${obra.artista.nombre}${obra.fecha ? `, ${obra.fecha}` : ''}`;
  const etiqueta = `Ver de cerca: ${obra.titulo}, de ${obra.artista.nombre}`;
  const leer = `${obra.titulo}. ${detalle}. Leer ficha`;
  const ficha = { pathname: '/obra/[id]', params: { id: obra.id } } as const;
  const pieza = piezaDeObra(obra);

  return (
    <View style={estilos.centrado}>
      <Link href={{ pathname: '/visor/[id]', params: { id: obra.id } }} asChild onPress={abrir('visor')}>
        <Pressable accessibilityLabel={etiqueta}>
          <Marco ancho={foto.ancho} alto={foto.alto} grosor={sitio.grosor} modelo={pieza.marco}>
            <Foto pieza={pieza} ancho={foto.ancho} alto={foto.alto} grande />
          </Marco>
        </Pressable>
      </Link>
      {!alLado && (
        <View style={estilos.pie}>
          <Link href={ficha} asChild onPress={abrir('obra')}>
            <Pressable accessibilityLabel={leer}>
              <Cartela titulo={obra.titulo} detalle={detalle} ancho={sitio.anchoCartela} />
            </Pressable>
          </Link>
        </View>
      )}
      {sitio.columna && (
        <View
          style={[
            estilos.columna,
            { left: sitio.luz.ancho + CALLE, width: sitio.columna },
            // Junto a una obra muy apaisada no caben separadas: van juntas y centradas.
            sitio.luz.alto < sitio.columna * 0.3 + 230 && { justifyContent: 'center' },
          ]}
        >
          {nombre ? <PlacaSala nombre={nombre} ancho={sitio.columna} /> : <View />}
          <Link href={ficha} asChild onPress={abrir('obra')}>
            <Pressable accessibilityLabel={leer}>
              <Cartela titulo={obra.titulo} detalle={detalle} ancho={sitio.columna} grande />
            </Pressable>
          </Link>
        </View>
      )}
      {alLado && !sitio.columna && (
        <View style={[estilos.lado, { width: sitio.anchoCartela, marginLeft: sitio.luz.ancho / 2 + SEPARACION }]}>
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
  columna: { position: 'absolute', top: 0, bottom: 0, alignItems: 'center', justifyContent: 'space-between', gap: 22 },
  lado: { position: 'absolute', left: '50%', bottom: 4, alignItems: 'center' },
});
