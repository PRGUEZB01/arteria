import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AZUCARES, CAFES, colorDe, comentarios, CUANDO, LECHES, queToca } from '../src/features/bar/comanda.ts';
import { leerContadas, parlamentos, siguiente } from '../src/features/bar/turno.ts';

const lista = JSON.parse(readFileSync(new URL('../content/historias.json', import.meta.url), 'utf8'));
/** Azar que se repite siempre igual. */
const dado = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const noche = (cuantas, azar, contadas = []) =>
  Array.from({ length: cuantas }, () => {
    const s = siguiente(contadas, lista, azar);
    contadas = s.contadas;
    return s;
  });

test('hay al menos 30 historias, y todas tratan de una obra', () => {
  assert.ok(lista.length >= 30);
  for (const h of lista) assert.ok(h.obras?.length || h.sobre, h.id);
  assert.ok(lista.filter((h) => h.obras?.length).length >= 30);
});
test('no se repite ninguna hasta haberlas contado todas, y luego se vuelve a empezar', () => {
  for (const s of [3, 77, 1234, 9999]) {
    const vista = noche(lista.length + 1, dado(s));
    assert.equal(new Set(vista.slice(0, -1).map((v) => v.historia.id)).size, lista.length);
    const [penultima, ultima] = vista.slice(-2);
    assert.ok(ultima.vuelta && !penultima.vuelta);
    assert.notEqual(ultima.historia.id, penultima.historia.id);
    assert.deepEqual(ultima.contadas, [ultima.historia.id]);
  }
});
test('dos seguidas casi nunca son de la misma gente', () => {
  let juntas = 0;
  let total = 0;
  for (let s = 1; s <= 60; s++) {
    const v = noche(lista.length, dado(s * 101)).map((x) => x.historia);
    for (let i = 1; i < v.length; i++) {
      total++;
      if (v[i].protagonistas.some((p) => v[i - 1].protagonistas.includes(p))) juntas++;
    }
  }
  assert.ok(juntas / total < 0.05, `${Math.round((juntas / total) * 100)} % seguidas parecidas`);
});
test('no siempre empieza por la misma', () => {
  assert.ok(new Set(Array.from({ length: 40 }, (_, i) => siguiente([], lista, dado(i * 7919 + 1)).historia.id)).size > 12);
});
test('una historia retirada de la biblioteca no estorba', () => {
  const s = siguiente(['ya-no-existe', lista[0].id], lista, dado(5));
  assert.deepEqual(s.contadas, [lista[0].id, s.historia.id]);
});
test('lo guardado se lee aunque esté estropeado', () => {
  for (const t of [null, '', '{', '7', '{}']) assert.deepEqual(leerContadas(t), []);
  assert.deepEqual(leerContadas('["a",3,"b","a"]'), ['a', 'b']);
});
test('cada historia se cuenta entera y en orden', () => {
  for (const h of lista) {
    const p = parlamentos(h);
    assert.equal(p[0], h.introduccion);
    assert.equal(p.at(-1), h.cierre);
    assert.ok(p.length >= 5 && p.every(Boolean));
  }
});

const musica = JSON.parse(readFileSync(new URL('../content/musica.json', import.meta.url), 'utf8'));
const detalles = JSON.parse(readFileSync(new URL('../content/musicos.json', import.meta.url), 'utf8'));
const vida = JSON.parse(readFileSync(new URL('../content/victor.json', import.meta.url), 'utf8'));
test('con cada pieza hay algo que contar, y primero lo que no se ha oído', () => {
  for (const pieza of musica.piezas) {
    const compositor = musica.compositores.find((c) => c.id === pieza.compositor);
    const toca = queToca(pieza, dado(9));
    assert.ok(toca.hasta > toca.desde && toca.hasta <= pieza.segundos, pieza.id);
    const dice = comentarios(toca, compositor, detalles, new Set(), dado(3));
    assert.ok(dice.length >= 5 && dice.length <= CUANDO.length, pieza.id);
    assert.equal(new Set(dice).size, dice.length);
    const otra = comentarios(toca, compositor, detalles, new Set([dice[1]]), dado(3));
    assert.equal(otra.at(-1), dice[1]);
  }
});
test('el café de una pieza muy larga es uno de sus movimientos', () => {
  const trio = musica.piezas.find((p) => p.partes);
  const vistas = new Set(Array.from({ length: 30 }, (_, i) => queToca(trio, dado(i * 7919 + 1)).parte));
  assert.equal(vistas.size, trio.partes.length);
  for (let i = 0; i < 30; i++) assert.ok(queToca(trio, dado(i + 1)).hasta - queToca(trio, dado(i + 1)).desde < 900);
});
test('cuanta más leche, más claro', () => {
  const luz = (h) => parseInt(h.slice(1, 3), 16) + parseInt(h.slice(3, 5), 16) + parseInt(h.slice(5, 7), 16);
  for (let c = 0; c < CAFES.length; c++) for (let l = 1; l < LECHES.length; l++) assert.ok(luz(colorDe(c, l)) > luz(colorDe(c, l - 1)));
  assert.equal(AZUCARES.length, 4);
});
test('don Víctor cuenta su vida por partes, y en una habla de Rojas sin dejar de preferir a Calderón', () => {
  assert.equal(new Set(vida.map((p) => p.id)).size, vida.length);
  const rojas = vida.find((p) => p.id === 'rojas').dice.join(' ');
  for (const t of ['Celestina', 'Calderón', 'buenísima']) assert.ok(rojas.includes(t));
});
test('hay loza para elegir, cada una en su trozo del archivo', () => {
  const tazas = JSON.parse(readFileSync(new URL('../src/features/bar/tazas.json', import.meta.url), 'utf8'));
  assert.deepEqual([...new Set(tazas.map((t) => t.es))].sort(), ['al_plato', 'posar', 'remover', 'tilin']);
  for (let i = 1; i < tazas.length; i++) assert.ok(tazas[i].desde >= tazas[i - 1].desde + tazas[i - 1].dura);
});
