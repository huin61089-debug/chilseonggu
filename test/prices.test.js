// 실제 시세표를 검사한다. 값이 매주 바뀌므로 금액 자체는 따지지 않는다.
const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../prices.js'); require('../core.js');
const { compare } = require('../check-prices.js');
const C = globalThis.Core;

test('실제 시세표: 모든 부품에 값이 있고 날짜가 맞다', () => {
  const { man, guess, date } = C.REF;
  assert.match(date, /^20\d\d-\d\d-\d\d$/); assert.ok(new Date(`${date}T00:00`) <= new Date(), date);
  for (const [slot, list] of Object.entries(C.PARTS)) for (const p of list) if (!p.none && p.id !== 'stock') assert.ok(C.priceOf(p, {}).won >= 5000, `${slot} ${p.id}`);
  for (const id of guess) assert.ok(man[id] > 0, id);
});

test('시세 갱신 검사: 날짜, 빠진 값, 30% 넘게 튄 값을 막는다', () => {
  const old = { date: '2026-12-27', man: { a: 10, b: 20 }, guess: ['b'] }, day = '2027-01-03';
  const run = (man, more) => compare(old, { date: day, man, guess: ['b'], ...more }, day);
  assert.deepEqual(run({ a: 12, b: 20 }), { bad: [], rows: ['a: 10 → 12 (+20%)'] });
  assert.equal(run({ a: 13, b: 14 }).bad.length, 0);
  assert.equal(run({ a: 13.5, b: 20 }).bad.length, 1);
  assert.equal(compare({ man: { a: 1.5 } }, { date: day, man: { a: 2.4 }, guess: [] }, day).bad.length, 0);
  assert.equal(run({ a: 10 }).bad.length, 2);
  assert.equal(run({ a: 10, b: 20 }, { date: '2026-12-27' }).bad.length, 1);
});
