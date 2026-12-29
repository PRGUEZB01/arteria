import assert from 'node:assert/strict';
import { test } from 'node:test';
import { revisar, revisarArtista, revisarDestacable, revisarPieza, SIN_DATOS } from './reglas.mjs';

const artistas = new Set(['haes']);
const obra = { titulo: 'Prueba', artista: 'haes', categoria: 'paisajismo', museo: 'Museo', estado: 'por contrastar' };
const imagen = {
  origen: 'obra autentica',
  licencia: 'CC0',
  url_licencia: 'https://a.b',
  web_origen: 'https://a.b',
  fecha_verificacion: '2026-12-22',
  ancho: 1500,
  alto: 1200,
};

test('acepta una obra correcta', () => assert.deepEqual(revisar(obra, imagen, artistas), []));
test('rechaza una imagen sin licencia', () =>
  assert.match(revisar(obra, { ...imagen, licencia: null }, artistas).join(), /licencia no admitida/));
test('rechaza licencias no comerciales', () =>
  assert.match(revisar(obra, { ...imagen, licencia: 'CC BY-NC 4.0' }, artistas).join(), /licencia no admitida/));
test('rechaza imágenes generadas con IA', () => assert.match(revisar(obra, { ...imagen, origen: 'ia' }, artistas).join(), /auténtica/));
test('exige el fotógrafo en CC BY', () =>
  assert.match(revisar(obra, { ...imagen, licencia: 'CC BY 3.0' }, artistas).join(), /autor de la fotografía/));
test('exige el fotógrafo en toda escultura', () =>
  assert.match(revisar({ ...obra, categoria: 'esculturas' }, imagen, artistas).join(), /autor de la fotografía/));
test('exige ficha y fuente a las obras que se muestran', () => {
  const mostrada = { ...obra, estado: 'contrastada', ficha_museo: 'https://a.b' };
  const ficha = { descripcion: 'a', contexto: 'b', interpretacion: 'c', curiosidad: 'd' };
  assert.match(revisar(mostrada, imagen, artistas).join(), /ficha/);
  assert.match(revisar(mostrada, imagen, artistas, ficha, 0).join(), /fuente/);
  assert.match(revisar(mostrada, imagen, artistas, { ...ficha, contexto: '' }, 1).join(), /contexto/);
  assert.deepEqual(revisar(mostrada, imagen, artistas, ficha, 1), []);
});
test('en las salas por movimiento exige «Lo destacable» y dos fuentes', () => {
  const mostrada = { ...obra, categoria: 'primitivos-flamencos', estado: 'contrastada', ficha_museo: 'https://a.b' };
  const ficha = { descripcion: 'a', contexto: 'b', interpretacion: 'c', curiosidad: 'd' };
  const destacable = 'Aquí manda el paisaje. Antes era solo el fondo. Mira el río: parte la tabla en dos.';
  assert.match(revisar(mostrada, imagen, artistas, ficha, 2).join(), /destacable/);
  assert.match(revisar(mostrada, imagen, artistas, { ...ficha, destacable }, 1).join(), /dos fuentes/);
  assert.deepEqual(revisar(mostrada, imagen, artistas, { ...ficha, destacable }, 2), []);
});
test('«Lo destacable» habla de la obra y no de la app', () => {
  assert.match(revisarDestacable('Este cuadro está aquí debido a su fama. Es bueno. Es grande.').join(), /habla de la app/);
  assert.match(revisarDestacable('Lo destacable de este cuadro es la luz. Entra por la izquierda. Llega al suelo.').join(), /repite/);
  assert.match(revisarDestacable('Es una obra maestra.').join(), /corto/);
});
test('exige la web de origen', () => assert.match(revisar(obra, { ...imagen, web_origen: null }, artistas).join(), /web de origen/));

