import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { SIN_BORDE } from './entrada';
import { IconoCerrar, IconoExplorar } from './iconos';
import { color, letra } from './tema';

interface Props {
  valor: string;
  alEscribir: (texto: string) => void;
  /** Lo que se puede buscar, mientras no se ha escrito nada. */
  pista: string;
}

/** Renglón para buscar, con su lupa y un botón para borrar lo escrito. */
export function Buscador({ valor, alEscribir, pista }: Props) {
  const [escribiendo, setEscribiendo] = useState(false);
  return (
    <View style={[estilos.caja, escribiendo && { borderBottomColor: color.cal }]}>
      <View style={estilos.lupa}>
        <IconoExplorar tinta={color.bruma} medida={20} />
      </View>
      <TextInput
        value={valor}
        onChangeText={alEscribir}
        onFocus={() => setEscribiendo(true)}
        onBlur={() => setEscribiendo(false)}
        placeholder={pista}
        placeholderTextColor={color.bruma}
        accessibilityLabel="Buscar"
        autoCorrect={false}
        returnKeyType="search"
        style={[estilos.entrada, SIN_BORDE]}
      />
      {valor !== '' && (
        <Pressable accessibilityRole="button" accessibilityLabel="Borrar lo escrito" onPress={() => alEscribir('')} style={estilos.borrar}>
          <IconoCerrar tinta={color.bruma} medida={18} />
        </Pressable>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { justifyContent: 'center', minHeight: 54, marginTop: 14, borderBottomWidth: 2, borderBottomColor: color.bruma },
  lupa: { position: 'absolute', left: 0 },
  entrada: { height: 50, paddingHorizontal: 44, minWidth: 0, fontFamily: letra.titulo, fontSize: 21, letterSpacing: -0.3, color: color.cal, textAlign: 'center' },
  borrar: { position: 'absolute', right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
