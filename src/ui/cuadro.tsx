import { StyleSheet, View } from 'react-native';

import type { Pieza } from '@/data/tipos';

import { Foto } from './foto';
import { Marco } from './marco';
import { color } from './tema';

interface Props {
  pieza: Pieza;
  ancho: number;
  alto: number;
  grosor: number;
  grande?: boolean;
}

/** Una pieza entera con su marco. Las esculturas llevan solo un borde fino. */
export function Cuadro({ pieza, ancho, alto, grosor, grande }: Props) {
  const g = pieza.escultura ? 0 : grosor;
  const w = Math.round(Math.min(ancho - g * 2, (alto - g * 2) * pieza.proporcion));
  const h = Math.round(w / pieza.proporcion);
  const foto = <Foto pieza={pieza} ancho={w} alto={h} grande={grande} />;
  if (pieza.escultura) return <View style={[estilos.vitrina, { width: w, height: h }]}>{foto}</View>;
  return (
    <Marco ancho={w} alto={h} grosor={g} modelo={pieza.marco}>
      {foto}
    </Marco>
  );
}

const estilos = StyleSheet.create({
  vitrina: { borderWidth: 2, borderColor: color.oroOscuro, backgroundColor: '#0c1220', boxShadow: '0px 18px 26px rgba(3, 8, 16, 0.62)' },
});
