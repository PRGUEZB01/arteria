import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encajada, llevada, MAXIMO } from '../src/features/visor/movimiento.ts';

const m = { ancho: 370, alto: 210, hueco: { ancho: 370, alto: 514 } };
const cerca = (a, b, q) => assert.ok(Math.abs(a - b) < 1e-6, `${q}: ${a} y ${b}`);

test('entera, la foto está siempre centrada', () => {
  assert.deepEqual(encajada({ escala: 1, x: 80, y: -40 }, m), { escala: 1, x: 0, y: 0 });
  assert.equal(encajada({ escala: 0.3, x: 0, y: 0 }, m).escala, 1);
  assert.equal(encajada({ escala: 50, x: 0, y: 0 }, m).escala, MAXIMO);
});
test('al ampliar, lo que hay bajo los dedos sigue bajo los dedos', () => {
  const v = { escala: 2.5, x: 40, y: 10 };
  const n = llevada(v, m, 1.4, 60, 30, 72, 21);
  // El mismo punto de la foto, antes y después.
  cerca((60 - v.x) / v.escala, (72 - n.x) / n.escala, 'x');
  cerca((30 - v.y) / v.escala, (21 - n.y) / n.escala, 'y');
});
test('reducir hasta el final la devuelve a su sitio sin ningún salto', () => {
  let v = encajada({ escala: 6, x: 1e5, y: 1e5 }, m);
  while (v.escala > 1) {
    const n = llevada(v, m, 0.98, 100, 200);
    assert.ok(Math.hypot(n.x - v.x, n.y - v.y) < 45, `salta a ${v.escala}`);
    v = n;
  }
  assert.deepEqual(v, { escala: 1, x: 0, y: 0 });
});
test('no se escapa nunca de la vista', () => {
  for (const escala of [1.2, 2, 4, 6]) {
    const { x, y } = encajada({ escala, x: 1e5, y: -1e5 }, m);
    assert.ok(x - (m.ancho * escala) / 2 <= -m.hueco.ancho / 2 + 60 + 1e-6);
    assert.ok(Math.abs(y) <= Math.max(0, (m.alto * escala - m.hueco.alto) / 2) + 60);
  }
});
