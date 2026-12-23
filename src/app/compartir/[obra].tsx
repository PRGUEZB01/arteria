import { Link, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { obraPorId, piezaDeObra } from '@/data/catalogo';
import { copiar, hayMenuDelSistema, menuDelSistema } from '@/features/compartir/compartir';
import { textoDe } from '@/features/compartir/texto';
import { avisar } from '@/ui/aviso';
import { Boton } from '@/ui/boton';
import { Cuadro } from '@/ui/cuadro';
import { IconoCompartir } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';
import { Ventana } from '@/ui/ventana';

/** Ventana para enviar una obra: su texto y el enlace a la página oficial del museo. */
export default function Compartir() {
  const { obra: id } = useLocalSearchParams<{ obra: string }>();
  const router = useRouter();
  const obra = obraPorId(id);
  const [menu, setMenu] = useState(hayMenuDelSistema);
  const [sinCopiar, setSinCopiar] = useState(false);
  if (!obra) return <Redirect href="/" />;
  const texto = textoDe(obra);
  const cerrar = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/obra/[id]', params: { id } }));
  return (
    <Ventana titulo="Compartir">
      <View style={estilos.muestra}>
        <Cuadro pieza={piezaDeObra(obra)} ancho={92} alto={104} grosor={8} />
        <Text style={estilos.texto} selectable>
          {texto}
        </Text>
      </View>
      {sinCopiar && <Text style={estilos.aviso}>El navegador no deja copiar. Mantén pulsado el texto para seleccionarlo.</Text>}
      <View style={estilos.botones}>
        <Link href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" style={estilos.principal}>
          Enviar por WhatsApp
        </Link>
        {Platform.OS === 'web' && (
          <Boton
            texto="Copiar el texto"
            alPulsar={async () => {
              if (await copiar(texto)) {
                avisar('Texto copiado');
                cerrar();
              } else setSinCopiar(true);
            }}
          />
        )}
        {menu && (
          <Boton
            texto="Otras aplicaciones"
            icono={IconoCompartir}
            alPulsar={async () => {
              // Dentro de otra página el navegador puede negarse. Entonces se quita el botón y quedan los otros dos.
              if (!(await menuDelSistema(texto))) {
                setMenu(false);
                avisar('Este navegador no deja abrir otras aplicaciones desde aquí. Prueba a copiar el texto.');
              }
            }}
          />
        )}
      </View>
    </Ventana>
  );
}

const estilos = StyleSheet.create({
  muestra: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  texto: { flex: 1, minWidth: 0, fontFamily: letra.texto, fontSize: 16, lineHeight: 23, color: color.marfil },
  aviso: { fontFamily: letra.texto, fontSize: 15, lineHeight: 21, color: color.oroClaro },
  botones: { gap: 10 },
  principal: {
    minHeight: 44,
    paddingVertical: 12,
    fontFamily: letra.textoFuerte,
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
    color: color.tinta,
    backgroundColor: color.oro,
    textDecorationLine: 'none',
  },
});
