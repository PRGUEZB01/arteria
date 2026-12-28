import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { obraPorId } from '@/data/catalogo';
import { alternarEnSala, crearSala, usePersonal } from '@/data/guardado';
import { limpiarNombre } from '@/data/personal';
import { obrasPorId } from '@/data/salas';
import { NombreSala } from '@/features/personal/nombre-sala';
import { cuantas } from '@/features/personal/puerta-sala';
import { avisar } from '@/ui/aviso';
import { Boton } from '@/ui/boton';
import { IconoHecho, IconoMas } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';
import { Ventana } from '@/ui/ventana';

/** Ventana para poner una obra en una o varias salas propias. */
export default function Guardar() {
  const { obra: id } = useLocalSearchParams<{ obra: string }>();
  const router = useRouter();
  const salas = usePersonal((p) => p.salas);
  const [creando, setCreando] = useState(false);
  const obra = obraPorId(id);
  if (!obra) return <Redirect href="/" />;
  const crear = (nombre: string) => {
    crearSala(nombre, [id]);
    avisar(`Añadida a «${limpiarNombre(nombre)}»`);
    if (router.canGoBack()) router.back();
    else router.replace('/coleccion');
  };
  return (
    <Ventana titulo="Mi colección" detalle={obra.titulo}>
      {salas.length > 0 && (
        <View>
          {salas.map((s) => {
            const puesta = s.obras.includes(id);
            return (
              <Pressable
                key={s.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: puesta }}
                aria-checked={puesta}
                accessibilityLabel={s.nombre}
                onPress={() => alternarEnSala(s.id, id)}
                style={estilos.sala}>
                <View style={[estilos.casilla, puesta && estilos.puesta]}>{puesta && <IconoHecho tinta={color.tinta} medida={20} />}</View>
                <Text style={estilos.nombre} numberOfLines={1}>
                  {s.nombre}
                </Text>
                <Text style={estilos.cuenta}>{cuantas(obrasPorId(s.obras).length)}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {!salas.length && <Text style={estilos.texto}>Ponle nombre a tu primera sala y esta obra será la primera en colgarse.</Text>}
      {creando || !salas.length ? (
        <NombreSala boton="Crear y añadir" alAceptar={crear} alCancelar={salas.length ? () => setCreando(false) : undefined} />
      ) : (
        <Boton texto="Nueva sala" icono={IconoMas} alPulsar={() => setCreando(true)} />
      )}
    </Ventana>
  );
}

const estilos = StyleSheet.create({
  sala: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 },
  casilla: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color.bruma },
  puesta: { backgroundColor: color.luz, borderColor: color.luz },
  nombre: { flex: 1, fontFamily: letra.titulo, fontSize: 21, lineHeight: 26, letterSpacing: -0.3, color: color.cal, textAlign: 'center' },
  cuenta: { fontFamily: letra.texto, fontSize: 16, color: color.bruma, textAlign: 'center' },
  texto: { fontFamily: letra.texto, fontSize: 17, lineHeight: 25, color: color.bruma, textAlign: 'center' },
});
