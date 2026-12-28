import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{summarize,parseRow,search} from '../market/worker.mjs';
const q='아이폰 17 프로';
const sale=(id,price,model='256GB')=>({listing_id:id,price,status:'selling',title:q+' '+model+' 판매 '+id});
const article=(site,n,price)=>({url:site===1?'https://web.joongna.com/product/'+n:'https://www.daangn.com/kr/buy-sell/item-'+n,title:q+' 256GB 블루 '+n,snippet:price});
test('세 장터의 실제 매물 단위로 합산하며 같은 제목·가격과 같은 게시물은 한 번만 센다',()=>{
  const a=sale(1,800000),b=sale(2,900000);
  const r=summarize(q,[[a,b,a,{...a,listing_id:5},sale(4,1100000),sale(6,4000000),sale(9,1400000,'512GB')],
    [article(1,7,'1,000,000원')],[article(2,8,'120만원')]]);
  assert.deepEqual(r.rows[0].counts,[3,1,1]);
  assert.equal(r.rows[0].median,1000000);
  assert.equal(r.rows[0].max,1200000);
  assert.equal(r.rows[1].median,undefined);
  assert.ok(!JSON.stringify(r).includes('블루'));
});
test('거래 완료·신품·광고·다른 도메인·가격이 모호한 글 제외',()=>{
  for(const attrs of [{status:'sold'},{is_promoted:true},{condition:'new'},{title:'미개봉 아이폰'}])
    assert.equal(parseRow(0,{...sale(1,100000),...attrs}),undefined);
  for(const desc of ['판매 완료 500,000원','800,000원 90만원','택배비 5,000원','가격 없음'])
    assert.equal(parseRow(1,article(1,1,desc)),undefined);
  assert.equal(parseRow(1,article(2,1,'100만원')),undefined);
});
test('한 장터가 실패해도 다른 장터의 시세를 표시하고 키나 원문을 반환하지 않는다',async()=>{
  const result=await search(q,'fixture',async url=>{
    if(url.includes('bing/'))throw Error();
    return Response.json({ok:true,data:{results:[1,2,3,4,5,6].map(i=>sale(i,i*10000+100000))}});
  });
  assert.equal(result.rows[0].median,135000);
  assert.deepEqual(result.sources.map(s=>s.ok),[true,false,false]);
  assert.doesNotMatch(JSON.stringify(result),/fixture|listing_id|title/);
});
test('개인정보·다른 사이트·요청 과다일 때 검색 실행 안 함',async()=>{
  const req=(q,Origin='http://127.0.0.1:8941')=>new Request('https://example.org/search',{method:'POST',headers:{Origin,'Content-Type':'application/json'},body:JSON.stringify({q})});
  assert.equal((await worker.fetch(req('010-0000-0000'),{})).status,400);
  assert.equal((await worker.fetch(req(q,'https://example.net'),{})).status,403);
  assert.equal((await worker.fetch(req(q),{REEF_KEY:'fixture',SEARCH_LIMIT:{limit:async()=>({success:false})}})).status,429);
});
