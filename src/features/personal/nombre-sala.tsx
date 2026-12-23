import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { personal } from '@/data/guardado';
import { LARGO_NOMBRE, problemaDeNombre } from '@/data/personal';
import { Boton } from '@/ui/boton';
import { SIN_BORDE } from '@/ui/entrada';
import { color, letra } from '@/ui/tema';

interface Props {
  /** Sala que se está renombrando. Sin ella, el nombre es para una nueva. */
  sala?: { id: string; nombre: string };
  boton: string;
  alAceptar: (nombre: string) => void;
  alCancelar?: () => void;
}

/** Caja para poner nombre a una sala. Explica el problema si el nombre no vale. */
export function NombreSala({ sala, boton, alAceptar, alCancelar }: Props) {
  const [nombre, setNombre] = useState(sala?.nombre ?? '');
  const [problema, setProblema] = useState<string | null>(null);
  const aceptar = () => {
    const p = problemaDeNombre(personal(), nombre, sala?.id);
    if (p) setProblema(p);
    else alAceptar(nombre);
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={[estilos.caja, problema && { borderColor: color.oroClaro }]}>
        <TextInput
          value={nombre}
          onChangeText={(t) => {
            setNombre(t);
            setProblema(null);
          }}
          onSubmitEditing={aceptar}
          autoFocus={Boolean(alCancelar)}
          maxLength={LARGO_NOMBRE}
          placeholder="Nombre de la sala"
          placeholderTextColor={color.beige}
          accessibilityLabel="Nombre de la sala"
          returnKeyType="done"
          style={[estilos.entrada, SIN_BORDE]}
        />
      </View>
      {problema && (
        <Text style={estilos.problema} accessibilityLiveRegion="polite">
          {problema}
        </Text>
      )}
      <View style={estilos.botones}>
        <Boton texto={boton} principal alPulsar={aceptar} />
        {alCancelar && <Boton texto="Cancelar" alPulsar={alCancelar} />}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { height: 48, paddingHorizontal: 14, borderWidth: 1, borderColor: color.oroOscuro, backgroundColor: 'rgba(9, 15, 26, 0.86)' },
  entrada: { flex: 1, minWidth: 0, fontFamily: letra.texto, fontSize: 17, color: color.marfil },
  problema: { fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: color.oroClaro },
  botones: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
