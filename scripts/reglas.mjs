// Reglas que debe cumplir una obra para poder aparecer en ARTÉRIA.
export const LICENCIAS = ['Dominio público', 'CC0', 'CC BY 3.0', 'CC BY 4.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0'];
export const SALAS_MOVIMIENTO = ['primitivos-flamencos', 'renacimiento-manierismo', 'siglo-de-oro', 'barroco-europeo', 'rococo-neoclasicismo', 'goya-romanticismo', 'realismo-historia', 'impresionismo-luz', 'postimpresionismo-simbolismo'];
export const CATEGORIAS = ['retratos', 'paisajismo', 'esculturas', 'pintura-clasica', ...SALAS_MOVIMIENTO];
const LADO_MINIMO = 700;
/** De algunos artistas solo queda un retrato pequeño. Se enseña a poco tamaño, así que basta con menos. */
export const LADO_MINIMO_RETRATO = 280;

const esWeb = (u) => typeof u === 'string' && u.startsWith('https://');

/** Devuelve la lista de errores de una obra. Vacía significa que es correcta. */
export function revisar(obra, imagen, artistas, ficha, fuentes = 0) {
  const e = [];
  if (!obra.titulo) e.push('falta el título');
  if (!artistas.has(obra.artista)) e.push(`el artista «${obra.artista}» no existe`);
  if (!CATEGORIAS.includes(obra.categoria)) e.push(`categoría desconocida: ${obra.categoria}`);
  if (!obra.museo) e.push('falta el museo');
  if (obra.estado === 'contrastada' && !esWeb(obra.ficha_museo)) e.push('está contrastada pero no enlaza la ficha del museo');

  if (obra.estado === 'contrastada') {
    if (!ficha) e.push('se muestra en la app pero no tiene ficha');
    else
      for (const parte of ['descripcion', 'contexto', 'interpretacion', 'curiosidad'])
        if (!ficha[parte]) e.push(`a la ficha le falta: ${parte}`);
    if (!fuentes) e.push('no tiene ninguna fuente');
    if (SALAS_MOVIMIENTO.includes(obra.categoria)) {
      e.push(...revisarDestacable(ficha?.destacable));
      if (fuentes < 2) e.push('necesita al menos dos fuentes');
    }
  }

  if (!imagen) return [...e, 'no tiene imagen registrada'];
  return [...e, ...revisarImagen(imagen, obra.categoria === 'esculturas')];
}

/** «Lo destacable» habla de la obra y da un motivo concreto. El título del apartado ya lo dice: el texto no lo repite. */
export function revisarDestacable(texto) {
  if (!texto) return ['a la ficha le falta: destacable'];
  const e = [];
  if (/^lo destacable/i.test(texto)) e.push('«Lo destacable» repite el título del apartado');
  if (/est[áa] (aquí|en la app|en esta sala)|debido a/i.test(texto)) e.push('«Lo destacable» habla de la app y no de la obra');
  if (texto.split(/[.!?…](\s|$)/).filter((f) => f?.trim()).length < 3) e.push('«Lo destacable» se queda corto');
  return e;
}

/** Derechos y calidad de una fotografía, sea de una obra o del retrato de un artista. */
export function revisarImagen(imagen, pideFotografo = false, ladoMinimo = LADO_MINIMO) {
  const e = [];
  if (imagen.origen !== 'obra autentica') e.push('la imagen no es una reproducción de la obra auténtica');
  if (!LICENCIAS.includes(imagen.licencia)) e.push(`licencia no admitida: ${imagen.licencia ?? 'sin licencia'}`);
  if (!esWeb(imagen.url_licencia)) e.push('falta el enlace a la licencia');
  if (!esWeb(imagen.web_origen)) e.push('falta la web de origen de la foto');
  if (!imagen.fecha_verificacion) e.push('falta la fecha de verificación');
  if ((imagen.licencia?.startsWith('CC BY') || pideFotografo) && !imagen.autor_fotografia) e.push('falta el autor de la fotografía');
  if (Math.min(imagen.ancho ?? 0, imagen.alto ?? 0) < ladoMinimo) e.push('la imagen es demasiado pequeña');
  return e;
}

