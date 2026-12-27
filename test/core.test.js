// 실행: node --test
const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../fixtures/prices.js');
require('../core.js');
require('../advisor.js');
const C = globalThis.Core;
const P = (s, id) => C.part(s, id);
const levels = (ids, size = 'mATX') => C.checkBuild(ids, size).filter(x => x.level === 'bad').map(x => x.slot);

test('추천 구성 6개는 모두 조립할 수 있다', () => {
  for (const p of C.PRESETS) assert.deepEqual(levels(p.parts), [], p.name);
});

test('안 맞는 조합을 잡아낸다', () => {
  const base = C.PRESETS.find(p => p.id === 'fhd').parts;
  assert.deepEqual(levels({ ...base, cpu: 'i12400f' }), ['board']);
  assert.deepEqual(levels({ ...base, ram: 'ddr5-32' }), ['ram']);
  assert.deepEqual(levels({ ...base, gpu: 'g3080', psu: 'p500' }), ['psu']);
  assert.deepEqual(levels({ ...base, gpu: 'none' }), ['gpu']);
  assert.deepEqual(levels({ ...base, case: 'matx' }, 'ATX'), ['case']);
  assert.deepEqual(levels({ ...base, cpu: 'r5700x' }), ['cooler']);
  assert.deepEqual(levels({ ...base, cpu: 'i11400f', board: 'b460' }), ['board']);
});

test('이름이 비슷한 제품을 구분한다', () => {
  const g = P('gpu', 'g3070').match, ti = P('gpu', 'g3060ti').match, s = P('gpu', 'g1660s').match;
  assert.ok(g('RTX3070 이엠텍') && g('갤럭시 3070 팝니다'));
  assert.ok(!g('RTX 3070 Ti') && !g('3070ti') && !g('3070 티아이'));
  assert.ok(ti('3060Ti 조텍') && !ti('RTX 3060 12GB'));
  assert.ok(s('1660 슈퍼') && s('GTX1660S') && !s('GTX 1660 Ti'));
  assert.ok(P('gpu', 'g4070tis').match('4070 Ti SUPER') && !P('gpu', 'g4070s').match('4070 Ti SUPER'));
  const c = P('cpu', 'r5600').match;
  assert.ok(c('라이젠 5600 팝니다') && !c('라이젠 5600X') && !c('5600G') && !c('DDR5 5600MHz') && !c('RX 5600'));
  assert.ok(P('cpu', 'r7600').match('라이젠5 7600') && !P('cpu', 'r7600').match('RX 7600'));
  assert.ok(P('gpu', 'a7600').match('RX 7600') && !P('gpu', 'a7600').match('라이젠5 7600'));
  const r = P('ram', 'ddr4-16').match;
  assert.ok(r('삼성 DDR4 8GB x2') && r('DDR4 16GB') && !r('DDR4 16G x 2') && !r('DDR5 16GB'));
  assert.ok(P('ram', 'ddr4-32').match('DDR4 16G 2개'));
  assert.ok(P('ssd', 's1000').match('SK하이닉스 P31 NVMe 1TB') && !P('ssd', 's1000').match('980 PRO NVMe 2TB'));
});

test('검색 화면을 복사한 글에서 매물을 뽑는다', () => {
  const text = `최신순
이엠텍 RTX 3070 블랙몬스터
250,000원
역삼동 · 끌올 3시간 전
예약중
갤럭시 RTX3070 화이트
23만 5천원
1일 전
RTX 3070 Ti 조텍
32만원
3070 삽니다
200,000원
RTX3070 게이밍 본체 팝니다
70만원
MSI 3070 트리오 채굴 2만시간 아님
260,000
배송비 3,500원
RTX 3070 정상작동 24만`;
  const items = C.parseListings(text, 'gpu', P('gpu', 'g3070'));
  assert.deepEqual(items.map(i => [i.price, i.why]), [
    [250000, ''], [235000, '예약·판매 끝남'], [320000, '다른 제품'], [200000, '삽니다 글'],
    [700000, '본체 통째로'], [260000, ''], [240000, '']]);
  assert.equal(items[0].title, '이엠텍 RTX 3070 블랙몬스터');
});

test('할인 전 가격이 따로 있어도 한 번만 센다', () => {
  const items = C.parseListings('RTX 3070 팝니다\n225,000원\n250,000원\n2일 전', 'gpu', P('gpu', 'g3070'));
  assert.deepEqual(items.map(i => i.price), [225000]);
});

test('숫자만 적으면 만 원 단위로 읽는다', () => {
  assert.deepEqual(C.parseListings('25 23.5, 31', 'gpu', P('gpu', 'g3070')).map(i => i.price), [250000, 235000, 310000]);
});

