import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';

import { color } from './tema';

interface Props {
  /** Medidas de la foto. */
  ancho: number;
  alto: number;
  /** De la foto al borde de fuera, contando el paspartú y la madera. */
  grosor: number;
  children?: ReactNode;
}

/** El cartón, algo más claro donde le da el foco. */
const PAPEL = {
  backgroundColor: '#ece5d7',
  ...(Platform.OS === 'web' ? { backgroundImage: 'linear-gradient(160deg, #f4efe4, #e6dfd0)' } : null),
} as ViewStyle;

/**
 * Marco de museo de hoy, para las fotos de esculturas: listón fino de nogal con un filete de oro, paspartú claro y el corte
 * a bisel junto a la foto. Une fotos con fondos muy distintos. Se dibuja solo con cajas, así que vale igual en la app instalada.
 */
export function MarcoModerno({ ancho, alto, grosor, children }: Props) {
  const madera = Math.max(2, Math.round(grosor * 0.235));
  const grande = grosor >= 20;
  return (
    <View
      style={[
        estilos.marco,
        PAPEL,
        { width: ancho + grosor * 2, height: alto + grosor * 2, borderWidth: madera, padding: grosor - madera },
        grande && estilos.colgado,
      ]}
    >
      {grande && <View style={estilos.filete} />}
      <View style={[{ width: ancho, height: alto }, grosor >= 9 && (grande ? estilos.bisel : estilos.biselFino)]}>{children}</View>
    </View>
  );
}

const estilos = StyleSheet.create({
  marco: {
    // La luz viene de arriba: el listón de arriba es el más claro y el de abajo, el más oscuro.
    borderTopColor: '#4a2f1c',
    borderRightColor: '#2b190d',
    borderBottomColor: '#21130a',
    borderLeftColor: '#3a2414',
    boxShadow: '0px 6px 12px rgba(3, 8, 16, 0.55), 0px 1px 3px rgba(3, 8, 16, 0.5)',
  },
  colgado: {
    boxShadow:
      '0px 18px 26px rgba(3, 8, 16, 0.62), 0px 3px 6px rgba(3, 8, 16, 0.5), inset 0px 7px 9px -4px rgba(20, 12, 4, 0.55), inset 5px 0px 8px -4px rgba(20, 12, 4, 0.35)',
  },
  filete: { ...StyleSheet.absoluteFill, borderWidth: 1, borderColor: color.oro },
  bisel: { boxShadow: '0px 0px 0px 2px #fffdf7, 0px 0px 0px 3px #b9ae97' },
  biselFino: { boxShadow: '0px 0px 0px 1px #fffdf7' },
});
