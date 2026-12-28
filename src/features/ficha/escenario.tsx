import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Pieza } from '@/data/tipos';
import { Cuadro } from '@/ui/cuadro';
import { Carril, Foco } from '@/ui/foco';
import { color, letra } from '@/ui/tema';

interface Props {
  pieza: Pieza;
  ancho: number;
  alto: number;
  techo: number;
  /** Línea bajo el marco, para decir qué se está viendo. */
  pie?: string;
}

/** Una pieza entera, iluminada en la pared. Al tocarla se abre el visor con ampliación. */
export function Escenario({ pieza, ancho, alto, techo, pie }: Props) {
  const g = pieza.marco === 'moderno' ? Math.round(Math.max(20, Math.min(34, ancho * 0.087, alto * 0.058))) : 28;
  const arriba = techo + 62;
  const hueco = alto - arriba - (pie ? 82 : 54);
  const w = Math.round(Math.min(ancho * 0.88 - g * 2, (hueco - g * 2) * pieza.proporcion));
  const h = Math.round(w / pieza.proporcion);
  const y = arriba + Math.max(0, (hueco - h - g * 2) / 2);
  return (
    <View style={{ width: ancho, height: alto }}>
      <Carril />
      <Foco x={ancho / 2} alto={alto} centroY={y + g + h / 2} anchoObra={w + g * 2} altoObra={h + g * 2} />
      <View style={[estilos.colgada, { top: y }]}>
        <Link href={{ pathname: '/visor/[id]', params: { id: pieza.id } }} asChild>
          <Pressable accessibilityLabel={`Ampliar ${pieza.titulo}`}>
            <Cuadro pieza={pieza} ancho={w + g * 2} alto={h + g * 2} grosor={g} grande />
          </Pressable>
        </Link>
        {pie && (
          <Text style={[estilos.pie, { maxWidth: ancho - 40 }]} numberOfLines={2}>
            {pie}
          </Text>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  colgada: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pie: { marginTop: 14, fontFamily: letra.texto, fontSize: 15, lineHeight: 20, color: '#cdd7e4', textAlign: 'center' },
});
