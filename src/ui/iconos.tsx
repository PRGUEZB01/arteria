import type { ReactNode } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface Props {
  tinta: ColorValue;
  medida?: number;
}

const Icono = ({ tinta, medida = 24, children }: Props & { children: ReactNode }) => (
  <Svg
    width={medida}
    height={medida}
    viewBox="0 0 24 24"
    fill="none"
    stroke={tinta}
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round">
    {children}
  </Svg>
);

export const IconoInicio = (p: Props) => (
  <Icono {...p}>
    <Path d="M3 9L12 3.5L21 9H3ZM5.5 9V18M10 9V18M14 9V18M18.5 9V18M3.5 18H20.5M2.5 21H21.5" />
  </Icono>
);
export const IconoExplorar = (p: Props) => (
  <Icono {...p}>
    <Circle cx={10.5} cy={10.5} r={6.5} />
    <Path d="M15.5 15.5L21 21" />
  </Icono>
);
/** Un cubo visto en esquina. */
export const Icono3D = (p: Props) => (
  <Icono {...p}>
    <Path d="M12 2.8L20 7.2V16.8L12 21.2L4 16.8V7.2ZM4 7.2L12 11.7L20 7.2M12 11.7V21.2" />
  </Icono>
);
export const IconoFavoritos = ({ lleno, ...p }: Props & { lleno?: boolean }) => (
  <Icono {...p}>
    <Path
      fill={lleno ? p.tinta : 'none'}
      d="M12 20C5 15.5 3 12 3 8.8C3 6 5 4.2 7.4 4.2C9.4 4.2 11 5.3 12 7C13 5.3 14.6 4.2 16.6 4.2C19 4.2 21 6 21 8.8C21 12 19 15.5 12 20Z"
    />
  </Icono>
);
export const IconoColeccion = (p: Props) => (
  <Icono {...p}>
    <Path d="M8.5 6L12 2.5L15.5 6" />
    <Rect x={3} y={6} width={18} height={15} />
    <Rect x={6.5} y={9.5} width={11} height={8} />
  </Icono>
);
export const IconoCerrar = (p: Props) => (
  <Icono {...p}>
    <Path d="M5 5L19 19M19 5L5 19" />
  </Icono>
);
export const IconoMas = (p: Props) => (
  <Icono {...p}>
    <Path d="M12 5V19M5 12H19" />
  </Icono>
);
export const IconoMenos = (p: Props) => (
  <Icono {...p}>
    <Path d="M5 12H19" />
  </Icono>
);
export const IconoAnterior = (p: Props) => (
  <Icono {...p}>
    <Path d="M15 5L8 12L15 19" />
  </Icono>
);
export const IconoSiguiente = (p: Props) => (
  <Icono {...p}>
    <Path d="M9 5L16 12L9 19" />
  </Icono>
);
export const IconoContemplar = (p: Props) => (
  <Icono {...p}>
    <Path d="M2.5 12C5 7.6 8.3 5.5 12 5.5C15.7 5.5 19 7.6 21.5 12C19 16.4 15.7 18.5 12 18.5C8.3 18.5 5 16.4 2.5 12Z" />
    <Circle cx={12} cy={12} r={3} />
  </Icono>
);
export const IconoGaleria = (p: Props) => (
  <Icono {...p}>
    <Path d="M4 4H10.5V12H4ZM13.5 4H20V9H13.5ZM4 15H10.5V20H4ZM13.5 12H20V20H13.5Z" />
  </Icono>
);
export const IconoSala = (p: Props) => (
  <Icono {...p}>
    <Path d="M2.5 4L7 7V17L2.5 20ZM21.5 4L17 7V17L21.5 20ZM7 7H17V17H7Z" />
  </Icono>
);
export const IconoCompartir = (p: Props) => (
  <Icono {...p}>
    <Path d="M12 15V3.5M7.5 7.5L12 3L16.5 7.5M6 11.5H4.5V20.5H19.5V11.5H18" />
  </Icono>
);
export const IconoHecho = (p: Props) => (
  <Icono {...p}>
    <Path d="M4.5 12.5L10 18L19.5 6.5" />
  </Icono>
);
export const IconoEditar = (p: Props) => (
  <Icono {...p}>
    <Path d="M4 20L5 15.5L16 4.5L19.5 8L8.5 19L4 20ZM13.5 7L17 10.5" />
  </Icono>
);
export const IconoOrdenar = (p: Props) => (
  <Icono {...p}>
    <Path d="M8 20V4M4 8L8 4L12 8M16 4V20M12 16L16 20L20 16" />
  </Icono>
);
export const IconoBorrar = (p: Props) => (
  <Icono {...p}>
    <Path d="M4 6.5H20M9 6.5V3.5H15V6.5M6 6.5L7 20.5H17L18 6.5M10 10.5V16.5M14 10.5V16.5" />
  </Icono>
);
export const IconoSubir = (p: Props) => (
  <Icono {...p}>
    <Path d="M5 15L12 8L19 15" />
  </Icono>
);
export const IconoBajar = (p: Props) => (
  <Icono {...p}>
    <Path d="M5 9L12 16L19 9" />
  </Icono>
);
/** Una flecha que baja hasta una línea: guardar en el aparato. */
export const IconoDescargar = (p: Props) => (
  <Icono {...p}>
    <Path d="M12 4V15M7 10.5L12 15.5L17 10.5M5 20H19" />
  </Icono>
);
export const IconoReproducir = (p: Props) => (
  <Icono {...p}>
    <Path d="M7 4.5L19.5 12L7 19.5Z" fill={p.tinta} />
  </Icono>
);
export const IconoPausa = (p: Props) => (
  <Icono {...p}>
    <Path d="M6.5 5H10V19H6.5ZM14 5H17.5V19H14Z" fill={p.tinta} />
  </Icono>
);
/** Dos caminos que se cruzan: en orden al azar. */
/** Altavoz con sus ondas o, en silencio, tachado con un aspa. */
export const IconoSonido = ({ silencio, ...p }: Props & { silencio?: boolean }) => (
  <Icono {...p}>
    <Path d="M3.5 9.4H7.2L12 5.2V18.8L7.2 14.6H3.5Z" />
    <Path d={silencio ? 'M16 9.4L21.2 14.6M21.2 9.4L16 14.6' : 'M15.2 9.2C16.8 10.8 16.8 13.2 15.2 14.8M18 6.6C21 9.6 21 14.4 18 17.4'} />
  </Icono>
);
export const IconoAleatorio = (p: Props) => (
  <Icono {...p}>
    <Path d="M3 7H6.5C12 7 12 17 17.5 17H21M3 17H6.5C8.6 17 9.9 15.6 11 13.8M13 10.2C14.1 8.4 15.4 7 17.5 7H21M18.2 4.2L21 7L18.2 9.8M18.2 14.2L21 17L18.2 19.8" />
  </Icono>
);
export const IconoPiezaAnterior = (p: Props) => (
  <Icono {...p}>
    <Path d="M18.5 5.5V18.5L8.5 12Z" fill={p.tinta} />
    <Path d="M5.5 5.5V18.5" />
  </Icono>
);
export const IconoPiezaSiguiente = (p: Props) => (
  <Icono {...p}>
    <Path d="M5.5 5.5V18.5L15.5 12Z" fill={p.tinta} />
    <Path d="M18.5 5.5V18.5" />
  </Icono>
);
export const IconoMovil = (p: Props) => (
  <Icono {...p}>
    <Rect x={6.5} y={2.5} width={11} height={19} rx={2} />
    <Path d="M12 7V14M9 11.2L12 14.2L15 11.2M10.5 18.3H13.5" />
  </Icono>
);
