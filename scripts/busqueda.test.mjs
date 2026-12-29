import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buscar, distancia, iniciales, preparar } from '../src/data/busqueda.ts';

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
test('las palabras pegadas o mal partidas también valen', () => {
  assert.deepEqual(ids('miguelangel'), ['moribundo']);
  assert.deepEqual(ids('nuevayork'), ['toledo']);
  // Los siglos y los años no se pegan: «XVI» no puede salir en el XVII.
  assert.deepEqual(ids('siglo 17'), ['meninas']);
  assert.deepEqual(ids('siglo 16'), ['toledo', 'moribundo']);
});
test('el plural encuentra el singular', () => assert.deepEqual(ids('esclavos'), ['moribundo']));
test('primero lo que falla en una letra y luego lo que se parece de lejos', () => {
  const r = buscar(preparar([{ id: 'bosco', campos: ['El Bosco Bosch'] }, { id: 'bosque', campos: ['Paisaje con bosque'] }]), 'bosh');
  assert.deepEqual([r.ids, r.parecidos], [['bosco'], true]);
});
test('los otros nombres apuntan a obras y artistas que existen', () => {
  const leer = (n) => JSON.parse(readFileSync(new URL(`../content/${n}.json`, import.meta.url), 'utf8'));
  const { obras, artistas } = leer('nombres');
  const deObra = new Set([...leer('catalogo_60_obras'), ...leer('catalogo_movimientos')].map((o) => o.id));
  const deArtista = new Set(leer('artistas').map((a) => a.id));
  assert.deepEqual(Object.keys(obras).filter((id) => !deObra.has(id)), []);
  assert.deepEqual(Object.keys(artistas).filter((id) => !deArtista.has(id)), []);
});
test('un artista sale por la letra de su nombre y por la de sus apellidos', () => {
  assert.deepEqual(iniciales('Diego Velázquez'), ['D', 'V']);
  assert.deepEqual(iniciales('Vincent van Gogh'), ['V', 'G']);
  assert.deepEqual(iniciales('El Greco'), ['E', 'G']);
  assert.deepEqual(iniciales('J. M. W. Turner'), ['J', 'T']);
  assert.deepEqual(iniciales('Élisabeth Vigée Le Brun'), ['E', 'V', 'B']);
  assert.deepEqual(iniciales('Pieter Bruegel el Viejo'), ['P', 'B']);
});
