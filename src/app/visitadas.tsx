import { useRouter } from 'expo-router';
import { Fragment, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { borrarVisitas, usePersonal } from '@/data/guardado';
import { diaDe } from '@/data/personal';
import { obrasPorId } from '@/data/salas';
import { Confirmar } from '@/features/personal/confirmar';
import { Corazon } from '@/features/personal/corazon';
import { FilaObra } from '@/features/personal/fila-obra';
import { Pagina, personalEstilos } from '@/features/personal/pagina';
import { Boton } from '@/ui/boton';
import { IconoBorrar, IconoSala } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

/** Obras ya visitadas, por días. */
export default function Visitadas() {
  const router = useRouter();
  const visitas = usePersonal((p) => p.visitas);
  const [borrando, setBorrando] = useState(false);
  const filas = visitas.flatMap((v) => obrasPorId([v.obra]).map((obra) => ({ obra, dia: diaDe(v.cuando) })));
  return (
    <Pagina titulo="Visitadas" volverA="/coleccion">
      {() =>
        filas.length ? (
          <View style={estilos.columna}>
            {borrando ? (
              <Confirmar
                texto="¿Borrar la lista de obras visitadas? Tus favoritos y tus salas no cambian."
                boton="Borrar la lista"
                alAceptar={() => {
                  borrarVisitas();
                  setBorrando(false);
                }}
                alCancelar={() => setBorrando(false)}
              />
            ) : (
              <View style={personalEstilos.botones}>
                <Boton
                  texto="Recorrer en sala"
                  icono={IconoSala}
                  alPulsar={() => router.push({ pathname: '/sala/[categoria]', params: { categoria: 'visitadas' } })}
                />
                <Boton texto="Borrar la lista" icono={IconoBorrar} alPulsar={() => setBorrando(true)} />
              </View>
            )}
            {filas.map(({ obra, dia }, i) => (
              <Fragment key={obra.id}>
                {dia !== filas[i - 1]?.dia && (
                  <Text style={estilos.dia} accessibilityRole="header">
                    {dia}
                  </Text>
                )}
                <FilaObra obra={obra}>
                  <Corazon obra={obra} />
                </FilaObra>
              </Fragment>
            ))}
          </View>
        ) : (
          <Text style={[personalEstilos.cuenta, { textAlign: 'center', marginTop: 30 }]}>
            Aquí aparecerán las obras cuya ficha abras o amplíes.
          </Text>
        )
      }
    </Pagina>
  );
}

const estilos = StyleSheet.create({
  columna: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  dia: {
    fontFamily: letra.titulo,
    fontSize: 24,
    lineHeight: 28,
    fontVariant: ['lining-nums'],
    color: color.oroClaro,
    marginTop: 26,
    marginBottom: 2,
  },
});