/** Frase obligatoria cuando ninguna fuente fiable habla de las creencias de un artista. */
export const SIN_DATOS = 'No consta información suficiente sobre sus creencias personales.';
export const RELACIONES = ['maestro', 'influencia', 'contemporaneo', 'discipulo', 'influyo'];
/** Cada relación, vista desde el otro lado. */
export const INVERSA = {
  maestro: 'discipulo',
  discipulo: 'maestro',
  influencia: 'influyo',
  influyo: 'influencia',
  contemporaneo: 'contemporaneo',
};
const LECTURA = ['nombre', 'nacionalidad', 'profesion', 'movimiento', 'periodo', 'resumen', 'importancia'];
const BLOQUES = ['formacion', 'evolucion', 'epoca', 'legado', 'donde'];

/** Revisa a un artista que se muestra en la app. La biografía completa es opcional. */
export function revisarArtista(artista, bio, fuentes, { artistas, obras }) {
  const e = LECTURA.filter((c) => !artista[c]).map((c) => `falta: ${c}`);
  if (!fuentes) e.push('no tiene ninguna fuente');
  if (!bio) return e;

  if (fuentes < 2) e.push('una biografía completa necesita al menos dos fuentes');
  if (!bio.vida?.length) e.push('falta la vida');
  e.push(...BLOQUES.filter((c) => !bio[c]).map((c) => `a la biografía le falta: ${c}`));

  const { consta, evidencias = [] } = bio.creencias ?? {};
  if (!consta) e.push('faltan las creencias');
  else if (consta !== SIN_DATOS && !evidencias.length) e.push('habla de creencias sin aportar pruebas');

  const hitos = bio.hitos ?? [];
  if (hitos.length < 2) e.push('la cronología está vacía');
  if (hitos.some((h, i) => i && h.anio < hitos[i - 1].anio)) e.push('la cronología está desordenada');
  if (hitos[0]?.anio !== artista.nacimiento.anio) e.push('el primer hito no coincide con el nacimiento');
  if (!hitos.some((h) => h.anio === artista.fallecimiento.anio)) e.push('la cronología no coincide con la muerte');
  for (const h of hitos) if (h.obra && !obras.has(h.obra)) e.push(`un hito enlaza una obra que no se muestra: ${h.obra}`);
  for (const r of bio.relaciones ?? []) {
    if (!RELACIONES.includes(r.tipo)) e.push(`relación desconocida: ${r.tipo}`);
    if (r.artista && !artistas.has(r.artista)) e.push(`una relación enlaza a un artista que no se muestra: ${r.artista}`);
    if (r.obra && !obras.has(r.obra)) e.push(`una relación enlaza una obra que no se muestra: ${r.obra}`);
    if (!r.nombre || !r.texto) e.push('una relación no explica qué los une');
  }
  return e;
}

/** Relaciones entre artistas de la app: tienen que constar en las dos fichas y cuadrar con sus fechas. */
export function revisarRelaciones(biografias, artistas) {
  const e = [];
  for (const [id, bio] of biografias)
    for (const r of bio.relaciones ?? []) {
      const otro = r.artista && artistas.get(r.artista);
      if (!otro) {
        const suyo = [...artistas.values()].find((a) => a.nombre === r.nombre);
        if (suyo) e.push(`${id}: ${r.nombre} tiene ficha y no está enlazado`);
        continue;
      }
      if (r.nombre !== otro.nombre) e.push(`${id}: el nombre «${r.nombre}» no es el de la ficha enlazada`);
      const vuelta =
        biografias
          .get(r.artista)
          ?.relaciones.filter((x) => x.artista === id)
          .map((x) => x.tipo) ?? [];
      if (!vuelta.length) e.push(`${id}: su relación con ${r.artista} no consta en la otra ficha`);
      // Pueden ser a la vez contemporáneos e influirse, pero nunca maestro en las dos fichas.
      else if (r.tipo !== 'contemporaneo' && !vuelta.some((t) => t === INVERSA[r.tipo] || t === 'contemporaneo'))
        e.push(`${id}: su relación con ${r.artista} se contradice con la otra ficha`);
      const yo = artistas.get(id);
      const [antes, despues] = ['maestro', 'influencia'].includes(r.tipo) ? [otro, yo] : [yo, otro];
      if (r.tipo === 'contemporaneo') {
        if (yo.nacimiento.anio > otro.fallecimiento.anio || otro.nacimiento.anio > yo.fallecimiento.anio)
          e.push(`${id}: no coincidió en vida con ${r.artista}`);
      } else if (antes.nacimiento.anio > despues.fallecimiento.anio) e.push(`${id}: las fechas no cuadran con ${r.artista}`);
    }
  return e;
}

