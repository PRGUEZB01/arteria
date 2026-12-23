import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { usePersonal } from '@/data/guardado';
import { obrasPorId } from '@/data/salas';
import { BotonContemplar } from '@/features/contemplar/boton-contemplar';
import { Muro } from '@/features/galeria/muro';
import { Pagina, personalEstilos } from '@/features/personal/pagina';
import { cuantas } from '@/features/personal/puerta-sala';
import { Vacio } from '@/features/personal/vacio';
import { Boton } from '@/ui/boton';
import { IconoSala } from '@/ui/iconos';

/** Obras marcadas con el corazón, la última primero. */
export default function Favoritos() {
  const router = useRouter();
  const obras = obrasPorId(usePersonal((p) => p.favoritas));
  return (
    <Pagina
      titulo="Favoritos"
      derecha={obras.length > 0 && <BotonContemplar obra={obras[0].id} sala="favoritos" />}
      cabecera={() =>
        obras.length > 0 && (
          <View style={[personalEstilos.botones, { justifyContent: 'space-between', marginTop: 8 }]}>
            <Text style={personalEstilos.cuenta}>{cuantas(obras.length)}</Text>
            <Boton
              texto="Recorrer en sala"
              icono={IconoSala}
              alPulsar={() => router.push({ pathname: '/sala/[categoria]', params: { categoria: 'favoritos' } })}
            />
          </View>
        )
      }>
      {({ contenido, alto, scroll, arriba }) =>
        obras.length > 0 ? (
          <Muro obras={obras} contenido={contenido} scroll={scroll} arriba={arriba} vista={alto} />
        ) : (
          <Vacio
            ancho={contenido}
            titulo="Aún no tienes favoritos"
            texto="Toca el corazón de una obra y quedará colgada aquí. Se guarda solo en este dispositivo.">
            <Boton texto="Explorar la colección" principal alPulsar={() => router.navigate('/explorar')} />
          </Vacio>
        )
      }
    </Pagina>
  );
}