const breve = {
  id: 'haes',
  nombre: 'Haes',
  nacimiento: { anio: 1826, lugar: 'Bruselas' },
  fallecimiento: { anio: 1898, lugar: 'Madrid' },
  nacionalidad: 'a',
  profesion: 'b',
  movimiento: 'c',
  periodo: 'd',
  resumen: 'e',
  importancia: 'f',
};
const bio = {
  vida: ['a'],
  formacion: 'b',
  evolucion: 'c',
  epoca: 'd',
  legado: 'e',
  donde: 'f',
  creencias: { consta: SIN_DATOS, evidencias: [] },
  hitos: [
    { anio: 1826, texto: 'Nace' },
    { anio: 1898, texto: 'Muere' },
  ],
  relaciones: [],
};
const ids = new Set(['haes']);
const obras = new Set(['obra-005']);
const ver = (a, b, f = 2) => revisarArtista(a, b, f, { artistas: ids, obras }).join();

test('acepta un artista con lectura rápida y una fuente', () => assert.equal(ver(breve, undefined, 1), ''));
test('acepta una biografía completa', () => assert.equal(ver(breve, bio), ''));
test('exige fuente a todo artista', () => assert.match(ver(breve, undefined, 0), /fuente/));
test('exige dos fuentes a una biografía completa', () => assert.match(ver(breve, bio, 1), /dos fuentes/));
test('exige pruebas al hablar de creencias', () =>
  assert.match(ver(breve, { ...bio, creencias: { consta: 'Era creyente', evidencias: [] } }), /pruebas/));
test('rechaza una cronología desordenada', () => assert.match(ver(breve, { ...bio, hitos: [...bio.hitos].reverse() }), /desordenada/));
test('la cronología cuadra con el nacimiento y la muerte', () =>
  assert.match(ver(breve, { ...bio, hitos: [{ anio: 1820, texto: 'Nace' }, bio.hitos[1]] }), /no coincide/));
test('rechaza enlaces a artistas u obras que no existen', () => {
  assert.match(ver(breve, { ...bio, relaciones: [{ tipo: 'maestro', nombre: 'X', artista: 'nadie', texto: 'x' }] }), /nadie/);
  assert.match(ver(breve, { ...bio, hitos: [bio.hitos[0], { ...bio.hitos[1], obra: 'obra-999' }] }), /obra-999/);
});

const pieza = {
  obra: 'Suite',
  parte: 'Preludio',
  compositor: 'bach',
  interprete: 'Alguien',
  segundos: 100,
  licencia: 'CC BY 3.0',
  licencia_url: 'https://creativecommons.org/licenses/by/3.0/',
  fuente: 'Wikimedia Commons',
  fuente_url: 'https://commons.wikimedia.org/x',
  cambios: 'Solo se ha reducido el tamaño del archivo.',
  fecha_verificacion: '2026-12-23',
};
const enMusica = (cambio) => revisarPieza({ ...pieza, ...cambio }, new Set(['bach'])).join();

test('una grabación necesita intérprete, licencia libre y origen', () => {
  assert.equal(enMusica({}), '');
  assert.match(enMusica({ interprete: '' }), /interprete/);
  assert.match(enMusica({ licencia: 'Todos los derechos reservados' }), /licencia no admitida/);
  assert.match(enMusica({ licencia_url: undefined }), /enlace a la licencia/);
  assert.match(enMusica({ fuente_url: 'http://x' }), /web de origen/);
});
test('una grabación «sin cambios» no se puede retocar, y sus partes van en orden', () => {
  assert.equal(enMusica({ licencia: 'CC BY-NC-ND 3.0' }), '');
  assert.match(enMusica({ licencia: 'CC BY-NC-ND 3.0', cambios: 'Volumen igualado.' }), /no permite modificar/);
  assert.match(enMusica({ partes: [{ segundo: 50 }, { segundo: 20 }] }), /no cuadran/);
  assert.match(enMusica({ termina: 140 }), /no cuadran/);
});
