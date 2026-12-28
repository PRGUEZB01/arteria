import { Link } from 'expo-router';
import { StyleSheet } from 'react-native';

import { color, letra } from './tema';

/** Enlace a una página de fuera de la app. `boton` le da el tamaño de un botón. */
export function EnlaceWeb({ url, texto, boton }: { url: string; texto: string; boton?: boolean }) {
  return (
    <Link href={url as `https://${string}`} target="_blank" style={boton ? estilos.boton : estilos.enlace}>
      {texto}
    </Link>
  );
}

const estilos = StyleSheet.create({
  enlace: { fontFamily: letra.texto, fontSize: 16, lineHeight: 27, color: color.cal, textDecorationLine: 'underline', textAlign: 'center' },
  boton: { fontFamily: letra.textoFuerte, fontSize: 16, lineHeight: 21, paddingVertical: 11, color: color.cal, textDecorationLine: 'underline', textAlign: 'center' },
});
