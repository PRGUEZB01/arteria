import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Foco } from '@/ui/foco';
import { IconoFavoritos } from '@/ui/iconos';
import { Marco } from '@/ui/marco';
import { color, letra } from '@/ui/tema';

/** Marco iluminado y todavía sin obra, con lo que hay que hacer para llenarlo. */
export function Vacio({ ancho, titulo, texto, children }: { ancho: number; titulo: string; texto: string; children: ReactNode }) {
  const w = Math.min(ancho * 0.62, 260);
  const h = Math.round(w * 0.78);
  const y = 66;
  return (
    <View style={{ alignItems: 'center' }}>
      <Foco x={ancho / 2} alto={h + 202} centroY={y + 24 + h / 2} anchoObra={w + 48} altoObra={h + 48} />
      <View style={{ marginTop: y }}>
        <Marco ancho={w} alto={h} grosor={24}>
          <View style={estilos.lienzo}>
            <IconoFavoritos tinta={color.bruma} medida={46} />
          </View>
        </Marco>
      </View>
      <Text style={estilos.titulo} accessibilityRole="header">
        {titulo}
      </Text>
      <Text style={estilos.texto}>{texto}</Text>
      <View style={estilos.botones}>{children}</View>
    </View>
  );
}

const estilos = StyleSheet.create({
  lienzo: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.hoja },
  titulo: { alignSelf: 'stretch', fontFamily: letra.titulo, fontSize: 28, lineHeight: 32, letterSpacing: -0.6, color: color.cal, marginTop: 34, textAlign: 'center' },
  texto: { alignSelf: 'stretch', fontFamily: letra.texto, fontSize: 18, lineHeight: 26, color: color.bruma, marginTop: 6, textAlign: 'center' },
  botones: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 24, marginTop: 20 },
});