test('중간 가격과 비교해 판정하고, 적으면 판정하지 않는다', () => {
  const j = C.judge([12, 20, 25, 25, 26, 32].map(n => ({ title: 't', price: n * 10000, url: '', why: '' })));
  assert.equal(j.median, 250000);
  assert.deepEqual(j.list.map(i => i.tag), ['risky', 'deal', 'fair', 'fair', 'fair', 'high']);
  const few = C.judge([10, 25].map(n => ({ title: 't', price: n * 10000, url: '', why: '' })));
  assert.ok(!few.sure && few.list.every(i => i.tag === 'few'));
});

test('여러 사이트를 차례로 붙여넣으면 합친 매물의 중위값을 낸다', () => {
  const read = text => C.parseListings(text, 'gpu', P('gpu', 'g3070'));
  const daangn = read('RTX 3070 팝니다\n250,000원\n3070 급처\n280,000원'), bunjang = read('RTX 3070 화이트\n330,000원\nRTX 3070 팝니다\n250,000원');
  const all = C.mergeListings(C.mergeListings(daangn, bunjang), read('갤럭시 RTX 3070\n350,000원\nMSI RTX 3070\n460,000원'));
  assert.equal(all.length, 5); // 똑같은 글은 한 번만 센다
  const r = C.judge(all);
  assert.ok(r.enough); assert.equal(r.median, 330000);
});

test('남은 예산을 남은 부품에 다시 나눈다', () => {
  const ids = C.PRESETS.find(p => p.id === 'fhd').parts;
  const a = C.budgetPlan(800000, ids, {}), b = C.budgetPlan(800000, ids, { gpu: { price: 200000 } });
  assert.equal(a.total, 7);
  assert.equal(b.left, 600000);
  assert.ok(b.caps.cpu > a.caps.cpu && b.caps.gpu === undefined);
  assert.ok(Object.values(a.caps).reduce((x, y) => x + y) <= 800000);
  assert.ok(Object.values(C.budgetPlan(100000, ids, { gpu: { price: 200000 } }).caps).every(v => v === 0));
});

test('당근 주소에서 동네를 읽는다', () => {
  assert.equal(C.townFromUrl('https://www.daangn.com/kr/buy-sell/?in=%EC%97%AD%EC%82%BC%EB%8F%99-6035&search=a'), '역삼동-6035');
  assert.equal(C.townFromUrl('https://evil.com/?in=역삼동-6035'), '');
  assert.ok(C.searchLinks('RTX 3070', '역삼동-6035')[0].url.includes('in=%EC%97%AD%EC%82%BC%EB%8F%99-6035&search=RTX%203070'));
});

// 아래 두 시험은 2026-12-27에 본 실제 화면의 줄 순서를 본떠 만든 가짜 매물이다.
const TI = P('gpu', 'g3060ti');
const BUNJANG = `가격
최소
원
70만원~80만원
판매완료 포함
상품1,102
정확도순
AD
799,000원
(특가) 게이밍컴퓨터 10400f 3060
99+
350,000원
부산 RTX 3060 Ti 컬러풀 팝니다
2시간 전
4
46,000 원
공학용 계산기 TI-30X 한글설명서
어느상점
・광고
860,000원
[S급] i5-12400F + RTX 3060 Ti 게이밍 PC
22시간 전
4
1
360,000원
갤럭시 RTX3060 Ti
18시간 전
300,000원
[삽니다.] RTX 3060 Ti 구매합니다
1일 전
7,000원
조텍 RTX 3060 Ti 트윈에지용 쿨링팬
1달 전`;
const JOONGNA = `검색결과
총 93개
판매완료 상품 제외
평균 가격
651,380원
가장 낮은 가격
5,000원
추천순
라이젠 5 5600 RTX 3060ti 게이밍 컴퓨터
850,000원
2시간 전
EVGA RTX 3060 Ti
340,000원
찜
11
채팅
6
3시간 전
라데온 rx6650xt>>rtx3060ti 이상급
320,000원
20시간 전
무료배송
판매완료
이엠텍 3060Ti 화이트
330,000원
1일 전
EVGA RTX 3060 Ti
340,000원
2일 전
GALAX RTX 3060 Ti 그래픽카드
380,000원
찜
3
조텍 3060 Ti 그래픽카드
355,000원`;
const usable = text => C.parseListings(text, 'gpu', TI).filter(i => !i.why).map(i => [i.title, i.price]);

test('번개장터처럼 가격이 먼저 나와도 제목과 맞게 묶는다', () => {
  assert.deepEqual(usable(BUNJANG), [['부산 RTX 3060 Ti 컬러풀 팝니다', 350000], ['갤럭시 RTX3060 Ti', 360000]]);
});
test('중고나라처럼 제목이 먼저 나오는 글도 읽는다', () => {
  assert.deepEqual(usable(JOONGNA), [['EVGA RTX 3060 Ti', 340000], ['GALAX RTX 3060 Ti 그래픽카드', 380000], ['조텍 3060 Ti 그래픽카드', 355000]]);
});
test('두 사이트 글을 이어 붙여도 엇갈리지 않는다', () => {
  assert.equal(usable(BUNJANG + '\n' + JOONGNA).length, 5);
  assert.equal(usable(JOONGNA + '\n3일 전\n' + BUNJANG).length, 5);
});

