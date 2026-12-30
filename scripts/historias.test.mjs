import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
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

test('hay al menos 30 historias y mucho teatro del Siglo de Oro', () => {
  assert.ok(lista.length >= 30);
  assert.ok(lista.filter((h) => h.arte === 'teatro').length >= 10);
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
test('dos seguidas casi nunca son del mismo arte ni de la misma gente', () => {
  let juntas = 0;
  let total = 0;
  for (let s = 1; s <= 60; s++) {
    const v = noche(lista.length, dado(s * 101)).map((x) => x.historia);
    for (let i = 1; i < v.length; i++) {
      total++;
      if (v[i].arte === v[i - 1].arte || v[i].protagonistas.some((p) => v[i - 1].protagonistas.includes(p))) juntas++;
    }
  }
  assert.ok(juntas / total < 0.2, `${Math.round((juntas / total) * 100)} % seguidas parecidas`);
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
