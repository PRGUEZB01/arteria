import { Platform, type TextStyle } from 'react-native';

/** En la web, el foco se marca en la caja entera y no solo en el texto. */
export const SIN_BORDE = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as TextStyle | null;