test('검색어에 제품 이름이 빠지지 않는다', () => {
  assert.equal(P('cpu', 'r5600').q, '라이젠 5600 CPU');
  assert.equal(P('cpu', 'r7800x3d').q, '라이젠 7800X3D CPU');
  assert.equal(P('cpu', 'i12400f').q, 'i5 12400F CPU');
  for (const [slot, list] of Object.entries(C.PARTS))
    for (const p of list) if (!p.none) assert.ok(p.match(p.q), `${slot} ${p.name}: ${p.q}`);
});

test('CPU만 파는 글과 묶음·부속품·광고를 구분한다', () => {
  const text = `216,550 원
AMD Ryzen 5 5600 정품
・광고
9,000원
라이젠 5600 CPU 정품 쿨러 3개 일괄
1일 전
235,000원
메인보드+CPU포함(A520M+Ryzen5 5600)
12일 전
250,000원
Ryzen 5600 b550m 보드셋
1시간 전
165,000원
AMD라이젠5 5600 CPU 팝니다
8달 전
150,000원
라이젠 5600 CPU 쿨러 포함
9일 전`;
  assert.deepEqual(C.parseListings(text, 'cpu', P('cpu', 'r5600')).map(i => i.why), ['새 상품 광고', '묶음 판매', '묶음 판매', '묶음 판매', '', '']);
  const b = P('board', 'b550');
  assert.equal(C.parseListings('B550M 메인보드 (라이젠 5600 가능)\n90,000원\n1일 전', 'board', b)[0].why, '');
  assert.ok(!P('board', 'b660d4').match('B660M DDR5') && P('board', 'b660d5').match('B660M DDR5'));
});

test('매물 글 하나를 통째로 붙여넣으면 판정한다', () => {
  const ids = C.PRESETS.find(p => p.id === 'fhd').parts, market = { g3060ti: { price: 350000 } };
  const q = t => C.quickCheck(t, ids, market);
  const a = q('RTX 3060 Ti 팝니다\n구매가 60만원이었어요\n29만원에 내놓습니다\n택배비 4,000원\n채굴 안 했고 직거래 불가\nhttps://example.com/1');
  assert.deepEqual([a.slot, a.part.id, a.price, a.tag, a.diff, a.why, a.url], ['gpu', 'g3060ti', 290000, 'deal', 17, '', 'https://example.com/1']);
  assert.equal(a.flags.length, 2);
  assert.equal(q('3060ti 15만').tag, 'risky');
  assert.equal(q('3060ti 36만').tag, 'fair');
  assert.equal(q('라이젠 5600 RTX 3060 Ti 게이밍 PC 85만원').why, '본체 통째로');
  assert.deepEqual([q('라이젠 5600 CPU 13만').part.id, q('라이젠 5600 CPU 13만').tag, q('라이젠 5600 CPU 13만').known.real], ['r5600', 'fair', false]);
  assert.equal(a.known.real, true);
  assert.equal(q('B550M 메인보드 라이젠 5600 가능 8만').slot, 'board');
  assert.equal(q('3060ti 팝니다').price, 0);
  assert.ok(q('자전거 팝니다 5만원').none && q('') === null);
});

test('붙여넣은 매물이 적으면 저장해 둔 시세로 비교한다', () => {
  const one = [{ title: 't', price: 300000, url: '', why: '' }];
  assert.equal(C.judge(one).list[0].tag, 'few');
  const j = C.judge(one, 350000);
  assert.ok(j.saved && !j.enough && j.list[0].tag === 'deal');
});

test('꿀매물 검색 주소에 가격과 최신순이 들어간다', () => {
  assert.deepEqual(C.dealRange(355000), { min: 213000, max: 312000 });
  const [d, b, j] = C.searchLinks('RTX 3060 Ti', '', C.dealRange(355000)).map(l => decodeURIComponent(l.url));
  assert.ok(d.endsWith('search=RTX 3060 Ti&only_on_sale=true&price=213000__312000'));
  assert.ok(b.endsWith('/keywords/RTX 3060 Ti?sort=["latest"]&minPrice=["213000"]&maxPrice=["312000"]'));
  assert.ok(j.endsWith('?sort=RECENT_SORT&minPrice=213000&maxPrice=312000'));
  for (const l of C.searchLinks('RTX 3060 Ti', '')) assert.doesNotMatch(l.url, /price/i);
  assert.deepEqual(C.dealRange(355000, false, 250000), { min: 213000, max: 250000 });
  assert.deepEqual(C.dealRange(355000, false, 200000), { min: 1000, max: 200000 });
  assert.deepEqual(C.dealRange(355000, false, 900000), { min: 213000, max: 312000 });
});
