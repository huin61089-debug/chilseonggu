const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../fixtures/prices.js'); require('../core.js'); require('../advisor.js'); require('../pc.js');
const C = globalThis.Core;

test('모든 부품에 가격과 성능 점수가 있다', () => {
  for (const [slot, list] of Object.entries(C.PARTS)) for (const p of list) {
    if (p.none) continue;
    assert.ok(C.priceOf(p).won > 0, `${slot} ${p.id} 가격`);
    if (slot === 'gpu') assert.ok(C.perf.GPU[p.id], p.id);
    if (slot === 'cpu') assert.ok(C.perf.CPU[p.id], p.id);
  }
});

test('모든 할 일과 수준에서 조립되는 구성을 추천한다', () => {
  for (const u of C.USES) {
    let before = 0;
    C.LEVELS.forEach((_, lv) => {
      const need = C.needFor([u.id], lv), r = C.recommend(need, {});
      assert.ok(r, `${u.name} ${lv}`);
      const fit = C.checkBuild(r.ids, r.size).filter(f => f.level !== 'ok' && f.slot !== 'cpu');
      assert.deepEqual(fit, [], `${u.name} ${lv}`);
      assert.ok(r.sum >= before, `${u.name} ${lv}: 수준이 높은데 더 싸다`);
      before = r.sum;
    });
  }
  const every = C.recommend(C.needFor(C.USES.map(u => u.id), 3), {});
  assert.ok(every && every.ids.ram.endsWith('32'));
});

test('확인한 시세가 있으면 어림값 대신 쓴다', () => {
  assert.equal(C.priceOf(C.part('gpu', 'g3060ti'), { g3060ti: { price: 355000 } }).won, 355000);
  assert.equal(C.priceOf(C.part('gpu', 'g3060ti'), {}).real, false);
  const need = C.needFor(['pubg'], 1), a = C.recommend(need, {});
  const b = C.recommend(need, { [a.ids.gpu]: { price: 9000000 } });
  assert.notEqual(a.ids.gpu, b.ids.gpu);
});

test('갈아타기: 그래픽카드만 모자라면 그래픽카드만 바꾼다', () => {
  const p = C.upgrade({ cpu: 'r5600', board: 'b550', ram: 'ddr4-16', gpu: 'g1060', psu: 'p650' }, C.needFor(['pubg'], 1), {});
  assert.deepEqual(p.changes.map(c => c.slot), ['gpu']);
  assert.equal(p.net, p.buy - p.sell);
  assert.ok(p.sell > 0);
});

test('갈아타기: 같은 보드에 꽂히는 CPU를 먼저 찾고 BIOS를 알려 준다', () => {
  const p = C.upgrade({ cpu: 'r2600', board: 'b450', ram: 'ddr4-16', gpu: 'g3070', psu: 'p650' }, C.needFor(['pubg'], 1), {});
  assert.deepEqual(p.changes.map(c => c.slot), ['cpu']);
  assert.equal(C.part('cpu', p.changes[0].to.id).socket, 'AM4');
  assert.ok(p.notes.some(n => n.includes('BIOS')));
});

test('갈아타기: 충분하면 바꾸지 않고, 파워가 모자라면 함께 바꾼다', () => {
  assert.deepEqual(C.upgrade({ cpu: 'r5600', board: 'b550', ram: 'ddr4-16', gpu: 'g3070', psu: 'p650' }, C.needFor(['lol'], 1), {}).changes, []);
  const p = C.upgrade({ cpu: 'r7500f', board: 'b650', ram: 'ddr5-32', gpu: 'g1060', psu: 'p500' }, C.needFor(['aaa'], 3), {});
  assert.ok(p.changes.some(c => c.slot === 'psu' && c.to.w >= p.watt));
});

test('갈아타기: 부품을 몰라도 계산하고 확인할 것을 알려 준다', () => {
  const p = C.upgrade({ cpu: 'i8400', gpu: 'g1060' }, C.needFor(['valo'], 1), {});
  assert.ok(p && p.changes.length >= 2 && p.notes.length >= 2);
  assert.ok(C.upgrade({}, C.needFor(['web'], 0), {}));
});

test('윈도우 시스템 정보에서 부품을 알아낸다', () => {
  assert.deepEqual(C.detectSpec('프로세서\tAMD Ryzen 5 3600 6-Core Processor   3.60 GHz\n설치된 RAM\t16.0GB(15.9GB 사용 가능)\n그래픽 카드\tNVIDIA GeForce GTX 1060 6GB'), { cpu: 'r3600', gpu: 'g1060', ram: 'ddr4-16' });
  assert.deepEqual(C.detectSpec('Intel(R) Core(TM) i5-9400F CPU @ 2.90GHz\nInstalled RAM 8.00 GB'), { cpu: 'i9400f', ram: 'ddr4-8' });
  assert.equal(C.detectSpec('12th Gen Intel(R) Core(TM) i5-12400F 2.50 GHz').cpu, 'i12400f');
  assert.equal(C.detectSpec('AMD Ryzen 7 7800X3D 8-Core\nRAM 32.0GB').ram, 'ddr5-32');
});

