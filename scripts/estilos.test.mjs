import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { edadEn } from '../src/data/edad.ts';
import { centroDe, EN_FILA, enFila } from '../src/features/portada/reparto.ts';
import { revisarEstilo, SALAS_MOVIMIENTO } from './reglas.mjs';

const leer = (n) => JSON.parse(readFileSync(new URL(`../content/${n}.json`, import.meta.url), 'utf8'));
const estilos = leer('estilos');
const artistas = leer('artistas');
const artista = (id) => artistas.find((a) => a.id === id);

test('cada sala de movimientos tiene quien la explique, y retratos y esculturas no', () => {
  for (const s of [...SALAS_MOVIMIENTO, 'paisajismo', 'pintura-clasica']) assert.ok(estilos.some((e) => e.sala === s), s);
  assert.ok(!estilos.some((e) => ['retratos', 'esculturas'].includes(e.sala)));
  assert.equal(new Set(estilos.map((e) => e.id)).size, estilos.length);
});
test('un movimiento sin fuentes o con una obra que no está se rechaza', () => {
  const ids = estilos.map((e) => e.id);
  const todas = new Set(estilos.flatMap((e) => [...e.ver.map((v) => v.obra), e.curiosidad.obra]));
  assert.deepEqual(revisarEstilo(estilos[0], todas, ids), []);
  assert.ok(revisarEstilo({ ...estilos[0], fuentes: [] }, todas, ids).length);
  assert.ok(revisarEstilo(estilos[0], new Set(), ids).length);
});
test('la edad de la cronología es la que cumplía ese año', () => {
  const goya = artista('goya');
  assert.equal(edadEn(goya, { anio: 1746, texto: 'Nace en Fuendetodos.' }), null);
  assert.equal(edadEn(goya, { anio: 1814, texto: 'Pinta El 3 de mayo.' }), '68 años');
  assert.equal(edadEn(goya, { anio: 1919, texto: 'Sus restos se trasladan.' }), null);
  // Murió en abril de 1908 y cumplía en noviembre: 74, no 75.
  assert.equal(edadEn(artista('rico'), { anio: 1908, texto: 'Muere en Venecia.' }), '74 años');
  // De quien no se sabe bien cuándo nació, la edad es aproximada.
  assert.equal(edadEn(artista('tiziano'), { anio: 1538, texto: 'Pinta la Venus.' }), 'unos 48 años');
  assert.equal(edadEn(artista('clara-peeters'), { anio: 1621, texto: 'Muere después de esta fecha.' }), null);
});
test('con el móvil en horizontal, las puertas de una fila caben entre las columnas', () => {
  for (const [ancho, visto] of [[568, 278], [667, 290], [764, 283], [932, 388]])
    for (const total of [EN_FILA, 4]) {
      const { w, h, tramo } = enFila(total, ancho, visto);
      assert.ok(h >= 80 && w < tramo, `${ancho} ${total}`);
      assert.ok(centroDe(0, total, ancho) - w / 2 >= 54);
      assert.ok(centroDe(total - 1, total, ancho) + w / 2 <= ancho - 54);
    }
});

test('en las salas con luz propia, cada obra lleva su objeto', () => {
  const luces = readFileSync(new URL('../src/features/sala/luces.ts', import.meta.url), 'utf8').match(/^ {2}'obra-\d+': .*$/gm);
  assert.ok(luces.length >= 30);
  assert.deepEqual(luces.filter((l) => !l.includes('objeto:')), []);
});
