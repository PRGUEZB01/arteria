import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

interface Props {
  etiqueta: string;
  alPulsar: () => void;
  desactivado?: boolean;
  /** Para botones que se encienden y se apagan. Sin él, el botón no tiene estado. */
  activo?: boolean;
  /** Encima de una foto lleva un fondo oscuro para que siempre se distinga. */
  sobreFoto?: boolean;
  children: ReactNode;
}

/** Un icono suelto, con sitio de sobra para el dedo. */
export function BotonRedondo({ etiqueta, alPulsar, desactivado, activo, sobreFoto, children }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={activo === undefined ? undefined : { selected: activo }}
      aria-pressed={activo}
      disabled={desactivado}
      onPress={alPulsar}
      style={({ pressed }) => [estilos.boton, sobreFoto && estilos.sobreFoto, pressed && estilos.pulsado, desactivado && estilos.apagado]}>
      {children}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sobreFoto: { backgroundColor: 'rgba(11, 21, 38, 0.74)' },
  pulsado: { opacity: 0.55 },
  apagado: { opacity: 0.3 },
});
