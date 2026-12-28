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

import {DailyQuote,quoteKey} from '../market/worker.mjs';
test('같은 모델의 표기 차이만 합치고 용량·세대·등급은 유지한다',()=>{
  for(const [a,b] of [['iPhone 17 Pro 256GB','아이폰17프로 256기가'],['갤럭시 S24 울트라 512','s24ultra512GB'],['아이폰 15 128GB','아이폰15 128'],['RTX 4060 Ti','rtx4060ti']])assert.equal(quoteKey(a),quoteKey(b));
  for(const [a,b] of [['S25 256','S25 512'],['아이폰 15','아이폰15프로'],['RTX 4060','RTX4060 Ti'],['S25','S25+'],['램 1 28','램 12 8']])assert.notEqual(quoteKey(a),quoteKey(b));
});
test('동시 검색과 다른 기기는 첫 결과를 공유하며 72시간 경계에서만 갱신한다',async t=>{
  let now=1700000000000,calls=0,alarm;
  const store=new Map();
  const state={storage:{get:k=>store.get(k),put:(k,v)=>store.set(k,v),delete:k=>store.delete(k),setAlarm:ms=>{alarm=ms}}};
  const create=()=>new DailyQuote(state,{REEF_KEY:'fixture'});
  t.mock.method(Date,'now',()=>now);
  t.mock.method(globalThis,'fetch',async url=>{
    calls++;
    return Response.json({ok:true,data:{results:url.includes('bing/')?[]:[1,2,3,4,5].map(i=>sale(i,1000000+i))}});
  });
  const request=async ob=>(await ob.fetch(new Request('https://internal/search',{method:'POST',body:JSON.stringify({q})}))).json();
  const first=create(),[a,b]=await Promise.all([request(first),request(first)]);
  assert.equal(calls,3);
  assert.equal(a.cached,false); assert.equal(b.cached,true);
  assert.equal( JSON.stringify(store.get('summary')).includes('판매 '),false);
  assert.equal(alarm,now+259200000);
  now=alarm-1;
  const second=create();
  const cached=await request(second);
  assert.deepEqual(cached.rows,a.rows);
  assert.equal(cached.cached,true);
  assert.equal(calls,3);assert.equal(cached.expiresAt,alarm);
  now++;
  const next=await request(second);
  assert.equal(next.cached,false);assert.equal(calls,6);
  await second.alarm();assert.equal(store.size,1);
  now=alarm;await second.alarm();assert.equal(store.size,0);
});
test('검색 결과 0건도 재사용하고 장터가 모두 실패한 경우에는 다시 시도한다',async t=>{
  let calls=0;
  t.mock.method(globalThis,'fetch',async()=>{calls++;return Response.json({ok:calls>3,data:{results:[]}})});
  const store=new Map();
  const ob=new DailyQuote({storage:{get:k=>store.get(k),put:(k,v)=>store.set(k,v),setAlarm(){}}},{REEF_KEY:'fixture'});
  const load=()=>ob.load(q);
  await load();assert.equal(store.size,0);
  await load();assert.equal(store.size,1);
  assert.equal((await load()).cached,true);assert.equal(calls,6);
});

test('기존 24시간 예약이 실행돼도 첫 조회 후 72시간까지 재검색 없이 유지한다',async t=>{
  const checkedAt=1700000000000, hour=3600000;
  let now=checkedAt+24*hour, alarm;
  t.mock.method(Date,'now',()=>now);
  t.mock.method(globalThis,'fetch',()=>{throw Error('외부 조회 금지')});
  const store=new Map([['summary',{checkedAt,expiresAt:now,rows:[]}]]);
  const obj=new DailyQuote({storage:{get:k=>store.get(k),delete:k=>store.delete(k),setAlarm:v=>{alarm=v}}},{});
  await obj.alarm();
  assert.equal(alarm,checkedAt+72*hour);
  now=alarm-1;
  const saved=await obj.load(q);
  assert.equal(saved.cached,true);
  assert.equal(saved.expiresAt,alarm);
  assert.equal(globalThis.fetch.mock.callCount(),0);
  now++;
  await obj.alarm();
  assert.equal(store.size,0);
});
