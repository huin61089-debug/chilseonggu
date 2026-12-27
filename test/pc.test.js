const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../fixtures/prices.js'); require('../core.js'); require('../advisor.js'); require('../pc.js');
const C = globalThis.Core;
const row = (r, slot) => r.rows.filter(x => x.slot === slot).map(x => x.name);

test('본체 글 한 줄에서 부품을 읽는다', () => {
  const r = C.checkPC('라이젠 5600X RTX 3070 16GB 1TB 게이밍 PC 75만원', {});
  assert.deepEqual([row(r, 'cpu'), row(r, 'gpu'), row(r, 'ram'), row(r, 'ssd')], [['라이젠 5 5600X'], ['RTX 3070'], ['DDR4 16GB'], ['SSD 1TB']]);
  assert.equal(r.price, 750000);
  assert.equal(r.gap, r.sum - 750000);
  assert.equal(r.rows.reduce((n, x) => n + x.won, 0), r.sum);
});

test('본체 글 여러 줄에서 부품을 읽고, 글에 없는 것은 짐작으로 표시한다', () => {
  const r = C.checkPC(`배그용 게이밍 컴퓨터 본체 팝니다
CPU : i5-12400F
메인보드 : B660M DDR4
램 : 삼성 DDR4 16GB x 2
그래픽 : RTX 3060 Ti 8GB
SSD : NVMe 512GB / HDD 1TB
가격 : 80만원
모니터도 드려요`, {});
  assert.deepEqual([row(r, 'cpu'), row(r, 'gpu'), row(r, 'ram'), row(r, 'ssd'), row(r, 'board')], [['코어 i5-12400F'], ['RTX 3060 Ti'], ['DDR4 32GB'], ['SSD 500GB'], ['B660 (DDR4)']]);
  assert.equal(r.price, 800000);
  assert.ok(r.rows.find(x => x.slot === 'psu').given === false);
  assert.ok(r.notes.some(n => n.includes('하드디스크')) && r.notes.some(n => n.includes('모니터')));
});

test('램과 그래픽카드 메모리, 저장장치 용량을 헷갈리지 않는다', () => {
  const g = id => C.part('gpu', id), cap = (t, id) => { const c = C.capacities(t, g(id)); return [c.ram, c.ssd, c.hdd]; };
  assert.deepEqual(cap('5600 / RTX 3060 12GB / 32GB / 500GB', 'g3060'), [32, [500], false]);
  assert.deepEqual(cap('RTX 3070 8GB, 램 8GB 2개, SSD 1테라', 'g3070'), [16, [1000], false]);
  assert.deepEqual(cap('RTX 3070 GDDR6 8GB\n메모리 8G*2\nSSD 256GB + 1TB HDD', 'g3070'), [16, [250], true]);
  assert.deepEqual(cap('게이밍 3060ti 16기가 512기가\nSSD 512GB', 'g3060ti'), [16, [500], false]);
  assert.deepEqual(cap('RTX 3070 8GB', 'g3070'), [null, [], false]);
  assert.deepEqual(cap('RTX 3070 램16 ssd 256', 'g3070'), [16, [250], false]);
  assert.deepEqual(cap('RTX 3070 삼성 SSD 970 EVO 1TB', 'g3070'), [null, [1000], false]);
});

test('부품만 파는 글은 본체로 보지 않는다', () => {
  for (const t of ['RTX 3060 Ti 팝니다\n29만원', 'RTX 3070 팝니다 26만원\n5600X 본체에서 쓰던 겁니다', '라이젠 5600 CPU 13만원', '', 'B550 메인보드 7만원'])
    assert.equal(C.checkPC(t, {}), null, t);
});

test('싼 본체와 비싼 본체를 가른다', () => {
  const at = n => C.checkPC(`라이젠 5600 RTX 3060 Ti 램 16GB SSD 1TB 본체 ${n}만원`, {});
  const sum = at(70).sum / 10000;
  assert.equal(at(Math.round(sum * 0.8)).tag, 'deal');
  assert.equal(at(Math.round(sum)).tag, 'fair');
  assert.equal(at(Math.round(sum * 1.3)).tag, 'high');
  assert.equal(at(Math.round(sum * 0.4)).tag, 'risky');
  assert.equal(C.checkPC('라이젠 5600 RTX 3060 Ti 본체 팝니다', {}).tag, '');
});

test('직접 확인한 시세가 있으면 본체 계산에도 쓴다', () => {
  const t = '라이젠 5600 RTX 3060 Ti 램 16GB SSD 1TB 본체 70만원';
  const a = C.checkPC(t, {}).sum, b = C.checkPC(t, { g3060ti: { price: 300000 } }).sum;
  assert.equal(a - b, 55000);
});

test('견적 목록에 없는 부품과 모르는 부품도 다룬다', () => {
  const r = C.checkPC('i7-10700F RTX 2070 SUPER 32GB 본체 60만원', {});
  assert.deepEqual([row(r, 'cpu'), row(r, 'gpu'), r.ids], [['코어 i7-10700'], ['RTX 2070 Super'], null]);
  assert.ok(C.checkPC('i7-4790 GTX 750 본체 10만원', {}).noCpu);
  assert.ok(C.checkPC('게이밍 노트북 i7-12700H RTX 3060 90만원', {}).laptop);
  assert.deepEqual(row(C.checkPC('i5-7600 GTX 1060 컴퓨터 15만원', {}), 'cpu'), ['코어 i5-7600']);
  assert.deepEqual(row(C.checkPC('라이젠7 7700 RTX 4070 컴퓨터 150만원', {}), 'cpu'), ['라이젠 7 7700']);
});

test('본체에 나오는 모든 부품에 값이 있고 자기 이름으로 찾아진다', () => {
  for (const p of [...C.EXTRA.CPUS, ...C.EXTRA.GPUS]) {
    assert.ok(p.man > 0 && p.match(p.name), p.name);
    const slot = p.socket ? 'cpu' : 'gpu', hit = C.PARTS[slot].find(x => !x.none && x.match(p.name));
    assert.equal(hit && hit.id !== 'a580' ? hit.name : undefined, undefined, `${p.name}이 ${hit && hit.name}로 잡힘`);
  }
});

test('본체를 부품으로 모으기로 넘기면 조립되는 구성이다', () => {
  for (const c of C.PARTS.cpu.filter(x => !x.old)) for (const g of ['g3060ti', 'g4080s', 'a7600']) {
    const r = C.checkPC(`${c.name} ${C.part('gpu', g).name} 램 32GB SSD 1TB 본체 150만원`, {});
    assert.ok(r.ids, c.name);
    assert.deepEqual(C.checkBuild(r.ids, 'mATX').filter(f => f.level === 'bad'), [], `${c.name} ${g}`);
  }
});

test('사기 조회할 번호를 글에서 찾는다', () => {
  const f = t => C.findNumbers(t).map(x => [x.kind, x.number]);
  assert.deepEqual(f('010-1234-5678 로 연락 주세요'), [['전화번호', '01012345678']]);
  assert.deepEqual(f('국민은행 123456-01-234567 홍길동\n01098765432'), [['계좌번호', '12345601234567'], ['전화번호', '01098765432']]);
  assert.deepEqual(f('123-456-789012'), [['계좌번호', '123456789012']]);
  assert.deepEqual(f('RTX 3060 Ti 290,000원\nhttps://m.bunjang.co.kr/products/123456789012'), []);
  for (const x of [...C.FRAUD, C.REPORT]) assert.match(x.url, /^https:\/\//);
});
