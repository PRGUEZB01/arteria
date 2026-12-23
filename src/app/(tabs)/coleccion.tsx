import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { recorridoCompleto } from '@/data/catalogo';
import { crearSala, usePersonal } from '@/data/guardado';
import { obrasPorId } from '@/data/salas';
import { ObrasEnFila } from '@/features/ficha/obras-en-fila';
import { NombreSala } from '@/features/personal/nombre-sala';
import { Pagina, personalEstilos } from '@/features/personal/pagina';
import { PuertaSala } from '@/features/personal/puerta-sala';
import { Boton } from '@/ui/boton';
import { IconoMas } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

/** Espacio personal: las salas que hace cada uno y las obras que ya ha visitado. */
export default function Coleccion() {
  const router = useRouter();
  const salas = usePersonal((p) => p.salas);
  const visitadas = obrasPorId(usePersonal((p) => p.visitas).map((v) => v.obra));
  const [creando, setCreando] = useState(false);
  const crear = (nombre: string) => {
    const id = crearSala(nombre);
    setCreando(false);
    router.push({ pathname: '/mi-sala/[id]', params: { id } });
  };
  return (
    <Pagina titulo="Mi colección">
      {({ contenido }) => {
        const columnas = contenido >= 640 ? 2 : 1;
        const ancho = Math.floor((contenido - 16 * (columnas - 1)) / columnas);
        return (
          <View style={{ gap: 38 }}>
            <View style={{ gap: 16 }}>
              {salas.length > 0 ? (
                <>
                  <View style={[personalEstilos.botones, { justifyContent: 'space-between' }]}>
                    <Text style={personalEstilos.subtitulo} accessibilityRole="header">
                      Mis salas
                    </Text>
                    {!creando && <Boton texto="Nueva sala" icono={IconoMas} alPulsar={() => setCreando(true)} />}
                  </View>
                  {creando && <NombreSala boton="Crear la sala" alAceptar={crear} alCancelar={() => setCreando(false)} />}
                  <View style={estilos.rejilla}>
                    {salas.map((s) => (
                      <PuertaSala key={s.id} sala={s} ancho={ancho} />
                    ))}
                  </View>
                </>
              ) : (
                <View style={estilos.primera}>
                  <Text style={personalEstilos.subtitulo} accessibilityRole="header">
                    Monta tu primera sala
                  </Text>
                  <Text style={estilos.texto}>
                    Ponle un nombre, elige las obras y recórrela como cualquier otra sala de la casa. Puedes hacer todas las que quieras.
                  </Text>
                  <NombreSala boton="Crear la sala" alAceptar={crear} />
                </View>
              )}
            </View>

            <View>
              <View style={[personalEstilos.botones, { justifyContent: 'space-between' }]}>
                <Text style={personalEstilos.subtitulo} accessibilityRole="header">
                  Visitadas
                </Text>
                {visitadas.length > 0 && (
                  <Link href="/visitadas" style={estilos.enlace}>
                    Ver todas
                  </Link>
                )}
              </View>
              <Text style={personalEstilos.cuenta}>
                {visitadas.length
                  ? `Has visitado ${visitadas.length} de las ${recorridoCompleto().length} obras.`
                  : 'Aquí aparecerán las obras cuya ficha abras o amplíes.'}
              </Text>
              {visitadas.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <ObrasEnFila obras={visitadas.slice(0, 8)} seguidas />
                </ScrollView>
              )}
            </View>

            <View>
              <Text style={personalEstilos.nota}>
                Tus favoritos, salas y visitas se guardan solo en este dispositivo. Nadie más los ve y no pasan a otro móvil u ordenador.
              </Text>
              <Link href="/creditos" style={[estilos.enlace, { alignSelf: 'flex-start' }]}>
                Créditos y licencias
              </Link>
            </View>
          </View>
        );
      }}
    </Pagina>
  );
}

const estilos = StyleSheet.create({
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  primera: { gap: 12, padding: 18, borderWidth: 1, borderColor: color.oroOscuro, backgroundColor: 'rgba(9, 18, 33, 0.72)' },
  texto: { fontFamily: letra.texto, fontSize: 17, lineHeight: 25, color: color.marfil },
  enlace: {
    fontFamily: letra.textoFuerte,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 12,
    color: color.oroClaro,
    textDecorationLine: 'underline',
  },
});
