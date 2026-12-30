import { StyleSheet } from 'react-native';

import { letra } from '@/ui/tema';

/** Colores del dibujo del bar. Solo valen aquí dentro: el resto de la app sigue con los de `tema.ts`. */
export const papel = { hoja: '#f8e9c6', sombra: 'rgba(176, 112, 40, 0.5)', tinta: '#2b130a', apoyo: '#7a4a22', ocre: '#e6b04a', claro: '#f3dcae', teja: '#a8401f', noche: '#2a0f08' };

export const estilosPapel = StyleSheet.create({
  /** Hoja con el borde a tinta y los cantos tostados. */
  hoja: { backgroundColor: papel.hoja, borderWidth: 3, borderColor: papel.tinta, boxShadow: `inset 0px 0px 26px ${papel.sombra}, 0px 8px 26px rgba(20, 6, 0, 0.55)` },
  texto: { fontFamily: letra.texto, color: papel.tinta, textAlign: 'center' },
  fuerte: { fontFamily: letra.textoFuerte, color: papel.tinta, textAlign: 'center' },
});
