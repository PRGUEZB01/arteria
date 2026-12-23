import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buscar, distancia, preparar } from '../src/data/busqueda.ts';

const indice = preparar([
  {
    id: 'meninas',
    campos: ['Las meninas', 'Diego Velázquez', 'Museo del Prado Madrid', 'Barroco', 'siglo XVII 1656'],
    texto: 'La infanta Margarita y un perro.',
  },
  {
    id: 'toledo',
    campos: ['Vista de Toledo', 'El Greco', 'The Metropolitan Museum of Art Nueva York Met', 'Manierismo', 'siglo XVI 1599'],
  },
  { id: 'pardo', campos: ['Paisaje del Pardo', 'Antonio Muñoz Degrain', 'Museo del Prado Madrid', 'Realismo', 'siglo XIX 1866'] },
  { id: 'moribundo', campos: ['Esclavo moribundo', 'Miguel Ángel', 'Musée du Louvre París', 'Renacimiento', 'siglo XVI 1513'] },
]);
const ids = (t) => buscar(indice, t).ids;

test('encuentra por título, artista, museo, ciudad, movimiento, siglo y año', () => {
  assert.deepEqual(ids('menin'), ['meninas']);
  assert.deepEqual(ids('velazquez'), ['meninas']);
  assert.deepEqual(ids('Prado'), ['meninas', 'pardo']);
  assert.deepEqual(ids('nueva york'), ['toledo']);
  assert.deepEqual(ids('barroco'), ['meninas']);
  assert.deepEqual(ids('siglo xvi'), ['toledo', 'moribundo']);
  assert.deepEqual(ids('1656'), ['meninas']);
});
test('combina varias palabras en cualquier orden', () => {
  assert.deepEqual(ids('prado XIX'), ['pardo']);
  assert.deepEqual(ids('el museo del Prado barroco'), ['meninas']);
  assert.deepEqual(ids('velázquez louvre'), []);
});
test('da igual escribir con tildes, eñes o mayúsculas', () => assert.deepEqual(ids('MUNOZ'), ids('Muñoz')));
test('sin texto lo enseña todo', () => assert.equal(ids('  ').length, 4));
test('lo que solo menciona la ficha va aparte', () => {
  const r = buscar(indice, 'perro');
  assert.deepEqual([r.ids, r.mencionan, r.parecidos], [[], ['meninas'], false]);
});
test('perdona una errata y avisa', () => {
  const r = buscar(indice, 'velasquez');
  assert.deepEqual([r.ids, r.parecidos], [['meninas'], true]);
  assert.deepEqual(ids('xyz'), []);
  assert.equal(distancia('goya', 'gyoa'), 1);
});
