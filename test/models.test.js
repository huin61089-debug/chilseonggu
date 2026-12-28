const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../fixtures/prices'); require('../core'); require('../find'); require('../models');
const C=globalThis.Core;
const quote=q=>C.exactModel(q,C.modelOptions(q));
test('모델 검색은 사양을 생략했을 때 첫 가격을 임의로 쓰지 않는다',()=>{
  assert.equal(quote('아이폰 15 프로'),undefined);
  assert.equal(quote('아이폰 15 프로 512GB'),undefined);
  assert.equal(quote('iPhone15 Pro 256GB').price,630000);
  assert.equal(quote('S25 울트라 512').price,905000);
  assert.equal(quote('S25 울트라 256').price,815000);
  assert.equal(quote('맥북 에어 M2 13인치 8GB 256GB').price,755000);
  assert.equal(quote('맥북 에어 M2 13인치 16GB 256GB').price,900000);
  assert.equal(quote('RTX 4060 Ti').part,true);
  assert.equal(quote('맥스튜디오 M1 Max 32/512').price,1850000);
});
test('등록된 모델의 중위값은 두 장터 표본의 범위 안에 있으며 5건 이상이다',()=>{
  const seen=new Set();
  for(const family of ['아이폰','갤럭시','맥북','맥미니','아이패드','애플워치','에어팟','PS5','스위치','스탠바이미','로보락','스마트모니터']){
    for(const row of C.modelOptions(family)) {
      assert.ok(row.b && row.j && row.count>=5);
      assert.ok(row.min<=row.price && row.price<=row.max);
      assert.equal(quote(row.q).price,row.price);
      assert.equal(C.comparisonItem(row.q,C.guessGoods(row.q)).reject(row.q),'');
      seen.add(row.q);
    }
  }
  assert.ok(seen.size>=21);
});
test('여러 장터에서 붙인 글은 모델과 용량별로 분리하고 부속품과 불명확한 사양을 뺀다',()=>{
  const item=C.comparisonItem('아이폰','phone');
  const titles=['아이폰 15 128GB 블루','아이폰15 프로 128','아이폰15프로256기가','아이폰 15','아이폰 15 프로 케이스 128GB','아이폰 15 프로 128 미개봉'];
  const parsed=C.parseListings(titles.map((t,i)=>t+' '+(40+i)+'만원').join('\n'),'any',item);
  const r=C.splitModels(parsed,'phone');
  assert.equal(r.groups.size,3);
  assert.equal(r.missing.length,1);
  assert.equal(parsed.filter(x=>x.why).length,2);
  assert.ok(C.comparisonItem('갤럭시 S25 울트라 256','phone').reject('갤럭시 S25 울트라 512GB'));
});
test('등록되지 않은 냉장고·세탁기·모니터도 모델 번호와 용량을 분리한다',()=>{
  for(const [cat,items] of [
    ['fridge',['LG 냉장고 F873S11E 870L','LG 냉장고 F873S11E 870리터','LG 냉장고 F873S11F 870L']],
    ['wash',['삼성 세탁기 21kg','삼성 세탁기 21KG','삼성 세탁기 24kg']],
    ['monitor',['게이밍 모니터 27인치 144hz','모니터 144Hz 27인치','모니터 27인치 240Hz']]]){
    const r=C.splitModels(items.map(title=>({title})),cat);
    assert.equal(r.groups.size,2,cat);
    assert.equal([...r.groups.values()][0].length,2);
  }
});
test('갤럭시 모델명과 용량을 붙여 쓴 글도 구별한다',()=>{
  assert.equal(C.variant('갤럭시S25울트라512기가','phone'),'S25 울트라 512GB');
  assert.equal(C.variant('GalaxyS25 Ultra 256GB','phone'),'S25 울트라 256GB');
  assert.equal(C.variant('갤럭시 S25 울트라 블랙','phone'),'');
});
