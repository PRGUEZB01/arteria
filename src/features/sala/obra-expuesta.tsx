import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { piezaDeObra } from '@/data/catalogo';
import type { ObraCompleta } from '@/data/tipos';
import { Cartela } from '@/ui/cartela';
import { Foto } from '@/ui/foto';
import { Marco } from '@/ui/marco';

import { CartelSala } from './cartel-sala';
import { autorEnCartela, type Colocacion, enCartela, SEPARACION } from './medidas';

interface Props {
  obra: ObraCompleta;
  sitio: Colocacion;
  /** Si es la que se está mirando. */
  activa: boolean;
  /** Nombre de la sala, que con el móvil en horizontal va encima de la cartela. */
  sala?: string;
  /** La sala decide qué obra se abre: siempre la que está en el centro. */
  alAbrir: (que: 'visor' | 'obra') => void;
}

/** Una obra en su sitio, con su marco y su cartela. Al pulsarla se abre el visor. */
export function ObraExpuesta({ obra, sitio, activa, sala, alAbrir }: Props) {
  const { foto, alLado } = sitio;
  const abrir = (que: 'visor' | 'obra') => (e: { preventDefault: () => void }) => {
    e.preventDefault();
    alAbrir(que);
  };
  const detalle = `${autorEnCartela(obra)}${obra.fecha ? `, ${obra.fecha}` : ''}`;
  const etiqueta = `Ver de cerca: ${obra.titulo}, de ${obra.artista.nombre}`;
  const leer = `${obra.titulo}. ${detalle}. Leer ficha`;
  const ficha = { pathname: '/obra/[id]', params: { id: obra.id } } as const;
  const pieza = piezaDeObra(obra);
  const titulo = enCartela(obra, sitio.anchoCartela);

  return (
    <View style={estilos.centrado}>
      <Link href={{ pathname: '/visor/[id]', params: { id: obra.id } }} asChild onPress={abrir('visor')}>
        <Pressable accessibilityLabel={etiqueta}>
          <Marco ancho={foto.ancho} alto={foto.alto} grosor={sitio.grosor} modelo={pieza.marco}>
            <Foto pieza={pieza} ancho={foto.ancho} alto={foto.alto} grande primero={activa} />
          </Marco>
        </Pressable>
      </Link>
      {!alLado && (
        <View style={estilos.pie}>
          <Link href={ficha} asChild onPress={abrir('obra')}>
            <Pressable accessibilityLabel={leer}>
              <Cartela titulo={titulo} detalle={detalle} ancho={sitio.anchoCartela} />
            </Pressable>
          </Link>
        </View>
      )}
      {sitio.amplia && (
        <View style={[estilos.amplia, { right: sitio.luz.ancho + sitio.amplia.calle, bottom: sitio.amplia.abajo }]}>
          <Link href={ficha} asChild onPress={abrir('obra')}>
            <Pressable accessibilityLabel={leer}>
              <Cartela titulo={obra.titulo} detalle={detalle} ancho={sitio.anchoCartela} pequena />
            </Pressable>
          </Link>
        </View>
      )}
      {sitio.tumbada && (
        <View style={[estilos.tumbada, { left: sitio.tumbada.izquierda, top: sitio.tumbada.arriba, height: sitio.tumbada.alto }]}>
          {sala && <CartelSala nombre={sala} ancho={sitio.anchoCartela} />}
          <Link href={ficha} asChild onPress={abrir('obra')}>
            <Pressable accessibilityLabel={leer}>
              <Cartela titulo={titulo} detalle={detalle} ancho={sitio.anchoCartela} lineas={5} />
            </Pressable>
          </Link>
        </View>
      )}
      {alLado && !sitio.amplia && !sitio.tumbada && (
        <View style={[estilos.lado, { width: sitio.anchoCartela, marginLeft: sitio.luz.ancho / 2 + SEPARACION }]}>
          <Link href={ficha} asChild onPress={abrir('obra')}>
            <Pressable accessibilityLabel={leer}>
              <Cartela titulo={titulo} detalle={detalle} ancho={sitio.anchoCartela} />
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
  amplia: { position: 'absolute' },
  tumbada: { position: 'absolute', justifyContent: 'center' },
  lado: { position: 'absolute', left: '50%', bottom: 4, alignItems: 'center' },
});
