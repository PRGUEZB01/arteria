import type { Artista, Hito } from './tipos';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** Mes y día de una fecha como «27 de enero de 1826», para saber si ya había cumplido. */
function dia(fecha?: string) {
  const [, d, mes] = /^(\d{1,2}) de ([a-z]+) de \d{4}$/.exec(fecha ?? '') ?? [];
  return mes && MESES.includes(mes) ? MESES.indexOf(mes) * 100 + Number(d) : null;
}
const aproximada = (fecha?: string) => /hacia|entre|antes|después/.test(fecha ?? '');

/** «26 años»: los que cumplía ese año, y los exactos cuando murió. Nada al nacer, después de morir o si no se sabe cuándo murió. */
export function edadEn({ nacimiento: n, fallecimiento: m }: Pick<Artista, 'nacimiento' | 'fallecimiento'>, hito: Pick<Hito, 'anio' | 'aprox' | 'texto'>) {
  if (hito.anio > m.anio) return null;
  const muere = hito.anio === m.anio && /^(Muere|Última noticia)/.test(hito.texto);
  if (muere && /después/.test(m.fecha ?? '')) return null;
  const [nace, acaba] = [dia(n.fecha), dia(m.fecha)];
  const edad = hito.anio - n.anio - (muere && nace !== null && acaba !== null && acaba < nace ? 1 : 0);
  if (edad < 2) return null;
  return `${hito.aprox || aproximada(n.fecha) || (muere && aproximada(m.fecha)) ? 'unos ' : ''}${edad} años`;
}
