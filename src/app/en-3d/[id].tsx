import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { obraPorId } from '@/data/catalogo';
import { EsculturaGirable } from '@/features/escultura/girable';
import { type Bulto, bultoDe, modeloDe } from '@/features/escultura/modelos';
import { Rodeable } from '@/features/escultura/rodeable';
import { Columnas, ParedFondo, Polvo, Tarima } from '@/features/sala/ambiente';
import { alturas, colocarEnPeana } from '@/features/sala/medidas';
import { BotonRedondo } from '@/ui/boton-redondo';
import { Foco } from '@/ui/foco';
import { useHueco } from '@/ui/hueco';
import { IconoAnterior } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

interface EscenaProps {
  bulto: Bulto;
  titulo: string;
  detalle: string;
  vista: number;
  alto: number;
  margenArriba: number;
}

/** La sala de siempre con una sola escultura, en su pedestal con volumen. */
function EnSala({ bulto, titulo, detalle, vista, alto, margenArriba }: EscenaProps) {
  const x = useSharedValue(0);
  const { techo, altoSuelo, altoSala, altoPared } = alturas(alto, margenArriba);
  const { foto, pedestal, arriba } = colocarEnPeana(bulto, { ancho: vista, alto: altoSala, altoPared });
  return (
    <>
      <View style={estilos.fondo}>
        <Tarima techo x={x} ancho={vista} alto={techo} largoSala={0} />
        <ParedFondo x={x} ancho={vista} alto={altoPared} largoSala={0} />
        <Tarima x={x} ancho={vista} alto={altoSuelo} largoSala={0} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: techo, height: altoSala }}>
        <View style={estilos.fondo}>
          <Foco x={vista / 2} alto={altoSala} centroY={arriba + foto.alto / 2} anchoObra={foto.ancho} altoObra={foto.alto} sueloY={altoPared} />
        </View>
        <Rodeable bulto={bulto} arriba={arriba} escultura={foto} pedestal={pedestal} titulo={titulo} detalle={detalle} conCartela={pedestal.ancho >= 230} />
      </View>
      <Polvo ancho={vista} alto={alto} />
      <View style={estilos.fondo}>
        <Columnas x={x} vista={vista} arriba={techo - 10} alto={altoSala + 10 - altoSuelo * 0.34} paradas={1} />
      </View>
    </>
  );
}

/** Una escultura en 3D, para girarla con el dedo. Se llega desde su ficha. */
export default function En3D() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const [hueco, medir] = useHueco();
  const obra = obraPorId(id);
  const modelo = modeloDe(id);
  const bulto = bultoDe(id);
  if (!obra || (!modelo && !bulto)) return <Redirect href={obra ? { pathname: '/obra/[id]', params: { id } } : '/'} />;
  const volver = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/obra/[id]', params: { id } }));
  const bajo = hueco.alto < 480;
  return (
    <View style={estilos.pagina} onLayout={medir}>
      {hueco.alto > 0 &&
        (bulto ? (
          <EnSala
            bulto={bulto}
            titulo={obra.titulo}
            detalle={`${obra.artista.nombre}${obra.fecha ? `, ${obra.fecha}` : ''}`}
            vista={hueco.ancho}
            alto={hueco.alto}
            margenArriba={margen.top}
          />
        ) : (
          modelo && (
            <View style={{ flex: 1, marginBottom: margen.bottom + (bajo ? 36 : 70) }}>
              <EsculturaGirable modelo={modelo} descripcion={`${obra.titulo}, ${obra.artista.nombre}`} />
            </View>
          )
        ))}
      <Text style={[estilos.ayuda, { bottom: margen.bottom + (bajo ? 8 : 26) }]}>
        {bulto
          ? 'Arrastra para rodearla. La figura es una foto; el volumen es del pedestal.'
          : 'Arrastra para girarla. El volumen está calculado a partir de la foto: es una aproximación.'}
      </Text>
      <View style={[estilos.cabecera, { top: margen.top + (bajo ? -5 : 7) }]}>
        <BotonRedondo etiqueta="Volver a la ficha" alPulsar={volver}>
          <IconoAnterior tinta={color.cal} />
        </BotonRedondo>
        <Text style={estilos.titulo} accessibilityRole="header" numberOfLines={1}>
          {bulto && !bajo ? 'En 3D' : obra.titulo}
        </Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: '#0a1322', overflow: 'hidden' },
  fondo: { ...StyleSheet.absoluteFill, pointerEvents: 'none', overflow: 'hidden' },
  cabecera: { position: 'absolute', left: 6, right: 6, flexDirection: 'row', alignItems: 'center', pointerEvents: 'box-none' },
  titulo: {
    position: 'absolute',
    left: 52,
    right: 52,
    fontFamily: letra.titulo,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.5,
    color: color.cal,
    textAlign: 'center',
    pointerEvents: 'none',
  },
  ayuda: {
    position: 'absolute',
    left: 20,
    right: 20,
    fontFamily: letra.texto,
    fontSize: 15,
    lineHeight: 20,
    color: color.cal,
    textAlign: 'center',
    pointerEvents: 'none',
  },
});
