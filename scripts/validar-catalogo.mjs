// Revisa el catálogo y prepara la lista de imágenes que se incluyen en la app.
// Uso: npm run validar
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LADO_MINIMO_RETRATO, revisar, revisarArtista, revisarDetalle, revisarGrupos, revisarEstilo, revisarHistoria, revisarImagen, revisarParte, revisarPieza, revisarRelaciones } from './reglas.mjs';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const leer = (n) => JSON.parse(readFileSync(`${raiz}content/${n}.json`, 'utf8'));
const obras = [...leer('catalogo_60_obras'), ...leer('catalogo_movimientos')];
const imagenes = new Map(leer('imagenes').map((i) => [i.id, i]));
const fichas = new Map(leer('fichas').map((f) => [f.obra, f]));
const fuentes = leer('fuentes');
const previas = leer('previas');
const listaArtistas = leer('artistas');
const biografias = new Map(leer('biografias').map((b) => [b.artista, b]));
const artistas = new Set(listaArtistas.map((a) => a.id));

const miniatura = (id) => `assets/miniaturas/${id}.jpg`;
const mediana = (id) => `assets/medianas/${id}.jpg`;
const deSala = (id) => `assets/salas/${id}.jpg`;
/** Archivos de una imagen que no están en la carpeta. */
const faltan = (i) => [
  ...[i.archivo, miniatura(i.id), deSala(i.id), mediana(i.id)].filter((a) => !existsSync(raiz + a)).map((a) => `no existe ${a}`),
  ...(previas[i.id] ? [] : ['no está en previas.json: ejecuta scripts/miniaturas.py']),
];

let fallos = 0;
const vistos = new Set();
for (const obra of obras) {
  const imagen = imagenes.get(obra.imagen);
  const errores = revisar(obra, imagen, artistas, fichas.get(obra.id), fuentes.filter((f) => f.obra === obra.id).length);
  if (vistos.has(obra.id)) errores.push('identificador repetido');
  vistos.add(obra.id);
  if (imagen) errores.push(...faltan(imagen));
  if (errores.length) {
    fallos++;
    console.error(`✗ ${obra.id} · ${obra.titulo ?? 'sin título'}\n    ${errores.join('\n    ')}`);
  }
}

// Los artistas con alguna obra en la app necesitan su ficha.
const listas = obras.filter((o) => o.estado === 'contrastada');
const visibles = { obras: new Set(listas.map((o) => o.id)), artistas: new Set(listas.map((o) => o.artista)) };
const conFicha = listaArtistas.filter((a) => visibles.artistas.has(a.id));
for (const a of conFicha) {
  const errores = revisarArtista(a, biografias.get(a.id), fuentes.filter((f) => f.artista === a.id).length, visibles);
  if (a.retrato) {
    const imagen = imagenes.get(a.retrato.imagen);
    if (!imagen) errores.push('el retrato no tiene imagen registrada');
    else errores.push(...revisarImagen(imagen, false, a.retrato.obra ? undefined : LADO_MINIMO_RETRATO));
    if (imagen) errores.push(...faltan(imagen));
  }
  if (errores.length) {
    fallos++;
    console.error(`✗ ${a.id}\n    ${errores.join('\n    ')}`);
  }
}
const historias = leer('historias');
for (const h of historias) {
  const errores = revisarHistoria(h, visibles.obras);
  if (historias.filter((x) => x.id === h.id).length > 1) errores.push('identificador repetido');
  if (errores.length) {
    fallos++;
    console.error(`✗ historia «${h.id}»\n    ${errores.join('\n    ')}`);
  }
}
const estilos = leer('estilos');
for (const x of estilos) {
  const errores = revisarEstilo(x, visibles.obras, estilos.map((y) => y.id));
  // Las etiquetas que reparten una sala entre dos movimientos tienen que existir en sus fichas.
  for (const m of x.en ?? []) if (!listas.some((o) => o.categoria === x.sala && fichas.get(o.id).movimiento === m)) errores.push(`en su sala no hay obras de «${m}»`);
  if (errores.length) {
    fallos++;
    console.error(`✗ movimiento «${x.nombre}»\n    ${errores.join('\n    ')}`);
  }
}
const deConjunto = [
  ...revisarRelaciones(new Map([...biografias].filter(([id]) => visibles.artistas.has(id))), new Map(conFicha.map((a) => [a.id, a]))),
  ...revisarGrupos(
    leer('museos'),
    listas.map((o) => o.museo),
  ),
  ...revisarGrupos(
    leer('movimientos'),
    listas.map((o) => fichas.get(o.id).movimiento),
  ),
];
const musica = leer('musica');
const grabacion = (id) => `assets/musica/${id}.mp3`;
const compositores = new Set(musica.compositores.map((c) => c.id));
for (const p of musica.piezas) {
  const errores = revisarPieza(p, compositores);
  if (!existsSync(raiz + grabacion(p.id))) errores.push(`no existe ${grabacion(p.id)}`);
  if (musica.piezas.filter((q) => q.id === p.id).length > 1) errores.push('identificador repetido');
  deConjunto.push(...errores.map((e) => `${p.id}: ${e}`));
}
const [vida, detalles] = [leer('victor'), leer('musicos')];
deConjunto.push(...vida.flatMap((p) => revisarParte(p).map((e) => `don Víctor, «${p.titulo}»: ${e}`)), ...detalles.flatMap((d) => revisarDetalle(d, musica).map((e) => `comentario «${d.dice?.slice(0, 40)}…»: ${e}`)));
fallos += deConjunto.length;
for (const e of deConjunto) console.error(`✗ ${e}`);
if (fallos) {
  console.error(`\n${fallos} fichas con errores. No se genera nada.`);
  process.exit(1);
}

