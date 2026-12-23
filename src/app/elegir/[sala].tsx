import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CATEGORIAS, encontrarObras, piezaDeObra } from '@/data/catalogo';
import { alternarEnSala, personal, useSalaPropia } from '@/data/guardado';
import { obrasPorId } from '@/data/salas';
import { Pagina, personalEstilos } from '@/features/personal/pagina';
import { Boton } from '@/ui/boton';
import { Filtro } from '@/ui/filtro';
import { Foto } from '@/ui/foto';
import { IconoHecho } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

/** Todas las obras en pequeño, para elegir cuáles van a una sala propia. */
export default function Elegir() {
  const { sala: id } = useLocalSearchParams<{ sala: string }>();
  const router = useRouter();
  const sala = useSalaPropia(id);
  const [favoritas] = useState(() => obrasPorId(personal().favoritas));
  const [grupo, setGrupo] = useState<string>(favoritas.length ? 'favoritas' : 'todas');
  if (!sala) return <Redirect href="/coleccion" />;
  const obras = grupo === 'favoritas' ? favoritas : encontrarObras('', grupo === 'todas' ? {} : { sala: grupo }).obras;
  const n = obrasPorId(sala.obras).length;
  return (
    <View style={{ flex: 1 }}>
      <Pagina
        titulo="Añadir obras"
        volverA="/coleccion"
        cabecera={() => (
          <>
            <Text style={[personalEstilos.cuenta, { textAlign: 'center' }]}>
              A la sala «{sala.nombre}». Toca una obra para ponerla o quitarla.
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 12 }}>
              {favoritas.length > 0 && <Filtro texto="Favoritos" activo={grupo === 'favoritas'} alPulsar={() => setGrupo('favoritas')} />}
              <Filtro texto="Todas" activo={grupo === 'todas'} alPulsar={() => setGrupo('todas')} />
              {CATEGORIAS.map((c) => (
                <Filtro key={c.id} texto={c.nombre} activo={grupo === c.id} alPulsar={() => setGrupo(c.id)} />
              ))}
            </ScrollView>
          </>
        )}>
        {({ contenido }) => {
          const columnas = contenido >= 900 ? 7 : contenido >= 600 ? 5 : 3;
          const w = Math.floor((contenido - 10 * (columnas - 1)) / columnas);
          return (
            <View style={estilos.rejilla}>
              {obras.map((o) => {
                const puesta = sala.obras.includes(o.id);
                const p = piezaDeObra(o);
                const ancho = Math.round(Math.min(w - 12, (w - 12) * p.proporcion));
                const alto = Math.round(ancho / p.proporcion);
                return (
                  <Pressable
                    key={o.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: puesta }}
                    aria-checked={puesta}
                    accessibilityLabel={`${o.titulo}, de ${o.artista.nombre}`}
                    onPress={() => alternarEnSala(id, o.id)}
                    style={{ width: w }}>
                    <View style={[estilos.casilla, { height: w }, puesta && estilos.puesta]}>
                      <View style={{ width: ancho, height: alto }}>
                        <Foto pieza={p} ancho={ancho} alto={alto} />
                      </View>
                      {puesta && (
                        <View style={estilos.marca}>
                          <IconoHecho tinta={color.tinta} medida={18} />
                        </View>
                      )}
                    </View>
                    <Text style={estilos.titulo} numberOfLines={2}>
                      {o.titulo}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          );
        }}
      </Pagina>
      <View style={estilos.pie}>
        <Boton
          texto={n === 0 ? 'Listo' : n === 1 ? 'Listo, 1 obra en la sala' : `Listo, ${n} obras en la sala`}
          principal
          alPulsar={() => (router.canGoBack() ? router.back() : router.replace({ pathname: '/mi-sala/[id]', params: { id } }))}
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 14 },
  casilla: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#2b3c56',
    backgroundColor: 'rgba(9, 15, 26, 0.7)',
  },
  puesta: { borderColor: color.oroClaro, backgroundColor: '#3a2a12' },
  marca: {
    position: 'absolute',
    right: 4,
    top: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.oroClaro,
  },
  titulo: { fontFamily: letra.texto, fontSize: 13, lineHeight: 16, color: color.marfil, marginTop: 5 },
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', padding: 14, pointerEvents: 'box-none' },
});
