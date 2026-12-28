const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../fixtures/prices.js'); require('../core.js'); require('../advisor.js'); require('../pc.js'); require('../find.js');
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
  assert.match(j.url, /maxPrice=800000/); assert.match(decodeURIComponent(b.url), /maxPrice=\["800000"\]/); assert.match(d.url, /only_on_sale=true&price=1000__800000$/);
  assert.equal(C.goodsRange(0), null);
});

test('시세표: 어림값은 매물을 못 찾은 부품뿐이고 모든 부품에 값이 있다', () => {
  assert.deepEqual(C.REF.guess, ['i13400f', 'p400', 'p550', 'matx']);
  for (const [slot, list] of Object.entries(C.PARTS)) for (const p of list) if (!p.none && p.id !== 'stock') assert.ok(C.priceOf(p, {}).won > 0, `${slot} ${p.id}`);
});

test('카테고리: 큰 카테고리 4개가 모든 종류를 한 번씩 담고, 그림이 있다', () => {
  require('../icons.js');
  assert.deepEqual(C.GROUPS.map(g => g.name), ['컴퓨터', 'IT기기', '가전', '생활']);
  const kinds = C.GROUPS.flatMap(g => g.kinds);
  assert.deepEqual([...kinds].sort(), C.GOODS.map(g => g.id).sort());
  for (const k of [...kinds, ...C.GROUPS.map(g => g.id), 'house', 'safe', 'ask', 'build', 'swap', 'deal']) assert.match(C.ICON[k] || '', /^<(rect|circle|path)/, k);
});

test('카테고리: 이름만 적어도 알맞은 곳으로 간다', () => {
  const at = q => C.groupOf(C.guessGoods(q));
  for (const q of ['RTX 4070', '게이밍 본체', '맥북 에어', '27인치 모니터', '무선 키보드', '컴퓨터', 'i5-12400F', '캐논 프린터']) assert.equal(at(q), 'pc', q);
  for (const q of ['아이폰 14', '갤럭시탭', '갤럭시 워치6', '닌텐도 스위치', '캐논 카메라', '마샬 스피커']) assert.equal(at(q), 'it', q);
  for (const q of ['엘지 냉장고', '세탁기', '삼성 65인치 TV', '식기 건조기', '다이슨 공기청정기', '안마의자', '무선 청소기']) assert.equal(at(q), 'elec', q);
  for (const q of ['게이밍 의자', '컴퓨터 책상', '캠핑 의자', '유모차', '전기자전거', '나이키 신발', '골프채']) assert.equal(at(q), 'life', q);
  assert.equal(at('바이올린'), '');
});

test('카테고리: PC 부품은 Ti, Super, X가 붙으면 다른 제품으로 본다', () => {
  for (const [q, t] of [['RTX 4060', 'RTX 4060 Ti 8G'], ['RTX 4070', 'RTX4070 슈퍼'], ['RTX 4070', 'RTX 4070super'], ['라이젠 5600', '라이젠 5600X'], ['라이젠 5600', '라이젠 5600G'], ['라이젠 5700X', '라이젠 5700X3D'], ['RX 6700', 'RX 6700 XT']]) assert.equal(why(q, t), '다른 제품', t);
  for (const [q, t] of [['RTX 4060', 'RTX 4060 8GB 팝니다'], ['RTX 4060', 'RTX 4060 8G'], ['RTX 4060 Ti', '4060Ti RTX 4060 Ti 팔아요'], ['라이젠 5600X', '라이젠 5600X 박스']]) assert.equal(why(q, t), '', t);
});

test('찾기: 갤럭시를 빼고 적어도 휴대폰으로 알아보고, 모르는 이름은 지우지 않는다', () => {
  for (const q of ['S26 울트라 512', 's25 자급제', 'S24', 'S25+ 256']) assert.equal(C.guessGoods(q), 'phone', q);
  assert.equal(C.guessGoods('갤럭시탭 S10 울트라'), 'tablet');
  assert.notEqual(C.guessGoods('삼성 S27AG500 모니터'), 'phone');
  assert.equal(why('S26 울트라 512', '갤럭시 S26 울트라 512GB 자급제'), '');
  assert.equal(C.keepName('S26 울트라 512', 'phone'), 'S26 울트라 512');
  assert.equal(C.keepName('바이올린', 'baby'), '바이올린');
  assert.equal(C.keepName('아이폰 15', 'tablet'), '');
});

test('맥스튜디오는 한글과 영어로 찾아도 칩 8종을 모두 표시한다', () => {
  for (const name of ['맥스튜디오','맥 스튜디오','MacStudio','Mac Studio']) {
    assert.equal(C.guessGoods(name),'desk');
    assert.equal(new Set(C.studioOptions(name).map(x=>x.chip)).size,8);
    for (const row of C.studioOptions(name)) {
      assert.deepEqual(C.studioOptions(row.q),[row]);
      assert.equal(!!row.price,row.count>=5);
      assert.equal(why(row.q,row.q),'');
    }
  }
});
test('같은 칩도 메모리와 저장 공간이 정확히 일치한 매물만 비교한다', () => {
  const q='맥 스튜디오 M1 Max 64GB 1TB';
  assert.equal(C.goodsKey(q),C.goodsKey('MacStudio M1맥스 64기가 1테라'));
  assert.equal(why(q,'맥스튜디오 M1Max 64/1T'),'');
  for (const other of ['M1 Max 32GB 1TB','M1 Max 64GB 512GB','M1 Max 64GB','M1 울트라 64기가 1테라','M2Max 64GB 1TB','M1 Max 64GB 1TB 미개봉']) assert.ok(why(q,'맥스튜디오 '+other));
  assert.equal(C.studioOptions('맥스튜디오 M1 Ultra')[0].price,0);
  assert.equal(C.studioOptions('맥스튜디오 M1 Max 32/512')[0].price,1850000);
  assert.equal(C.studioOptions('맥스튜디오 M1 Max 64GB 512GB').length,0);
});

test('맥 스튜디오 매물 비교는 다른 칩과 불명확한 용량을 빼고 합산한다', () => {
  const q='맥 스튜디오 M1 Max 32GB 512GB';
  const text=['맥스튜디오 M1 Max 512GB 32GB 175만원','Mac Studio M2 Max 32GB 512GB 199만원','맥스튜디오 M1 Max 512GB 200만원','맥스튜디오 M1 Max 32/512 M2 Max 190만원'].join('\n');
  const result=C.judge(C.parseListings(text,'any',C.goodsItem(q)));
  assert.equal(result.count,1);
  assert.equal(result.median,1750000);
  assert.equal(result.dropped.length,3);
});
