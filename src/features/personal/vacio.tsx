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
  const y = 48;
  return (
    <View style={{ alignItems: 'center' }}>
      <Foco x={ancho / 2} ancho={ancho} alto={h + 190} centroY={y + 18 + h / 2} anchoObra={w + 36} altoObra={h + 36} />
      <View style={{ marginTop: y }}>
        <Marco ancho={w} alto={h} grosor={18}>
          <View style={estilos.lienzo}>
            <IconoFavoritos tinta={color.oro} medida={46} />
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
  lienzo: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#101d31' },
  titulo: { fontFamily: letra.titulo, fontSize: 28, lineHeight: 32, color: color.oroClaro, textAlign: 'center', marginTop: 30 },
  texto: {
    maxWidth: 380,
    fontFamily: letra.texto,
    fontSize: 17,
    lineHeight: 25,
    color: color.marfil,
    textAlign: 'center',
    marginTop: 8,
  },
  botones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 20 },
});
