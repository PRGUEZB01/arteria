import { Link } from 'expo-router';
import { StyleSheet } from 'react-native';

import { color, letra } from './tema';

/** Enlace a una página de fuera de la app. `boton` lo dibuja con recuadro. */
export function EnlaceWeb({ url, texto, boton }: { url: string; texto: string; boton?: boolean }) {
  return (
    <Link href={url as `https://${string}`} target="_blank" style={boton ? estilos.boton : estilos.enlace}>
      {texto}
    </Link>
  );
}

const estilos = StyleSheet.create({
  enlace: { fontFamily: letra.texto, fontSize: 15, lineHeight: 30, color: color.oroClaro, textDecorationLine: 'underline' },
  boton: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: color.oro,
    backgroundColor: 'rgba(9, 15, 26, 0.7)',
    fontFamily: letra.textoFuerte,
    fontSize: 15,
    lineHeight: 20,
    color: color.oroClaro,
    textAlign: 'center',
  },
});