test('갈아타기는 지금보다 낮은 부품을 권하지 않는다', () => {
  const { CPU, GPU } = C.perf;
  for (const cpu of C.PARTS.cpu) for (const b of C.PARTS.board) {
    if (cpu.socket !== b.socket || (b.no || []).includes(cpu.gen)) continue;
    for (const gpu of C.PARTS.gpu) {
      if (gpu.none && !cpu.igpu) continue;
      for (const [use, lv] of [['web', 0], ['pubg', 1], ['aaa', 3]]) {
        const p = C.upgrade({ cpu: cpu.id, board: b.id, ram: `${b.ram.toLowerCase()}-16`, gpu: gpu.id, psu: 'p650' }, C.needFor([use], lv), {});
        assert.ok(p, `${cpu.id} ${b.id} ${gpu.id} ${use}`);
        for (const c of p.changes) {
          if (c.slot === 'cpu') assert.ok(CPU[c.to.id][0] >= CPU[c.from.id][0], `${c.from.id} → ${c.to.id}`);
          if (c.slot === 'gpu' && c.from) assert.ok(GPU[c.to.id][0] >= GPU[c.from.id][0], `${c.from.id} → ${c.to.id} (${use} ${lv})`);
        }
      }
    }
  }
});

test('시세는 범위로 주고, 짐작한 어림값은 더 넓게 잡는다', () => {
  const band = id => { const r = C.priceOf(C.PARTS.cpu.find(p => p.id === id), {}); return [r.low, r.won, r.high, r.guess]; };
  assert.deepEqual(band('r5600'), [123200, 140000, 151200, false]);
  assert.deepEqual(band('i13400f'), [112000, 140000, 168000, true]);
  assert.deepEqual([C.priceOf(C.part('gpu', 'none')).low, C.priceOf(null).high], [0, 0]);
  assert.deepEqual([C.roundSpan(123200, 151200), C.roundSpan(12000, 18000), C.roundSpan(1364000, 1674000)], [[120000, 150000], [12000, 18000], [1350000, 1650000]]);
});

test('범위의 합은 부품 범위를 더한 값이다', () => {
  const a = C.recommend(C.needFor(['pubg'], 1), {}), all = Object.keys(C.PARTS).map(s => C.priceOf(C.part(s, a.ids[s]), {}));
  assert.equal(a.low, all.reduce((n, p) => n + p.low, 0));
  assert.ok(a.low < a.sum && a.sum < a.high);
  const b = C.budgetPlan(800000, a.ids, {}, {});
  assert.deepEqual([b.need, b.needLow, b.needHigh], [a.sum, a.low, a.high]);
  const p = C.upgrade({ cpu: 'r5600', board: 'b550', ram: 'ddr4-16', gpu: 'g1060', psu: 'p650' }, C.needFor(['pubg'], 1), {});
  assert.deepEqual([p.low, p.high], [p.buyLow - p.sellHigh, p.buyHigh - p.sellLow]);
  assert.ok(p.low < p.net && p.net < p.high);
});

test('판정은 화면에 보이는 범위와 어긋나지 않는다', () => {
  const ids = C.PRESETS.find(p => p.id === 'fhd').parts, tag = (t, m = {}) => C.quickCheck(t, ids, m).tag;
  assert.deepEqual(['라이젠 5600 CPU 12만원', '라이젠 5600 CPU 13만원', '라이젠 5600 CPU 16만원'].map(t => tag(t)), ['deal', 'fair', 'high']);
  assert.deepEqual(['i5-13400F CPU 11만원', 'i5-13400F CPU 12만원', 'i5-13400F CPU 16만원', 'i5-13400F CPU 17만원'].map(t => tag(t)), ['deal', 'fair', 'fair', 'high']);
  assert.equal(C.dealRange(140000, true).max, 112000);
  const pc = n => C.checkPC(`라이젠 5600X RTX 3070 16GB 1TB 게이밍 PC ${n / 10000}만원`, {}), base = pc(750000);
  assert.equal(base.low, base.rows.reduce((n, x) => n + x.low, 0));
  assert.deepEqual([base.low - 10000, base.low + 10000, base.high - 10000, base.high + 10000].map(n => pc(Math.round(n / 1000) * 1000).tag), ['deal', 'fair', 'fair', 'high']);
});

test('조사한 지 30일이 넘은 시세만 오래됐다고 알린다', () => {
  const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h);
  assert.equal(C.daysOld('2026-12-27', at(2026, 12, 27, 23)), 0);
  assert.equal(C.isOld('2026-12-27', at(2027, 1, 26)), false);
  assert.equal(C.isOld('2026-12-27', at(2027, 1, 27, 0)), true);
  assert.equal(C.daysOld('2026-12-27', at(2027, 1, 27, 0)), 31);
  assert.equal(C.isOld('2026-12-27', at(2026, 12, 1)), false);
  assert.equal(C.isOld(undefined), false);
  assert.equal(C.priceOf(C.part('gpu', 'g3070'), {}).date, C.REF.date);
  // 직접 확인한 값을 먼저 쓰되, 30일이 넘었고 시세표가 더 새것이면 시세표를 쓴다.
  const mine = date => C.priceOf(C.part('gpu', 'g3070'), { g3070: { price: 1, date } });
  assert.deepEqual([mine(C.REF.date).real, mine(C.REF.date).won], [true, 1]);
  assert.deepEqual([mine('2026-01-02').real, mine('2026-01-02').date], [false, C.REF.date]);
});
