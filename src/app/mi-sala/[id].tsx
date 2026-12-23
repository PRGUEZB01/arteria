import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { alternarEnSala, borrarSala, moverEnSala, renombrarSala, usePersonal, useSalaPropia } from '@/data/guardado';
import { obrasPorId } from '@/data/salas';
import { BotonContemplar } from '@/features/contemplar/boton-contemplar';
import { Muro } from '@/features/galeria/muro';
import { Confirmar } from '@/features/personal/confirmar';
import { FilaObra } from '@/features/personal/fila-obra';
import { NombreSala } from '@/features/personal/nombre-sala';
import { Pagina, personalEstilos } from '@/features/personal/pagina';
import { cuantas } from '@/features/personal/puerta-sala';
import { avisar } from '@/ui/aviso';
import { Boton } from '@/ui/boton';
import { BotonRedondo } from '@/ui/boton-redondo';
import { IconoBajar, IconoBorrar, IconoCerrar, IconoEditar, IconoMas, IconoOrdenar, IconoSala, IconoSubir } from '@/ui/iconos';
import { color } from '@/ui/tema';

type Modo = 'ver' | 'ordenar' | 'nombre' | 'borrar';

/** Una sala propia: se recorre, se ordena, se le cambia el nombre o se borra. */
export default function MiSala() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const sala = useSalaPropia(id);
  const favoritas = usePersonal((p) => p.favoritas);
  const [modo, setModo] = useState<Modo>('ver');
  if (!sala) return <Redirect href="/coleccion" />;

  const obras = obrasPorId(sala.obras);
  const ordenando = modo === 'ordenar' && obras.length > 0;
  const elegir = () => router.push({ pathname: '/elegir/[sala]', params: { sala: id } });

  return (
    <Pagina
      titulo={sala.nombre}
      volverA="/coleccion"
      derecha={obras.length > 0 && <BotonContemplar obra={obras[0].id} sala={id} />}
      cabecera={() => (
        <View style={{ gap: 14, marginTop: 8 }}>
          <Text style={[personalEstilos.cuenta, { textAlign: 'center' }]}>{cuantas(obras.length)}</Text>
          {modo === 'nombre' ? (
            <NombreSala
              sala={sala}
              boton="Guardar"
              alAceptar={(nombre) => {
                renombrarSala(id, nombre);
                setModo('ver');
              }}
              alCancelar={() => setModo('ver')}
            />
          ) : modo === 'borrar' ? (
            <Confirmar
              texto={`¿Borrar la sala «${sala.nombre}»? Las obras siguen en la colección y tus favoritos no cambian.`}
              boton="Borrar la sala"
              alAceptar={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/coleccion');
                borrarSala(id);
                avisar('Sala borrada');
              }}
              alCancelar={() => setModo('ver')}
            />
          ) : ordenando ? (
            <View style={personalEstilos.botones}>
              <Boton texto="Terminar" principal alPulsar={() => setModo('ver')} />
            </View>
          ) : (
            <View style={[personalEstilos.botones, { justifyContent: 'center' }]}>
              {obras.length > 0 && (
                <Boton
                  texto="Recorrer en sala"
                  icono={IconoSala}
                  principal
                  alPulsar={() => router.push({ pathname: '/sala/[categoria]', params: { categoria: id } })}
                />
              )}
              <Boton texto="Añadir obras" icono={IconoMas} principal={!obras.length} alPulsar={elegir} />
              {obras.length > 0 && <Boton texto="Ordenar" compacto icono={IconoOrdenar} alPulsar={() => setModo('ordenar')} />}
              <Boton texto="Renombrar" compacto icono={IconoEditar} alPulsar={() => setModo('nombre')} />
              <Boton texto="Borrar" compacto icono={IconoBorrar} alPulsar={() => setModo('borrar')} />
            </View>
          )}
        </View>
      )}>
      {({ contenido, alto, scroll, arriba }) =>
        ordenando ? (
          <View style={estilos.columna}>
            {obras.map((obra, i) => (
              <FilaObra key={obra.id} obra={obra}>
                <BotonRedondo etiqueta={`Subir ${obra.titulo}`} desactivado={i === 0} alPulsar={() => moverEnSala(id, obra.id, -1)}>
                  <IconoSubir tinta={color.oroClaro} medida={20} />
                </BotonRedondo>
                <BotonRedondo
                  etiqueta={`Bajar ${obra.titulo}`}
                  desactivado={i === obras.length - 1}
                  alPulsar={() => moverEnSala(id, obra.id, 1)}>
                  <IconoBajar tinta={color.oroClaro} medida={20} />
                </BotonRedondo>
                <BotonRedondo etiqueta={`Quitar ${obra.titulo} de la sala`} alPulsar={() => alternarEnSala(id, obra.id)}>
                  <IconoCerrar tinta={color.oroClaro} medida={18} />
                </BotonRedondo>
              </FilaObra>
            ))}
          </View>
        ) : obras.length > 0 ? (
          <Muro obras={obras} contenido={contenido} scroll={scroll} arriba={arriba} vista={alto} />
        ) : (
          <View style={{ alignItems: 'center', gap: 16, marginTop: 24 }}>
            <Text style={[personalEstilos.cuenta, { textAlign: 'center' }]}>
              También puedes añadir obras desde cualquier sala o ficha, con el botón del cuadro colgado.
            </Text>
            {favoritas.length > 0 && (
              <Boton
                texto={favoritas.length === 1 ? 'Colgar mi obra favorita' : `Colgar mis ${favoritas.length} favoritas`}
                alPulsar={() => favoritas.forEach((o) => alternarEnSala(id, o))}
              />
            )}
          </View>
        )
      }
    </Pagina>
  );
}

const estilos = StyleSheet.create({ columna: { width: '100%', maxWidth: 640, alignSelf: 'center' } });
