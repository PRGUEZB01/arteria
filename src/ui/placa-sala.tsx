import { Image, StyleSheet, Text, View } from 'react-native';

import { letra } from './tema';

/** Medidas del dibujo de `placa()` en `scripts/sala.py`: lo que mide en total y lo que ocupa su sombra a cada lado. */
const DIBUJO = { ancho: 320, alto: 112, aire: 12 };

/** Placa de latón atornillada a la pared con el nombre de la sala, grabado. `ancho` es el del metal, sin la sombra. */
export function PlacaSala({ nombre, ancho }: { nombre: string; ancho: number }) {
  const k = ancho / (DIBUJO.ancho - DIBUJO.aire * 2);
  const cuerpo = (nombre.length <= 10 ? 38 : nombre.length <= 16 ? 33 : nombre.length <= 24 ? 23 : 19) * k;
  const dibujo = { width: DIBUJO.ancho * k, height: DIBUJO.alto * k };
  return (
    <View style={{ ...dibujo, margin: -DIBUJO.aire * k }} aria-hidden>
      <Image source={require('@/assets/ambiente/placa.webp')} style={[StyleSheet.absoluteFill, dibujo]} resizeMode="stretch" />
      {/* El metal está dos puntos por encima del centro del dibujo, por la sombra. */}
      <View style={[estilos.campo, { paddingHorizontal: 44 * k, paddingBottom: 4 * k }]}>
        <Text style={[estilos.nombre, { fontSize: cuerpo, lineHeight: cuerpo * 1.08 }]} numberOfLines={2}>
          {nombre}
        </Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  nombre: {
    fontFamily: letra.titulo,
    letterSpacing: -0.6,
    color: '#2b1808',
    textAlign: 'center',
    // El canto de abajo de cada letra recoge la luz: así se ve grabada.
    textShadowColor: 'rgba(255, 233, 172, 0.95)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 0.5,
  },
});
