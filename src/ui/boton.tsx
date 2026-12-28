import type { ComponentType } from 'react';
import type { ColorValue } from 'react-native';
import { Pressable, StyleSheet, Text } from 'react-native';

import { color, letra } from './tema';

interface Props {
  texto: string;
  alPulsar: () => void;
  icono?: ComponentType<{ tinta: ColorValue; medida?: number }>;
  /** Relleno claro: la acción más importante de su grupo. Las demás son texto sobre la pared. */
  principal?: boolean;
  desactivado?: boolean;
  /** Letra algo menor, para que varios quepan en una línea del móvil. */
  compacto?: boolean;
}

/** Botón con texto y, si hace falta, un icono. Sin icono, el subrayado dice que se puede tocar. */
export function Boton({ texto, alPulsar, icono: Icono, principal, desactivado, compacto }: Props) {
  const tinta = principal ? color.tinta : color.cal;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={desactivado}
      onPress={alPulsar}
      style={({ pressed }) => [
        estilos.boton,
        principal && estilos.principal,
        pressed && { opacity: 0.75 },
        desactivado && { opacity: 0.4 },
      ]}>
      {Icono && <Icono tinta={tinta} medida={principal ? 20 : 22} />}
      <Text style={[estilos.texto, compacto && { fontSize: 15 }, { color: tinta }, !principal && !Icono && estilos.subrayado]}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 44, paddingVertical: 8 },
  principal: { minHeight: 48, paddingHorizontal: 20, backgroundColor: color.cal },
  texto: { flexShrink: 1, fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 21, textAlign: 'center' },
  subrayado: { textDecorationLine: 'underline' },
});
