import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { recorridoCompleto } from '@/data/catalogo';
import { crearSala, usePersonal } from '@/data/guardado';
import { obrasPorId } from '@/data/salas';
import { ObrasEnFila } from '@/features/ficha/obras-en-fila';
import { ficha } from '@/features/ficha/partes';
import { NombreSala } from '@/features/personal/nombre-sala';
import { Pagina, personalEstilos } from '@/features/personal/pagina';
import { PuertaSala } from '@/features/personal/puerta-sala';
import { sePuedeGuardar } from '@/features/sin-internet/guardado';
import { Boton } from '@/ui/boton';
import { IconoDescargar, IconoMas } from '@/ui/iconos';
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
        const ancho = Math.floor((contenido - 26 * (columnas - 1)) / columnas);
        return (
          <View style={{ gap: 48, paddingTop: 10 }}>
            <View style={{ gap: 16 }}>
              {salas.length > 0 ? (
                <>
                  <View style={personalEstilos.botones}>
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
              <View style={personalEstilos.botones}>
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
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ficha.seguidas}>
                  <ObrasEnFila obras={visitadas.slice(0, 8)} seguidas />
                </ScrollView>
              )}
            </View>

            {sePuedeGuardar && (
              <View style={estilos.primera}>
                <Text style={personalEstilos.subtitulo} accessibilityRole="header">
                  Sin internet
                </Text>
                <Text style={estilos.texto}>Guarda las salas, los cuadros y la música para verlo todo aunque no tengas conexión.</Text>
                <Boton texto="Guardar para verlo sin internet" icono={IconoDescargar} alPulsar={() => router.push('/sin-internet')} />
              </View>
            )}

            <View>
              <Text style={personalEstilos.nota}>Tus favoritos y tus salas son solo tuyos: nadie más los ve ni pasan a otro móvil.</Text>
              <Link href="/creditos" style={[estilos.enlace, { alignSelf: 'center' }]}>
                Créditos
              </Link>
            </View>
          </View>
        );
      }}
    </Pagina>
  );
}

const estilos = StyleSheet.create({
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 26 },
  primera: { gap: 10, width: '100%', maxWidth: 560, alignSelf: 'center' },
  texto: { fontFamily: letra.texto, fontSize: 18, lineHeight: 26, color: color.bruma, textAlign: 'center' },
  enlace: { fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 21, paddingVertical: 12, color: color.cal, textDecorationLine: 'underline', textAlign: 'center' },
});
