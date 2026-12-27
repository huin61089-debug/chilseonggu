const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../prices.js'); require('../core.js'); require('../advisor.js'); require('../pc.js'); require('../find.js');
const C = globalThis.Core;
const why = (q, title, cat) => C.goodsItem(q, cat).reject(title);

test('찾기: 같은 휴대폰만 고르고 프로, 플러스는 가른다', () => {
  assert.equal(why('아이폰 15 프로 256', '아이폰15프로 256기가 블랙 팝니다'), '');
  assert.equal(why('아이폰 15 프로 256', 'iPhone 15 Pro 256GB 자급제'), '');
  assert.equal(why('아이폰 15', '아이폰 15 128 화이트'), '');
  for (const t of ['아이폰 15 프로 128', '아이폰 15 Pro Max', '아이폰 15플러스', '아이폰 14', '아이폰 15+ 128'])
    assert.equal(why('아이폰 15', t), '다른 제품', t);
  assert.equal(why('아이폰 16', '아이폰 16e 128'), '다른 제품');
  assert.equal(why('갤럭시 S24', '갤럭시S24 256 자급제'), '');
  assert.equal(why('갤럭시 S24', '갤럭시 S24+ 256'), '다른 제품');
  assert.equal(why('갤럭시 S24', '갤럭시 S24 울트라'), '다른 제품');
  assert.equal(why('갤럭시 Z플립6', '갤럭시 Z 플립 6 256 민트'), '');
});

test('찾기: 부속품과 빌려주는 글을 뺀다', () => {
  assert.equal(why('아이폰 15', '아이폰 15 케이스 새상품'), '부속품');
  assert.equal(why('아이폰 15', '아이폰 15 풀박스 충전기 포함'), '');
  assert.equal(why('아이폰 15 케이스', '아이폰 15 케이스 새상품'), '');
  assert.equal(why('정수기', '정수기 렌탈 이전'), '빌려주는 글');
  assert.equal(why('다이슨 청소기', '다이슨 V11 청소기 배터리 새것'), '');
  assert.equal(why('다이슨 청소기', '다이슨 청소기 먼지통'), '부속품');
});

test('찾기: 가전과 가구도 이름과 크기로 고른다', () => {
  assert.equal(why('LG 냉장고 870리터', '엘지 디오스 냉장고 870L 2019년식'), '');
  assert.equal(why('LG 냉장고 870리터', '삼성 냉장고 870L'), '다른 제품');
  assert.equal(why('65인치 TV', '삼성 65인치 티비 QLED'), '');
  assert.equal(why('65인치 TV', '삼성 75인치 TV'), '다른 제품');
  assert.equal(why('1TB 외장하드', '삼성 외장하드 1테라'), '');
  assert.equal(why('아이패드 에어', '아이패드 에어5 64 스그'), '');
  assert.equal(why('벽걸이 에어컨', 'LG 벽걸이 에어컨 6평'), '');
});

test('찾기: 붙여넣은 검색 화면에서 시세를 낸다', () => {
  const text = `아이폰 15 프로 256 블랙
750,000원
역삼동
3시간 전
아이폰15 프로 256 자급제
78만원
서초동
1일 전
아이폰 15 프로 케이스
10,000원
잠실동
1일 전
아이폰 15 프로 256 삽니다
600,000원
논현동
2일 전
아이폰 15 pro 256gb 티타늄
800,000원
방배동
2일 전
아이폰 15 프로 맥스 256
950,000원
대치동
3일 전
아이폰 15 프로 256 풀박스
820,000원
도곡동
3일 전
아이폰 15 프로 256 급처
600,000원
개포동
4일 전`;
  const r = C.judge(C.parseListings(text, 'any', C.goodsItem('아이폰 15 프로 256')));
  assert.equal(r.count, 5);
  assert.equal(r.median, 780000);
  assert.equal(r.list[0].tag, 'deal');
  assert.deepEqual(r.dropped.map(x => x.why).sort(), ['다른 제품', '다른 제품', '삽니다 글']);
});

test('찾기: 종류를 알아내고, 예시는 모두 자기 종류로 잡힌다', () => {
  for (const g of C.GOODS) {
    assert.ok(g.checks.length >= 3 && (!g.link || /^https:/.test(g.link.url)), g.name);
    for (const t of g.terms) { assert.equal(C.guessGoods(t), g.id, t); assert.equal(why(t, t), '', t); }
  }
  assert.equal(C.guessGoods('바이올린'), '');
  assert.equal(C.goodsOf('').name, '그 밖의 물건');
});

test('찾기: 최대 가격을 적으면 검색 주소에 들어간다', () => {
  const [d, b, j] = C.searchLinks('아이폰 15', '', C.goodsRange(800000));
  assert.match(j.url, /maxPrice=800000/); assert.match(decodeURIComponent(b.url), /maxPrice=\["800000"\]/); assert.match(d.url, /only_on_sale/);
  assert.equal(C.goodsRange(0), null);
});

test('시세표: 어림값은 매물을 못 찾은 부품뿐이고 모든 부품에 값이 있다', () => {
  assert.deepEqual(C.REF.guess, ['i13400f', 'p400', 'p550', 'matx']);
  for (const [slot, list] of Object.entries(C.PARTS)) for (const p of list) if (!p.none && p.id !== 'stock') assert.ok(C.priceOf(p, {}).won > 0, `${slot} ${p.id}`);
});
