import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

export interface Senal {
  suena?: boolean;
  cargando?: boolean;
  segundo?: number;
  fin?: boolean;
  fallo?: boolean;
}
export interface Rotulo {
  titulo: string;
  autor: string;
}

/** Quien hace sonar los archivos en la app instalada. La versión de la web está en `motor.web.ts`. */
export function crearMotor(avisa: (s: Senal) => void) {
  let aparato: AudioPlayer | undefined;
  let pendiente = 0;

  const preparar = () => {
    if (aparato) return aparato;
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'doNotMix', shouldPlayInBackground: false }).catch(() => {});
    aparato = createAudioPlayer(null, { updateInterval: 500 });
    aparato.addListener('playbackStatusUpdate', (e) => {
      if (e.isLoaded && pendiente) {
        aparato?.seekTo(pendiente);
        pendiente = 0;
        return;
      }
      avisa({ suena: e.playing, cargando: !e.isLoaded, segundo: pendiente || e.currentTime, fin: e.didJustFinish });
    });
    return aparato;
  };

  return {
    poner(archivo: number, desde: number, _rotulo: Rotulo) {
      const a = preparar();
      pendiente = desde;
      a.replace(archivo);
      a.play();
    },
    sonar: () => aparato?.play(),
    pausar: () => aparato?.pause(),
    ir: (segundo: number) => {
      aparato?.seekTo(segundo);
    },
    /** Botones de la pantalla de bloqueo. Aquí no hacen falta: la música se para al salir de la app. */
    mandos: (_m: { alternar: () => void; saltar: (paso: -1 | 1) => void }) => {},
  };
}
