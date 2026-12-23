import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as p from '../src/data/personal.ts';
import { textoDe } from '../src/features/compartir/texto.ts';

const guardarYLeer = (datos) => p.leer(JSON.stringify(datos));

test('lo guardado se recupera igual', () => {
  let d = p.alternarFavorita(p.VACIO, 'obra-001');
  d = p.crearSala(d, 'mi-1', ' Paisajes   tranquilos ', ['obra-002']);
  d = p.anotarVisita(d, 'obra-003', 1000);
  assert.deepEqual(guardarYLeer(d), d);
  assert.equal(d.salas[0].nombre, 'Paisajes tranquilos');
});
test('sin datos o con datos rotos se empieza de cero', () => {
  for (const t of [null, '', '{', 'null', '7', '"x"', '[]']) assert.deepEqual(p.leer(t), p.VACIO);
});
test('un dato estropeado no borra los demás', () => {
  const d = p.leer(
    JSON.stringify({ favoritas: ['a', 5, 'a', null], salas: [null, { id: 'x' }, { id: 'mi-1', nombre: 'Una' }], visitas: 'no' }),
  );
  assert.deepEqual(d, { version: 1, favoritas: ['a'], salas: [{ id: 'mi-1', nombre: 'Una', obras: [] }], visitas: [] });
});
test('marcar y desmarcar una favorita', () => {
  const d = p.alternarFavorita(p.alternarFavorita(p.VACIO, 'a'), 'b');
  assert.deepEqual(d.favoritas, ['b', 'a']);
  assert.deepEqual(p.alternarFavorita(d, 'b').favoritas, ['a']);
});
test('las visitas no se repiten y la última va primero', () => {
  const d = ['a', 'b', 'a'].reduce((x, o, i) => p.anotarVisita(x, o, i), p.VACIO);
  assert.deepEqual(d.visitas, [
    { obra: 'a', cuando: 2 },
    { obra: 'b', cuando: 1 },
  ]);
});
test('ordenar las obras de una sala sin salirse', () => {
  let d = p.crearSala(p.VACIO, 'mi-1', 'Una', ['a', 'b', 'c']);
  assert.deepEqual(p.moverEnSala(d, 'mi-1', 'c', -1).salas[0].obras, ['a', 'c', 'b']);
  assert.deepEqual(p.moverEnSala(d, 'mi-1', 'a', -1).salas[0].obras, ['a', 'b', 'c']);
  assert.deepEqual(p.moverEnSala(d, 'mi-1', 'c', 1).salas[0].obras, ['a', 'b', 'c']);
  d = p.alternarEnSala(p.alternarEnSala(d, 'mi-1', 'b'), 'mi-1', 'd');
  assert.deepEqual(d.salas[0].obras, ['a', 'c', 'd']);
});
test('el nombre de una sala no puede faltar ni repetirse', () => {
  const d = p.crearSala(p.VACIO, 'mi-1', 'Retratos');
  assert.match(p.problemaDeNombre(d, '   '), /Escribe/);
  assert.match(p.problemaDeNombre(d, 'retratos '), /Ya tienes/);
  assert.equal(p.problemaDeNombre(d, 'Retratos', 'mi-1'), null);
  assert.equal(p.limpiarNombre('x'.repeat(90)).length, p.LARGO_NOMBRE);
});
test('borrar una sala deja las demás y las favoritas', () => {
  const d = p.alternarFavorita(p.crearSala(p.crearSala(p.VACIO, 'mi-1', 'Una', ['a']), 'mi-2', 'Dos'), 'a');
  const r = p.borrarSala(d, 'mi-1');
  assert.deepEqual([r.salas.map((s) => s.id), r.favoritas], [['mi-2'], ['a']]);
});
test('las fechas se dicen con palabras', () => {
  const ahora = new Date(2027, 0, 2, 9).getTime();
  assert.equal(p.diaDe(new Date(2027, 0, 2, 0, 5).getTime(), ahora), 'Hoy');
  assert.equal(p.diaDe(new Date(2027, 0, 1, 23, 59).getTime(), ahora), 'Ayer');
  assert.equal(p.diaDe(new Date(2026, 11, 20).getTime(), ahora), '20 de diciembre de 2026');
});
test('al compartir va el enlace oficial del museo', () => {
  const obra = {
    titulo: 'Las meninas',
    fecha: '1656',
    museo: 'Museo del Prado',
    ficha_museo: 'https://museo',
    artista: { nombre: 'Velázquez' },
    derechos: { web_origen: 'https://foto' },
  };
  assert.equal(textoDe(obra), '«Las meninas», de Velázquez (1656).\nEstá en: Museo del Prado.\nhttps://museo');
  assert.match(textoDe({ ...obra, ficha_museo: null }), /https:\/\/foto$/);
  assert.match(textoDe({ ...obra, atribucion: 'Atribuida a Bernini' }), /^«Las meninas», atribuida a Bernini \(1656\)/);
});
