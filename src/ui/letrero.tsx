import { Image, StyleSheet, Text, View } from 'react-native';

import { letra } from './tema';

/** Medidas del dibujo de `letrero()` en `scripts/sala.py`. */
const DIBUJO = { ancho: 196, alto: 318, eje: 74, pie: 294, panel: { ancho: 116, alto: 84, abajo: 104, ladeo: 11 } };
/** Del suelo al canto de arriba. */
const ALTURA = DIBUJO.pie - DIBUJO.panel.abajo + DIBUJO.panel.alto;
/** El panel está en perspectiva: su letra se tumba lo mismo que él. */
const TUMBADA = `${((Math.atan(DIBUJO.panel.ladeo / DIBUJO.panel.alto) * 180) / Math.PI).toFixed(2)}deg`;

/** Letras de la línea más larga si las palabras se reparten en `n` líneas. */
function repartir(palabras: string[], n: number) {
  for (let cabe = 1; ; cabe++) {
    let lineas = 1;
    let van = -1;
    for (const { length } of palabras) {
      if (van + 1 + length > cabe && van >= 0) [lineas, van] = [lineas + 1, -1];
      van += 1 + length;
    }
    if (lineas <= n) return cabe;
  }
}

/** La letra más grande con la que cabe el nombre, en tres líneas como mucho. */
function componer(nombre: string) {
  const palabras = nombre.split(' ');
  const larga = Math.max(...palabras.map((p) => p.length));
  // A cada letra le toca, de media, algo más de medio cuerpo de ancho.
  const enLineas = (n: number) => Math.min(96 / 0.56 / Math.max(larga, repartir(palabras, n)), [23, 20, 15][n - 1]);
  const lineas = [1, 2, 3].reduce((mejor, n) => (n <= palabras.length && enLineas(n) > enLineas(mejor) + 1 ? n : mejor), 1);
  return Math.max(10, enLineas(lineas));
}

/** Letrero de pie, de latón, con el nombre de la sala grabado. `x` y `pie` dicen en qué punto del suelo se apoya. */
export function Letrero({ nombre, x, pie, altura }: { nombre: string; x: number; pie: number; altura: number }) {
  const k = altura / ALTURA;
  const { panel } = DIBUJO;
  const cuerpo = componer(nombre);
  const dibujo = { width: DIBUJO.ancho * k, height: DIBUJO.alto * k };
  return (
    <View style={[estilos.letrero, { ...dibujo, left: Math.round(x - DIBUJO.eje * k), top: Math.round(pie - DIBUJO.pie * k) }]} aria-hidden>
      <Image source={require('@/assets/ambiente/letrero.webp')} style={[StyleSheet.absoluteFill, dibujo]} resizeMode="stretch" />
      <View
        style={[
          estilos.panel,
          {
            left: (DIBUJO.eje - panel.ladeo / 2 - panel.ancho / 2) * k,
            top: (panel.abajo - panel.alto) * k,
            width: panel.ancho * k,
            height: panel.alto * k,
            paddingHorizontal: 9 * k,
            transform: [{ skewX: TUMBADA }],
          },
        ]}
      >
        <Text style={[estilos.grabado, { fontFamily: letra.texto, fontSize: 13 * k, lineHeight: 15 * k }]}>Sala</Text>
        <Text style={[estilos.grabado, { fontFamily: letra.titulo, fontSize: cuerpo * k, lineHeight: cuerpo * 1.04 * k, marginTop: 1 * k }]} numberOfLines={3}>
          {nombre}
        </Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  letrero: { position: 'absolute', pointerEvents: 'none' },
  panel: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  grabado: {
    letterSpacing: -0.1,
    color: '#2b1808',
    textAlign: 'center',
    // El canto de abajo de cada letra recoge la luz: así se ve grabada.
    textShadowColor: 'rgba(255, 233, 172, 0.95)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 0.5,
  },
});
