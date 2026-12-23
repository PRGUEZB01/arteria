import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CENTRO, dibujar } from '../src/features/relaciones/dibujo.ts';
import { revisarGrupos, revisarRelaciones } from './reglas.mjs';

const leer = (n) => JSON.parse(readFileSync(new URL(`../content/${n}.json`, import.meta.url), 'utf8'));
const nombres = new Map(leer('artistas').map((a) => [a.id, a.nombre]));

test('en ningún árbol se pisan ni se salen las piezas, en móvil y en ordenador', () => {
  for (const { artista, relaciones } of leer('biografias'))
    for (const ancho of [332, 362, 402, 600, 760]) {
      const { nodos, centro, alto } = dibujar(relaciones, ancho, nombres.get(artista));
      assert.equal(nodos.length, relaciones.length);
      const cajas = nodos.map((n) => ({ q: n.relacion.nombre, x1: n.x - n.ancho / 2, x2: n.x + n.ancho / 2, y1: n.y, y2: n.y + n.alto }));
      cajas.push({ q: 'centro', x1: centro.x - 50, x2: centro.x + 50, y1: centro.y, y2: centro.y + centro.alto });
      cajas.forEach((a, i) => {
        assert.ok(a.x1 >= -1 && a.x2 <= ancho + 1 && a.y1 >= 0 && a.y2 <= alto, `${artista} a ${ancho}: ${a.q} se sale`);
        for (const b of cajas.slice(i + 1))
          assert.ok(a.x2 <= b.x1 || b.x2 <= a.x1 || a.y2 <= b.y1 || b.y2 <= a.y1, `${artista} a ${ancho}: ${a.q} pisa a ${b.q}`);
      });
      assert.ok(CENTRO.cuadro < centro.alto);
    }
});

/** Puntos por los que pasa una línea, para comprobar que no se sale ni cruza a nadie. */
function puntos(d) {
  const out = [];
  let x = 0;
  let y = 0;
  const hasta = (f) => {
    for (let t = 0; t <= 1; t += 0.05) out.push(f(t));
    [x, y] = out.at(-1);
  };
  for (const [, c, resto] of d.matchAll(/([MLVHCQ])([^MLVHCQ]*)/g)) {
    const n = resto.trim().split(/\s+/).map(Number);
    const [a, b] = [x, y];
    if (c === 'M') [x, y] = n;
    if (c === 'L') hasta((t) => [a + (n[0] - a) * t, b + (n[1] - b) * t]);
    if (c === 'V') hasta((t) => [a, b + (n[0] - b) * t]);
    if (c === 'H') hasta((t) => [a + (n[0] - a) * t, b]);
    if (c === 'Q') hasta((t) => [0, 1].map((k) => (1 - t) ** 2 * [a, b][k] + 2 * t * (1 - t) * n[k] + t * t * n[k + 2]));
    if (c === 'C')
      hasta((t) =>
        [0, 1].map((k) => (1 - t) ** 3 * [a, b][k] + 3 * t * (1 - t) ** 2 * n[k] + 3 * t * t * (1 - t) * n[k + 2] + t ** 3 * n[k + 4]),
      );
  }
  return out;
}

test('ninguna línea del árbol se sale de la pantalla ni pasa por encima de otra persona', () => {
  for (const { artista, relaciones } of leer('biografias'))
    for (const ancho of [332, 362, 402, 600, 760]) {
      const { nodos, troncos } = dibujar(relaciones, ancho, nombres.get(artista));
      const lineas = [...nodos.map((n) => [n, n.camino]), ...nodos.map((n) => [n, n.linea]), ...troncos.map((d) => [null, d])];
      for (const [suyo, d] of lineas)
        for (const [px, py] of puntos(d)) {
          assert.ok(px >= 8 && px <= ancho - 8, `${artista} a ${ancho}: una línea llega a ${Math.round(px)}`);
          const pisa = nodos.find((n) => n !== suyo && Math.abs(px - n.x) < n.ancho / 2 - 1 && py > n.y + 1 && py < n.y + n.alto - 1);
          assert.ok(!pisa, `${artista} a ${ancho}: la línea de ${suyo?.relacion.nombre ?? 'el tronco'} pisa a ${pisa?.relacion.nombre}`);
        }
    }
});

const persona = (id, nace, muere) => [id, { id, nombre: id, nacimiento: { anio: nace }, fallecimiento: { anio: muere } }];
const gente = new Map([persona('a', 1500, 1550), persona('b', 1520, 1580), persona('c', 1700, 1760)]);
const con = (tipo, artista) => ({ relaciones: [{ tipo, artista, nombre: artista, texto: 'x' }] });
const errores = (bios) => revisarRelaciones(new Map(Object.entries(bios)), gente).join();

test('una relación entre dos artistas de la app consta en las dos fichas', () => {
  assert.equal(errores({ a: con('discipulo', 'b'), b: con('maestro', 'a') }), '');
  assert.match(errores({ a: con('discipulo', 'b'), b: { relaciones: [] } }), /no consta en la otra/);
  assert.match(errores({ a: con('maestro', 'b'), b: con('maestro', 'a') }), /se contradice/);
});
test('las fechas de una relación tienen que cuadrar', () => {
  assert.match(errores({ a: con('contemporaneo', 'c'), c: con('contemporaneo', 'a') }), /no coincidió en vida/);
  assert.match(errores({ a: con('influencia', 'c'), c: con('influyo', 'a') }), /fechas no cuadran/);
});
test('ninguna obra se queda fuera de los filtros', () => {
  const grupos = [{ id: 'g', en_catalogo: ['Prado'] }];
  assert.deepEqual(revisarGrupos(grupos, ['Prado', 'Prado']), []);
  assert.match(revisarGrupos(grupos, ['Prado', 'Louvre']).join(), /«Louvre» está en 0/);
});
