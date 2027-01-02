import { Image, StyleSheet, Text, View } from 'react-native';

import { letra } from './tema';

/** Medidas del dibujo de `letrero()` en `scripts/sala.py`. */
const DIBUJO = { ancho: 196, alto: 318, eje: 74, pie: 294, panel: { ancho: 126, alto: 91, centro: 62, giro: -24, caida: 24, ojo: 400 } };
/** Del suelo al canto de arriba. */
const ALTURA = 274;
/** Lo que el centro del panel se aparta del poste, que lo agarra por la mitad del canto de abajo. */
const APARTE = (() => {
  const { alto, giro, caida, ojo } = DIBUJO.panel;
  const [g, c] = [giro, caida].map((grados) => (grados * Math.PI) / 180);
  return ((-alto / 2) * Math.sin(g) * Math.sin(c) * ojo) / (ojo - (alto / 2) * Math.cos(g) * Math.sin(c));
})();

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

/** La letra más grande con la que cabe el nombre, en tres líneas como mucho. `cabe`: el ancho que hay para él, contado en letras de media. */
function componer(nombre: string, cabe: number) {
  const palabras = nombre.split(' ');
  const larga = Math.max(...palabras.map((p) => p.length));
  // A cada letra le toca, de media, algo más de medio cuerpo de ancho.
  const enLineas = (n: number) => Math.min(cabe / Math.max(larga, repartir(palabras, n)), [25, 21.5, 16][n - 1]);
  const lineas = [1, 2, 3].reduce((mejor, n) => (n <= palabras.length && enLineas(n) > enLineas(mejor) + 1 ? n : mejor), 1);
  return Math.max(11, enLineas(lineas));
}

/** Letrero de pie, de latón, con el nombre de la sala grabado. `x` y `pie` dicen en qué punto del suelo se apoya. */
export function Letrero({ nombre, x, pie, altura, pequeno }: { nombre: string; x: number; pie: number; altura: number; /** En el móvil, la letra apura el panel para que se lea. */ pequeno?: boolean }) {
  const k = altura / ALTURA;
  const { panel } = DIBUJO;
  const cuerpo = componer(nombre, pequeno ? 113 / 0.52 : 104 / 0.56);
  const dibujo = { width: DIBUJO.ancho * k, height: DIBUJO.alto * k };
  return (
    <View style={[estilos.letrero, { ...dibujo, left: Math.round(x - DIBUJO.eje * k), top: Math.round(pie - DIBUJO.pie * k) }]} aria-hidden>
      <Image source={require('@/assets/ambiente/letrero.webp')} style={[StyleSheet.absoluteFill, dibujo]} resizeMode="stretch" />
      <View
        style={[
          estilos.panel,
          {
            left: (DIBUJO.eje + APARTE - panel.ancho / 2) * k,
            top: (panel.centro - panel.alto / 2) * k,
            width: panel.ancho * k,
            height: panel.alto * k,
            paddingHorizontal: (pequeno ? 4 : 9) * k,
            // Girado hacia la obra y echado hacia atrás, igual que el dibujo.
            transform: [{ perspective: panel.ojo * k }, { rotateY: `${panel.giro}deg` }, { rotateX: `${panel.caida}deg` }],
          },
        ]}
      >
        <Text style={[estilos.grabado, { fontFamily: letra.texto, fontSize: 14 * k, lineHeight: 16 * k }]}>Sala</Text>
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
