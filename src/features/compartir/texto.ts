import type { ObraCompleta } from '@/data/tipos';

/** Texto que se envía al compartir una obra. El enlace es siempre el de la ficha oficial del museo. */
export function textoDe(
  obra: Pick<ObraCompleta, 'titulo' | 'atribucion' | 'fecha' | 'museo' | 'ficha_museo'> & {
    artista: { nombre: string };
    derechos: { web_origen: string };
  },
) {
  const { atribucion: a } = obra;
  const autor = a ? a.charAt(0).toLowerCase() + a.slice(1) : `de ${obra.artista.nombre}`;
  return [
    `«${obra.titulo}», ${autor}${obra.fecha ? ` (${obra.fecha})` : ''}.`,
    `Está en: ${obra.museo}.`,
    obra.ficha_museo ?? obra.derechos.web_origen,
  ].join('\n');
}
