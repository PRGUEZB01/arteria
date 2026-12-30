import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { TOPE_LETRA } from '@/ui/tema';

import { estilosPapel, papel } from './papel';

/** Un botón del bar. `claro`: el que no es el principal, o lo que ya se ha oído. `menudo`: cuando hay muchos y poco sitio. */
export function Boton({ texto, alPulsar, claro, menudo, icono, etiqueta }: { texto: string; alPulsar: () => void; claro?: boolean; menudo?: boolean; icono?: ReactNode; etiqueta?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      onPress={alPulsar}
      style={({ pressed }) => [estilos.boton, claro && { backgroundColor: papel.claro }, menudo && { minHeight: 40, paddingHorizontal: 11 }, pressed && { transform: [{ translateY: 2 }], opacity: 0.9 }]}>
      {icono}
      <Text maxFontSizeMultiplier={TOPE_LETRA} style={[estilosPapel.fuerte, menudo ? { fontSize: 15, lineHeight: 20 } : { fontSize: 17, lineHeight: 22 }]}>
        {texto}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    backgroundColor: papel.ocre,
    borderWidth: 2.5,
    borderColor: papel.tinta,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 11,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 17,
    boxShadow: '0px 3px 0px #2b130a',
  },
});
