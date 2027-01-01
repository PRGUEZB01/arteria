import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { piezaDeObra } from '@/data/catalogo';
import type { ObraCompleta } from '@/data/tipos';
import { Cuadro } from '@/ui/cuadro';
import { useDialogo } from '@/ui/dialogo';
import { IconoBajar } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';

import { autorEnCartela } from './medidas';

const FILA = 74;

interface Props {
  obras: ObraCompleta[];
  /** La que se está viendo. */
  actual: number;
  abajo: number;
  alto: number;
  alElegir: (indice: number) => void;
  /** Con el móvil en horizontal va debajo de la cartela, y no en el centro. */
  sitio?: { left: number; right: number };
}

/** «3 de 26»: al tocarlo se abre la lista de la sala, para ir directo a una obra sin pasar por las demás. */
export function ElegirHoja(props: Props) {
  const { obras, actual, abajo, sitio } = props;
  const [abierta, setAbierta] = useState(false);
  const cuantas = `${actual + 1} de ${obras.length}`;
  if (obras.length < 2) return <Text style={[estilos.cuenta, estilos.sitio, { bottom: abajo + 32 }, sitio]}>{cuantas}</Text>;
  return (
    <>
      <View style={[estilos.sitio, { bottom: abajo + 21, pointerEvents: 'box-none' }, sitio]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${cuantas}. Elegir obra`}
          accessibilityState={{ expanded: abierta }}
          onPress={() => setAbierta(true)}
          style={({ pressed }) => [estilos.boton, pressed && { opacity: 0.7 }]}>
          <Text style={estilos.cuenta} accessibilityLiveRegion="polite">
            {cuantas}
          </Text>
          <View style={{ transform: [{ rotate: '180deg' }] }}>
            <IconoBajar tinta={color.cal} medida={18} />
          </View>
        </Pressable>
      </View>
      {abierta && <Lista {...props} cerrar={() => setAbierta(false)} />}
    </>
  );
}

function Lista({ obras, actual, abajo, alto, sitio, alElegir, cerrar }: Props & { cerrar: () => void }) {
  const caja = useRef<ComponentRef<typeof ScrollView>>(null);
  const dialogo = useDialogo('Elegir obra', cerrar);
  const cabe = sitio ? Math.min(obras.length * FILA, alto - 28) : Math.min(obras.length * FILA, alto * 0.62, alto - 150);
  // Se abre por la obra que se está viendo.
  useEffect(() => {
    caja.current?.scrollTo({ y: Math.max(0, actual * FILA - (cabe - FILA) / 2), animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={estilos.todo}>
      <Pressable accessibilityLabel="Cerrar la lista" onPress={cerrar} style={estilos.fondo} />
      <Animated.View entering={FadeInDown.duration(220)} style={[estilos.hoja, { bottom: sitio ? 14 : abajo + 70 }]} {...dialogo}>
        <ScrollView ref={caja} style={{ height: cabe }} showsVerticalScrollIndicator={false}>
          {obras.map((o, i) => (
            <Pressable
              key={o.id}
              accessibilityRole="button"
              accessibilityLabel={`${i + 1}. ${o.titulo}, ${autorEnCartela(o)}`}
              accessibilityState={{ selected: i === actual }}
              onPress={() => {
                cerrar();
                if (i !== actual) alElegir(i);
              }}
              style={({ pressed }) => [estilos.fila, i === actual && estilos.elegida, pressed && { opacity: 0.7 }]}>
              <Text style={[estilos.numero, i === actual && { color: color.luz }]}>{i + 1}</Text>
              <View style={estilos.foto}>
                <Cuadro pieza={piezaDeObra(o)} ancho={56} alto={58} grosor={5} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.titulo} numberOfLines={2}>
                  {o.titulo_corto ?? o.titulo}
                </Text>
                <Text style={estilos.autor} numberOfLines={1}>
                  {autorEnCartela(o)}
                </Text>
              </View>
              {/* Lo mismo que ocupa el número, para que el texto quede centrado. */}
              <View style={{ width: 8 }} />
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  sitio: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  boton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 44, paddingHorizontal: 16 },
  cuenta: { fontFamily: letra.texto, fontSize: 17, lineHeight: 22, color: color.cal, textAlign: 'center' },
  todo: { ...StyleSheet.absoluteFill, zIndex: 5 },
  fondo: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(4, 8, 18, 0.5)' },
  hoja: { position: 'absolute', alignSelf: 'center', width: '92%', maxWidth: 400, backgroundColor: color.hoja, borderWidth: 1, borderColor: color.linea, overflow: 'hidden' },
  fila: { height: FILA, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: color.linea },
  elegida: { backgroundColor: 'rgba(255, 223, 159, 0.1)' },
  numero: { width: 26, fontFamily: letra.titulo, fontSize: 18, lineHeight: 22, color: color.bruma, textAlign: 'center' },
  foto: { width: 58, alignItems: 'center' },
  titulo: { fontFamily: letra.titulo, fontSize: 18, lineHeight: 20, letterSpacing: -0.3, color: color.cal, textAlign: 'center' },
  autor: { fontFamily: letra.texto, fontSize: 15, lineHeight: 19, color: color.bruma, textAlign: 'center' },
});