// Solo llegan a la app las obras cuyos datos están contrastados con el museo.
const fotos = [...listas.map((o) => o.imagen), ...conFicha.flatMap((a) => (a.retrato && !a.retrato.obra ? a.retrato.imagen : []))];
const lista = (ruta) => fotos.map((id) => `  '${id}': require('@/${ruta(id)}'),`).join('\n');
writeFileSync(
  `${raiz}src/data/imagenes.ts`,
  `// Archivo generado por «npm run validar». No lo edites a mano.\nexport const IMAGENES: Record<string, number> = {\n${lista((id) => imagenes.get(id).archivo)}\n};\n\n// Versiones pequeñas para la galería y las listas.\nexport const MINIATURAS: Record<string, number> = {\n${lista(miniatura)}\n};\n\n// Para salas y fichas en el móvil.\nexport const DE_SALA: Record<string, number> = {\n${lista(deSala)}\n};\n\n// Para salas y fichas en pantallas grandes.\nexport const MEDIANAS: Record<string, number> = {\n${lista(mediana)}\n};\n`,
);
writeFileSync(
  `${raiz}src/data/musica-archivos.ts`,
  `// Archivo generado por «npm run validar». No lo edites a mano.\nexport const MUSICA: Record<string, number> = {\n${musica.piezas.map((p) => `  '${p.id}': require('@/${grabacion(p.id)}'),`).join('\n')}\n};\n`,
);
// La misma lista que enseña la app, para quien mire el proyecto en GitHub.
const enlace = (t, u) => (u ? `[${t}](${u})` : t);
const tituloDe = (id) => {
  const o = listas.find((x) => x.imagen === id);
  if (o) return `${o.titulo}, de ${listaArtistas.find((a) => a.id === o.artista).nombre}`;
  return conFicha.find((a) => a.retrato?.imagen === id).retrato.titulo;
};
writeFileSync(
  `${raiz}CREDITOS.md`,
  `# Créditos y licencias

Archivo generado por \`npm run validar\`. Todo es de dominio público o tiene una licencia que permite compartirlo. El proyecto no es comercial.

## Fotos (${fotos.length})

Se ha reducido su tamaño. En la vista en 3D, las esculturas se muestran sin el fondo de la foto: cada recorte tiene la misma licencia que su foto.

Los marcos son un adorno de la app, no los originales de los cuadros. Unos se calculan con scripts/marcos.py y otros se han hecho con inteligencia artificial.

${fotos
  .map((id) => imagenes.get(id))
  .map(
    (i) =>
      `- ${tituloDe(i.id)}. ${i.autor_fotografia ? `Foto: ${i.autor_fotografia}. ` : ''}${enlace('Original', i.web_origen)}. ${enlace(i.licencia, i.url_licencia)}.`,
  )
  .join('\n')}

## Música (${musica.piezas.length})

${musica.piezas
  .map((p) => {
    const autor = musica.compositores.find((c) => c.id === p.compositor).nombre;
    return `- ${autor}. ${p.obra}. ${p.parte}. ${p.interprete}${p.anio ? `, ${p.anio}` : ''}. ${enlace(p.fuente, p.fuente_url)}. ${enlace(p.licencia, p.licencia_url)}. ${p.cambios}`;
  })
  .join('\n')}

## Estilos y movimientos (${estilos.length})

${estilos.map((x) => `- ${x.nombre}. ${x.fuentes.map((f) => enlace(f.nombre, f.url)).join('. ')}.`).join('\n')}

## Historias del bar (${historias.length})

De dónde sale lo que cuenta don Víctor.

${historias
  .map((h) => {
    const propias = h.fuentes.map((f) => enlace(f.nombre, f.url));
    const deObras = (h.obras ?? []).flatMap((o) => fuentes.filter((f) => f.obra === o).map((f) => enlace(f.nombre, f.url)));
    return `- «${h.introduccion}» ${[...propias, ...deObras].join('. ')}.`;
  })
  .join('\n')}

## Don Víctor Quintanar

Lo que cuenta de su vida sale de la novela; el bar al que llega después, y lo que opina ahora, es invención de esta app.

${vida.map((p) => `- ${p.titulo}. ${p.fuentes.map((f) => enlace(f.nombre, f.url)).join('. ')}.`).join('\n')}

## Comentarios del café (${detalles.length})

${detalles.map((d) => `- «${d.dice}» ${enlace(d.fuente.nombre, d.fuente.url)}.`).join('\n')}

## Letras

Familjen Grotesk, con licencia SIL Open Font 1.1.
`,
);
console.log(
  `✓ ${obras.length} obras correctas. ${listas.length} contrastadas con el museo pasan a la app; ${obras.length - listas.length} esperan.\n✓ ${conFicha.length} artistas con ficha; ${conFicha.filter((a) => biografias.has(a.id)).length} con biografía completa y ${[...biografias.values()].flatMap((b) => b.relaciones).length} relaciones.\n✓ ${musica.piezas.length} grabaciones de ${musica.compositores.length} compositores, todas con licencia libre y créditos.\n✓ ${historias.length} historias para el bar, todas con sus fuentes.`,
);
