import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { piezas } from '@/data/musica';
import { useInstalar } from '@/features/instalar/instalar';
import { guardar, mirar, parar, type Parte, PARTES, quitar, sePuedeGuardar, useSinInternet } from '@/features/sin-internet/guardado';
import { Boton } from '@/ui/boton';
import { IconoHecho, IconoMovil } from '@/ui/iconos';
import { color, letra } from '@/ui/tema';
import { Ventana } from '@/ui/ventana';

const TEXTOS: Record<Parte, { titulo: string; detalle: string }> = {
  salas: { titulo: 'Las salas y las fichas', detalle: 'Todas las obras con sus textos, y las esculturas en 3D.' },
  detalle: { titulo: 'Los cuadros con todo detalle', detalle: 'Para poder ampliarlos hasta la pincelada.' },
  musica: { titulo: 'La música', detalle: `Las ${piezas.length} piezas enteras.` },
};
const FALLOS = {
  red: 'Se ha cortado la conexión. Lo que ya ha llegado se queda guardado: cuando vuelva internet, sigue desde ahí.',
  sitio: 'No queda sitio suficiente. Borra algo del aparato o guarda solo una parte.',
};
const mega = (bytes: number) => `${Math.max(1, Math.round(bytes / 1e6))} MB`;

/** Deja en el aparato lo que cada uno elija, para poder ver la app sin conexión. */
export default function SinInternet() {
  const router = useRouter();
  const instalar = useInstalar();
  const { partes, marcha, fallo } = useSinInternet();
  const [elegidas, setElegidas] = useState<Parte[]>(['salas']);
  useEffect(() => {
    mirar();
  }, []);
  if (!sePuedeGuardar) return <Redirect href="/" />;
  const pendientes = partes ? elegidas.filter((p) => partes[p].falta > 0) : [];
  const peso = partes ? pendientes.reduce((n, p) => n + partes[p].falta, 0) : 0;
  const todo = partes && PARTES.every((p) => !partes[p].falta);
  return (
    <Ventana titulo="Verlo sin internet" detalle={todo ? 'Ya lo tienes todo guardado.' : 'Elige lo que quieres llevar guardado.'}>
      {PARTES.map((p) => {
        const falta = partes?.[p].falta ?? 0;
        const guardada = partes !== undefined && !falta;
        const puesta = guardada || elegidas.includes(p);
        return (
          <View key={p}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: puesta, disabled: guardada || Boolean(marcha) }}
              aria-checked={puesta}
              accessibilityLabel={`${TEXTOS[p].titulo}. ${TEXTOS[p].detalle}`}
              disabled={guardada || Boolean(marcha) || !partes}
              onPress={() => setElegidas((l) => (l.includes(p) ? l.filter((x) => x !== p) : [...l, p]))}
              style={estilos.parte}>
              <View style={[estilos.casilla, puesta && estilos.puesta]}>{puesta && <IconoHecho tinta={color.tinta} medida={20} />}</View>
              <View style={estilos.textos}>
                <Text style={estilos.titulo}>{TEXTOS[p].titulo}</Text>
                <Text style={estilos.detalle}>{TEXTOS[p].detalle}</Text>
                {partes && (
                  <Text style={[estilos.detalle, guardada && { color: color.luz }]}>
                    {guardada ? `Guardado, ${mega(partes[p].total)}` : falta < partes[p].total ? `Faltan ${mega(falta)}` : mega(falta)}
                  </Text>
                )}
              </View>
              {/* Del mismo ancho que la casilla, para que el texto quede centrado en la ventana. */}
              <View style={estilos.hueco} />
            </Pressable>
            {guardada && !marcha && <Boton compacto texto="Quitar" alPulsar={() => quitar(p)} />}
          </View>
        );
      })}

      {marcha ? (
        <View style={estilos.pie}>
          <View
            style={estilos.via}
            role="progressbar"
            aria-label="Guardando"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round((100 * marcha.hecho) / marcha.total)}>
            <View style={[estilos.lleno, { width: `${(100 * marcha.hecho) / marcha.total}%` }]} />
          </View>
          <Text style={estilos.detalle}>
            Guardando: {Math.round(marcha.hecho / 1e6)} de {mega(marcha.total)}
          </Text>
          <Text style={estilos.detalle}>Puedes seguir mirando obras, pero no cierres la app hasta que acabe.</Text>
          <Boton texto="Parar" alPulsar={parar} />
        </View>
      ) : (
        !todo && (
          <View style={estilos.pie}>
            {fallo && (
              <Text style={[estilos.detalle, { color: color.luz }]} accessibilityLiveRegion="polite">
                {FALLOS[fallo]}
              </Text>
            )}
            <Boton
              principal
              texto={peso ? `Guardar ${mega(peso)}` : 'Guardar'}
              desactivado={!peso}
              alPulsar={() => guardar(pendientes)}
            />
            <Text style={estilos.detalle}>Mejor con wifi.</Text>
            {instalar !== 'no' && (
              <>
                <Text style={estilos.detalle}>Pon antes la app en tu móvil y guárdalo desde ella: así el móvil no lo borra solo.</Text>
                <Boton compacto texto="Llévala en tu móvil" icono={IconoMovil} alPulsar={() => router.push('/instalar')} />
              </>
            )}
          </View>
        )
      )}
    </Ventana>
  );
}

const estilos = StyleSheet.create({
  parte: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  casilla: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color.bruma },
  puesta: { backgroundColor: color.luz, borderColor: color.luz },
  hueco: { width: 26 },
  textos: { flex: 1, gap: 2 },
  titulo: { fontFamily: letra.titulo, fontSize: 21, lineHeight: 26, letterSpacing: -0.3, color: color.cal, textAlign: 'center' },
  detalle: { fontFamily: letra.texto, fontSize: 16, lineHeight: 22, color: color.bruma, textAlign: 'center' },
  pie: { alignItems: 'center', gap: 10, paddingTop: 6 },
  via: { width: '100%', maxWidth: 360, height: 6, backgroundColor: color.linea },
  lleno: { height: 6, backgroundColor: color.luz },
});