/** Cada texto del catálogo tiene que estar en un grupo, y solo en uno, para que los filtros no dejen obras fuera. */
export function revisarGrupos(grupos, textos) {
  const e = [];
  for (const t of new Set(textos)) {
    const n = grupos.filter((g) => g.en_catalogo.includes(t)).length;
    if (n !== 1) e.push(`«${t}» está en ${n} grupos`);
  }
  for (const g of grupos) if (!g.en_catalogo.some((t) => textos.includes(t))) e.push(`${g.id}: ninguna obra lo usa`);
  return e;
}

/** La música solo se comparte, nunca se vende: por eso admite además la licencia no comercial sin cambios. */
const LICENCIAS_MUSICA = ['Dominio público', 'CC0 1.0', 'CC BY 3.0', 'CC BY 4.0', 'CC BY-SA 2.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0'];
const SIN_CAMBIOS = 'CC BY-NC-ND 3.0';

/** Revisa una grabación. `compositores` es el conjunto de identificadores que existen. */
export function revisarPieza(p, compositores) {
  const e = ['obra', 'parte', 'interprete', 'fuente', 'cambios', 'fecha_verificacion'].filter((c) => !p[c]).map((c) => `falta: ${c}`);
  if (!compositores.has(p.compositor)) e.push(`el compositor «${p.compositor}» no existe`);
  if (![...LICENCIAS_MUSICA, SIN_CAMBIOS].includes(p.licencia)) e.push(`licencia no admitida: ${p.licencia ?? 'sin licencia'}`);
  if (p.licencia?.startsWith('CC') && !esWeb(p.licencia_url)) e.push('falta el enlace a la licencia');
  if (!esWeb(p.fuente_url)) e.push('falta la web de origen');
  if (p.licencia === SIN_CAMBIOS && !p.cambios?.startsWith('Solo se ha reducido el tamaño'))
    e.push('su licencia no permite modificar la grabación');
  if (!(p.segundos > 0)) e.push('falta la duración');
  const marcas = [...(p.partes ?? []).map((x) => x.segundo), p.termina ?? p.segundos];
  if (marcas.some((m, i) => m > p.segundos || (i && m <= marcas[i - 1]))) e.push('los tiempos de sus partes no cuadran');
  return e;
}

const PARTES = ['introduccion', 'contexto', 'dato', 'cierre'];
/** Lo que cabe en el bocadillo de don Víctor en un móvil. */
export const LARGO_PARLAMENTO = 360;
/** Una historia del bar: trata de una obra (`obras` si está en la app, `sobre` si no), con todas sus partes, sin parrafadas y con alguna fuente que no sea Wikipedia. */
export function revisarHistoria(h, conFuentes) {
  const e = [];
  for (const p of PARTES) if (!h[p]?.trim()) e.push(`falta: ${p}`);
  if (!h.narracion?.length) e.push('falta la narración');
  if (!h.obras?.length && !h.sobre?.trim()) e.push('no trata de ninguna obra');
  if (!['pintura', 'escultura'].includes(h.arte)) e.push(`arte desconocido: ${h.arte}`);
  if (!['divertida', 'sorprendente', 'historica', 'cultural'].includes(h.tono)) e.push(`tono desconocido: ${h.tono}`);
  if (!h.protagonistas?.length) e.push('no dice de quién habla');
  for (const t of [...PARTES.map((p) => h[p]), ...(h.narracion ?? []), h.conexion]) if (t?.length > LARGO_PARLAMENTO) e.push(`parlamento de ${t.length} letras; caben ${LARGO_PARLAMENTO}: «${t.slice(0, 40)}…»`);
  if (h.fuentes?.some((f) => !f.nombre || !esWeb(f.url))) e.push('hay una fuente sin nombre o sin enlace');
  if (h.obras?.some((o) => !conFuentes.has(o))) e.push('habla de una obra que no está en la app');
  if (!h.obras?.length && !h.fuentes?.some((f) => !f.url.includes('wikipedia.org'))) e.push('necesita una fuente que no sea Wikipedia');
  return e;
}

