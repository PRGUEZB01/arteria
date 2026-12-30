import { useEffect, useState } from 'react';
import { View } from 'react-native';

const TINTA = '#2b130a';

/** La hora del dispositivo, al segundo. Se vuelve a leer en cada golpe: si se cambia la hora o se duerme el móvil, no se atrasa. */
function useAhora() {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const golpe = () => {
      setAhora(new Date());
      t = setTimeout(golpe, 1000 - (Date.now() % 1000) + 4);
    };
    t = setTimeout(golpe, 1000 - (Date.now() % 1000) + 4);
    return () => clearTimeout(t);
  }, []);
  return ahora;
}

/** Una aguja: gira alrededor del centro y asoma un poco por detrás. */
function Aguja({ giro, largo, cola, grueso, tinta = TINTA }: { giro: number; largo: number; cola: number; grueso: number; tinta?: string }) {
  return (
    <View style={{ position: 'absolute', left: -grueso / 2, top: -largo, width: grueso, height: largo * 2, transform: [{ rotateZ: `${giro}deg` }] }}>
      <View style={{ width: grueso, height: largo + cola, borderRadius: grueso, backgroundColor: tinta }} />
    </View>
  );
}

/** Las agujas del reloj de pared, sobre la esfera del dibujo. */
export function Reloj({ x, y, radio }: { x: number; y: number; radio: number }) {
  const ahora = useAhora();
  const [h, m, s] = [ahora.getHours(), ahora.getMinutes(), ahora.getSeconds()];
  return (
    <View
      role="img"
      accessibilityLabel={`Reloj de pared: ${h}:${String(m).padStart(2, '0')}`}
      style={{ position: 'absolute', left: x, top: y, width: 0, height: 0, pointerEvents: 'none' }}>
      <Aguja giro={(h % 12) * 30 + m / 2} largo={radio * 0.5} cola={radio * 0.12} grueso={radio * 0.105} />
      <Aguja giro={m * 6 + s / 10} largo={radio * 0.74} cola={radio * 0.14} grueso={radio * 0.07} />
      <Aguja giro={s * 6} largo={radio * 0.8} cola={radio * 0.2} grueso={Math.max(1, radio * 0.022)} tinta="#a8401f" />
      <View style={{ position: 'absolute', left: -radio * 0.08, top: -radio * 0.08, width: radio * 0.16, height: radio * 0.16, borderRadius: radio, backgroundColor: TINTA }} />
    </View>
  );
}
