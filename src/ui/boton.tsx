import type { ComponentType } from 'react';
import type { ColorValue } from 'react-native';
import { Pressable, StyleSheet, Text } from 'react-native';

import { color, letra } from './tema';

interface Props {
  texto: string;
  alPulsar: () => void;
  icono?: ComponentType<{ tinta: ColorValue; medida?: number }>;
  /** Relleno en oro: la acción más importante de su grupo. */
  principal?: boolean;
  desactivado?: boolean;
  /** Más estrecho, para que varios quepan en una línea del móvil. */
  compacto?: boolean;
}

/** Botón con texto y, si hace falta, un icono. */
export function Boton({ texto, alPulsar, icono: Icono, principal, desactivado, compacto }: Props) {
  const tinta = principal ? color.tinta : color.oroClaro;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={desactivado}
      onPress={alPulsar}
      style={({ pressed }) => [
        estilos.boton,
        principal && estilos.principal,
        compacto && estilos.compacto,
        pressed && { opacity: 0.75 },
        desactivado && { opacity: 0.4 },
      ]}>
      {Icono && <Icono tinta={tinta} medida={20} />}
      <Text style={[estilos.texto, { color: tinta }]}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: color.oro,
    backgroundColor: 'rgba(9, 15, 26, 0.7)',
  },
  compacto: { paddingHorizontal: 10, gap: 6 },
  principal: { backgroundColor: color.oro },
  texto: { flexShrink: 1, fontFamily: letra.textoFuerte, fontSize: 15, lineHeight: 20, textAlign: 'center' },
});
