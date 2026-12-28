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
  muestra: { alignItems: 'center', gap: 14 },
  texto: { fontFamily: letra.texto, fontSize: 17, lineHeight: 25, color: color.cal, textAlign: 'center' },
  aviso: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, color: color.luz, textAlign: 'center' },
  botones: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 24, rowGap: 6, marginTop: 6 },
  principal: {
    minHeight: 48,
    paddingVertical: 14,
    paddingHorizontal: 20,
    fontFamily: letra.textoFuerte,
    fontSize: 16,
    lineHeight: 20,
    color: color.tinta,
    backgroundColor: color.cal,
    textDecorationLine: 'none',
    textAlign: 'center',
  },
});
