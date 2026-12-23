import { useId } from 'react';

/**
 * Nombre único para los degradados de un dibujo. Con nombres repetidos, el navegador usa el primero que encuentra,
 * y si está en una pantalla oculta el degradado desaparece.
 */
export const useIdentificador = () => useId().replace(/[^a-zA-Z0-9]/g, '');
