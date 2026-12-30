import { StyleSheet } from 'react-native';

import { letra } from '@/ui/tema';

/** Colores del dibujo del bar. Solo valen aquí dentro: el resto de la app sigue con los de `tema.ts`. */
export const papel = { hoja: '#f6e4bc', tinta: '#2b130a', apoyo: '#7a4a22', ocre: '#e6b04a', claro: '#fdf4dd', teja: '#a8401f', noche: '#2a0f08' };

export const estilosPapel = StyleSheet.create({
  /** Hoja de un solo color, con el borde a tinta. */
  hoja: { backgroundColor: papel.hoja, borderWidth: 3, borderColor: papel.tinta, boxShadow: '0px 8px 26px rgba(20, 6, 0, 0.55)' },
  texto: { fontFamily: letra.texto, color: papel.tinta, textAlign: 'center' },
  fuerte: { fontFamily: letra.textoFuerte, color: papel.tinta, textAlign: 'center' },
});
