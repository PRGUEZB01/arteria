import { Redirect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { instalar, type Modo, useInstalar } from '@/features/instalar/instalar';
import { Boton } from '@/ui/boton';
import { color, letra } from '@/ui/tema';
import { Ventana } from '@/ui/ventana';

const PASOS: Record<Exclude<Modo, 'no' | 'directo'>, string[]> = {
  iphone: [
    'En Safari, toca los tres puntos y después «Compartir». En algunos iPhone, el botón de compartir ya se ve abajo.',
    'Baja por la lista y toca «Añadir a pantalla de inicio».',
    'Toca «Añadir».',
  ],
  android: [
    'Toca los tres puntos del navegador, arriba a la derecha.',
    'Elige «Instalar aplicación» o «Añadir a pantalla de inicio».',
    'Confirma y busca el cuadro dorado entre tus aplicaciones.',
  ],
};

/** Cómo poner la app en el móvil cuando el navegador no lo hace con un toque. */
export default function Instalar() {
  const modo = useInstalar();
  if (modo === 'no') return <Redirect href="/" />;
  return (
    <Ventana titulo="Llévala en tu móvil" detalle="Tendrá su propio icono y se abrirá a pantalla completa.">
      {modo === 'directo' ? (
        <Boton principal texto="Añadir ahora" alPulsar={instalar} />
      ) : (
        <>
          {PASOS[modo].map((paso, i) => (
            <View key={paso} style={estilos.paso}>
              <Text style={estilos.numero}>{i + 1}</Text>
              <Text style={estilos.texto}>{paso}</Text>
            </View>
          ))}
          <Text style={estilos.nota}>
            Si la has abierto desde otra aplicación, como Instagram, ábrela antes en {modo === 'iphone' ? 'Safari' : 'Chrome'}.
          </Text>
        </>
      )}
    </Ventana>
  );
}

const estilos = StyleSheet.create({
  paso: { alignItems: 'center', gap: 2 },
  numero: { fontFamily: letra.titulo, fontSize: 22, lineHeight: 27, color: color.bruma, textAlign: 'center' },
  texto: { fontFamily: letra.texto, fontSize: 18, lineHeight: 26, color: color.cal, textAlign: 'center' },
  nota: { fontFamily: letra.texto, fontSize: 16, lineHeight: 23, color: color.bruma, textAlign: 'center' },
});
