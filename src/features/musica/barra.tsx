import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { reloj } from '@/data/musica';
import { color, letra } from '@/ui/tema';

interface Props {
  segundo: number;
  total: number;
  alMover: (segundo: number) => void;
}
const PASO = 10;

/** Por dónde va la pieza. Se arrastra o se toca para saltar a otro momento. */
export function Barra({ segundo, total, alMover }: Props) {
  const [ancho, setAncho] = useState(1);
  const [dedo, setDedo] = useState<number | null>(null);
  const ahora = dedo ?? Math.min(total, Math.max(0, segundo));
  const en = (x: number) => Math.max(0, Math.min(1, x / ancho)) * total;
  const mover = (paso: number) => alMover(Math.max(0, Math.min(total - 1, segundo + paso)));
  // Solo existe en el navegador: las flechas del teclado mueven la barra.
  const teclas: object = {
    tabIndex: 0,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      mover(e.key === 'ArrowRight' ? PASO : -PASO);
    },
  };
  return (
    <View style={{ gap: 2 }}>
      <View
        accessible
        role="slider"
        accessibilityLabel="Momento de la pieza"
        accessibilityValue={{ min: 0, max: Math.round(total), now: Math.round(ahora), text: `${reloj(ahora)} de ${reloj(total)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => mover(e.nativeEvent.actionName === 'increment' ? PASO : -PASO)}
        onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => setDedo(en(e.nativeEvent.locationX))}
        onResponderMove={(e) => setDedo(en(e.nativeEvent.locationX))}
        onResponderRelease={(e) => {
          alMover(en(e.nativeEvent.locationX));
          setDedo(null);
        }}
        onResponderTerminate={() => setDedo(null)}
        {...(Platform.OS === 'web' ? teclas : null)}
        style={[estilos.zona, Platform.OS === 'web' && ({ cursor: 'pointer', touchAction: 'none' } as object)]}>
        <View style={estilos.via} />
        <View style={[estilos.hecho, { width: `${(ahora / total) * 100}%` }]} />
        <View style={[estilos.bola, { left: `${(ahora / total) * 100}%` }]} />
      </View>
      <View style={estilos.tiempos}>
        <Text style={estilos.tiempo}>{reloj(ahora)}</Text>
        <Text style={estilos.tiempo}>{reloj(total)}</Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  zona: { height: 32, justifyContent: 'center' },
  // Lo de dentro no recibe toques: así la posición del dedo se mide siempre desde el principio de la barra.
  via: { height: 4, backgroundColor: color.linea, pointerEvents: 'none' },
  hecho: { position: 'absolute', left: 0, height: 4, backgroundColor: color.cal, pointerEvents: 'none' },
  bola: {
    position: 'absolute',
    width: 16,
    height: 16,
    marginLeft: -8,
    borderRadius: 8,
    backgroundColor: color.cal,
    pointerEvents: 'none',
  },
  tiempos: { flexDirection: 'row', justifyContent: 'space-between' },
  tiempo: { fontFamily: letra.texto, fontSize: 14, lineHeight: 18, color: color.bruma, textAlign: 'center' },
});