const DE_ESTILO = ['nombre', 'cuando', 'donde', 'resumen', 'origen', 'mundo', 'tecnica', 'temas', 'donde_ver'];
/** La explicación de un movimiento: con todos sus apartados, obras que estén en la app y al menos dos fuentes que no sean Wikipedia. */
export function revisarEstilo(x, visibles, ids) {
  const e = DE_ESTILO.filter((p) => !x[p]?.trim()).map((p) => `falta: ${p}`);
  if (![...SALAS_MOVIMIENTO, 'paisajismo', 'pintura-clasica'].includes(x.sala)) e.push(`explica una sala que no tiene explicación: ${x.sala}`);
  if (!(x.claves?.length >= 4)) e.push('necesita al menos cuatro claves para reconocerlo');
  if (!(x.ver?.length >= 3)) e.push('necesita al menos tres obras para verlo');
  for (const t of [...(x.claves ?? []), ...(x.dentro ?? [])]) if (!(t.titulo ?? t.nombre)?.trim() || !t.texto?.trim()) e.push('hay una clave o un camino sin texto');
  for (const v of x.ver ?? []) if (!visibles.has(v.obra) || !v.mira?.trim()) e.push(`la obra ${v.obra} no está en la app o no dice qué mirar`);
  if (x.curiosidad?.obra && !visibles.has(x.curiosidad.obra)) e.push(`la curiosidad habla de ${x.curiosidad.obra}, que no está en la app`);
  if (!x.curiosidad?.texto?.trim()) e.push('falta la curiosidad');
  for (const p of ['antes', 'despues']) {
    if (!x[p]?.texto?.trim()) e.push(`falta: ${p}`);
    if (x[p]?.estilo && !ids.includes(x[p].estilo)) e.push(`lleva a un movimiento que no existe: ${x[p].estilo}`);
  }
  if (!(x.fuentes?.filter((f) => f.nombre && esWeb(f.url) && !f.url.includes('wikipedia.org')).length >= 2)) e.push('necesita dos fuentes que no sean Wikipedia');
  return e;
}

/** Una parte de lo que cuenta don Víctor de sí mismo. */
export function revisarParte(p) {
  const e = [];
  if (!p.titulo?.trim()) e.push('falta el título');
  if (!p.dice?.length) e.push('no dice nada');
  for (const t of p.dice ?? []) if (t.length > LARGO_PARLAMENTO) e.push(`parlamento de ${t.length} letras; caben ${LARGO_PARLAMENTO}: «${t.slice(0, 40)}…»`);
  if (!p.fuentes?.some((f) => f.nombre && esWeb(f.url) && !f.url.includes('wikipedia.org'))) e.push('necesita una fuente que no sea Wikipedia');
  return e;
}
/** Lo que cabe en un comentario de los que se van flotando mientras se toma el café. */
export const LARGO_COMENTARIO = 135;
/** Un detalle de quien suena: de un compositor, de una pieza o de quien la toca. */
export function revisarDetalle(d, musica) {
  const e = [];
  if (![...musica.compositores.map((c) => c.id), ...musica.piezas.map((p) => p.id)].includes(d.de) && !musica.piezas.some((p) => p.interprete.includes(d.de))) e.push(`habla de alguien que no suena: ${d.de}`);
  if (!d.dice?.trim()) e.push('no dice nada');
  if (d.dice?.length > LARGO_COMENTARIO) e.push(`comentario de ${d.dice.length} letras; caben ${LARGO_COMENTARIO}`);
  if (!d.fuente?.nombre || !esWeb(d.fuente.url) || d.fuente.url.includes('wikipedia.org')) e.push('necesita una fuente que no sea Wikipedia');
  return e;
}
