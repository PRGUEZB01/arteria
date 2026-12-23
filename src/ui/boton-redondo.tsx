import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

interface Props {
  etiqueta: string;
  alPulsar: () => void;
  desactivado?: boolean;
  /** Para botones que se encienden y se apagan. Sin él, el botón no tiene estado. */
  activo?: boolean;
  children: ReactNode;
}

export function BotonRedondo({ etiqueta, alPulsar, desactivado, activo, children }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={activo === undefined ? undefined : { selected: activo }}
      aria-pressed={activo}
      disabled={desactivado}
      onPress={alPulsar}
      style={({ pressed }) => [estilos.boton, activo && estilos.activo, pressed && estilos.pulsado, desactivado && estilos.apagado]}>
      {children}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(9, 15, 26, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(194, 154, 82, 0.55)',
  },
  activo: { backgroundColor: '#3a2a12', borderColor: '#f3dfa8' },
  pulsado: { backgroundColor: '#2d190e' },
  apagado: { opacity: 0.35 },
});
