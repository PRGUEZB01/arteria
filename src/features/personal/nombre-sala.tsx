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
      <View style={[estilos.caja, problema && { borderBottomColor: color.luz }]}>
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
          placeholderTextColor={color.bruma}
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
  caja: { height: 52, borderBottomWidth: 2, borderBottomColor: color.bruma },
  entrada: { flex: 1, minWidth: 0, fontFamily: letra.titulo, fontSize: 24, letterSpacing: -0.4, color: color.cal, textAlign: 'center' },
  problema: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, color: color.luz, textAlign: 'center' },
  botones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 24, marginTop: 6 },
});
