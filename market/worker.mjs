import '../prices.js';
import '../core.js';
import '../find.js';
import '../models.js';
const C=globalThis.Core;
const origins=['https://huin61089-debug.github.io','http://127.0.0.1:8941','http://localhost:8941'];
const sources=['번개장터','중고나라','당근'];
const clean=x=>String(x||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&amp;/g,' ').replace(/\s+/g,' ').trim();
const invalid=/판매\s*완료|거래\s*완료|예약\s*중|판매\s*종료|삽니다|매입|구매합니다|구해요|수리용|부품용|고장|불량|파손|대여|일괄|미개봉|새\s*상품|새제품|박스만|액정[만파]|교환만|분실|가품|케이스만|공박스|구합니다/;
export function parseRow(source,item) {
  if(!item || typeof item.title!=='string') return;
  let title=clean(item.title), price, id;
  if (!title || title.length>180 || invalid.test(title)) return;
  if(source===0){
    if(item.status!=='selling' || item.condition && item.condition!=='used' || item.is_promoted) return;
    price=Number(item.price); id=String(item.listing_id||'');
    if(!/^\d+$/.test(id)) return;
  } else {
    let u;
    try {u=new URL(item.url||item.link)} catch {return}
    if (u.protocol!=='https:') return;
    if(source===1 && u.hostname==='web.joongna.com') id=u.pathname.match(/^\/product\/(\d+)\/?$/)?.[1];
    if(source===2 && /^(www\.)?daangn\.com$/.test(u.hostname)) id=u.pathname.match(/^\/(?:kr\/buy-sell|articles)\/([^/]+)\/?$/)?.[1];
    if(!id) return;
    title=title.split(/\s+\|\s+/)[0];
    const text=title+' '+clean(item.description||item.snippet||item.desc||item.content);
    if(invalid.test(text)||/정가|구매가|출고가|할부|월\s*\d/.test(text)) return;
    const amounts=[...text.replace(/(?<!\d)(\d{1,3}(?:\.\d{3})+)(?=\s*원)/g,n=>n.replaceAll('.',',')).replace(/(?:배송비|택배비)\s*:?\s*[\d,]+\s*원/g,'').matchAll(/(?<![\d,])((?:\d{1,3}(?:,\d{3})+|\d{4,8})\s*원|\d{1,4}(?:\.\d+)?\s*만\s*원)/g)].map(m=>parseFloat(m[1].replace(/,/g,''))*(m[1].includes('만')?10000:1));
    if(new Set(amounts).size!==1) return;
    price=Math.round(amounts[0]);
  }
  if(!Number.isSafeInteger(price)||price<5000||price>50000000) return;
  return {title,price,id:source+'-'+id,source};
}
export function summarize(q,lists) {
  const cat=C.guessGoods(q), checker=C.comparisonItem(q,cat), studio=C.studioSpec(q);
  const ids=new Set(), seen=new Set(), groups=new Map(), counts=[0,0,0];
  for(const [source,items] of lists.entries()) for(const raw of items||[]){
    const x=parseRow(source,raw);
    if(!x || ids.has(x.id)) continue;
    const title=x.title, signature=title.toLowerCase().replace(/[\s\p{P}]/gu,'')+'|'+x.price;
    if(seen.has(signature)) continue;
    let label;
    if(studio){
      const spec=C.studioSpec(title);
      if(!spec?.complete || ['gen','tier','ram','ssd'].some(k=>studio[k] && studio[k]!==spec[k])) continue;
      if(C.goodsItem(title,'desk').reject(title) || /케이스|받침대|거치대|파우치/.test(title)) continue;
      label=spec.chip+' '+spec.ram+'GB '+(spec.ssd>=1024?spec.ssd/1024+'TB':spec.ssd+'GB');
    } else {
      if(checker.reject(title)) continue;
      label=C.variant(title,cat);
      if(cat==='phone' && /프로|pro/i.test(q) && !/프로/i.test(label)) continue;
      if(cat==='part' && /본체|게이밍|조립|노트북|장착|세트/.test(title)) continue;
      if(!label && /\d/.test(q) && !['phone','tablet','laptop','desk','watch','part'].includes(cat)) label=q;
      if(!label) continue;
    }
    if(/\d{8,}/.test(label)) continue;
    ids.add(x.id); seen.add(signature);
    if(!groups.has(label)) groups.set(label,[]);
    groups.get(label).push(x);
  }
  const rows=[...groups].map(([label,all])=>{
    const mid=C.median(all.map(x=>x.price));
    const ls=all.length>=C.MIN_COUNT?all.filter(x=>x.price>=mid/2 && x.price<=mid*2):all;
    for(const x of ls) counts[x.source]++;
    const prices=ls.map(x=>x.price), count=prices.length;
    return {label,count,counts:sources.map((_,n)=>ls.filter(x=>x.source===n).length),
      ...(count>=C.MIN_COUNT?{median:C.median(prices),min:Math.min(...prices),max:Math.max(...prices)}:{})};
  }).filter(r=>r.count).sort((a,b)=>b.count-a.count);
  return {sources:sources.map((name,i)=>({name,count:counts[i],ok:Array.isArray(lists[i])})),rows};
}
export async function search(q,api,send=(...args)=>fetch(...args)){
  const jobs=[['bunjang/v1/search',{query:q,per_page:80,condition:'used',include_reserved:false,include_sold:false}],
    ...['web.joongna.com/product/','www.daangn.com/kr/buy-sell/'].map(domain=>['bing/v1/search',{q:'site:'+domain+' '+q,gl:'kr',hl:'ko',count:40}])];
  const lists=await Promise.all(jobs.map(async ([path,params])=>{
    try {
      const res=await send('https://api.reefapi.com/'+path,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(18000),
        headers:{'content-type':'application/json','x-api-key':api},body:JSON.stringify(params)});
      if(!res.ok)return null;
      const {ok,data}=await res.json();
      if(!ok) return null;
      const rows=[data.results,data.organic,data.items,data.organic_results,data.web_results,data.documents,data].find(Array.isArray);
      return rows?.slice(0,100)||null;
    } catch {return null}
  }));
  return summarize(q,lists);
}
// 모델·용량은 보존하고 띄어쓰기, 영문 대소문자와 흔한 표기 차이만 합친다.
export function quoteKey(q) {
  return 'v1:'+q.normalize('NFKC').trim().toLowerCase()
    .replace(/iphone/g,'아이폰').replace(/galaxy/g,'갤럭시')
    .replace(/macbook/g,'맥북').replace(/ipad/g,'아이패드')
    .replace(/(?<=\d)\s*기가(?:바이트)?/g,'gb').replace(/(?<=\d)\s*테라(?:바이트)?/g,'tb')
    .replace(/(?<=\d)\s+(?=\d)/g,'/').replace(/\s+/g,'')
    .replace(/^갤럭시(?=s\d{2})/,'')
    .replace(/^((?:아이폰|s)\d{2})\/(?=(?:64|128|256|512)(?:gb?)?$)/,'$1')
    .replace(/^(아이폰\d{1,2})pro/,'$1프로').replace(/^(아이폰\d{1,2}프로)max/,'$1맥스')
    .replace(/^(s\d{2})ultra/,'$1울트라')
    .replace(/^((?:아이폰\d{1,2}|s\d{2})(?:울트라|프로맥스|프로|플러스|미니|fe)?)(64|128|256|512)gb?$/,'$1$2');
}
const CACHE_TTL=72*60*60*1000;
// 이전 24시간 설정으로 저장된 집계도 최초 조회 시각을 기준으로 계산한다.
const expiry=saved=>saved.checkedAt+CACHE_TTL;
// 같은 이름의 객체 하나가 모든 접속 지역의 요청을 처리한다. 원문은 저장하지 않는다.
export class DailyQuote {
  constructor(state,env) {
    this.storage=state.storage;
    this.env=env;
    this.pending=null;
  }
  async load(q) {
    const saved=await this.storage.get('summary');
    if(saved && expiry(saved)>Date.now()) return {...saved,expiresAt:expiry(saved),cached:true};
    const result=await search(q,this.env.REEF_KEY);
    if(!result.sources.some(s=>s.ok)) return {...result,cached:false};
    const checkedAt=Date.now();
    const summary={...result,checkedAt,expiresAt:checkedAt+CACHE_TTL};
    await this.storage.setAlarm(summary.expiresAt);
    await this.storage.put('summary',summary);
    return {...summary,cached:false};
  }
  async fetch(request) {
    const {q}=await request.json();
    const joined=!!this.pending;
    if(!this.pending) this.pending=this.load(q).finally(()=>{this.pending=null});
    const value=await this.pending;
    return Response.json({...value,cached:value.cached||joined});
  }
  async alarm() {
    const saved=await this.storage.get('summary');
    if(saved && expiry(saved)>Date.now()) return this.storage.setAlarm(expiry(saved));
    await this.storage.delete('summary');
  }
}
export default {
  async fetch(request,env){
    const origin=request.headers.get('Origin');
    if(!origins.includes(origin)||new URL(request.url).pathname!=='/search')return new Response(null,{status:403});
    const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin','Cache-Control':'no-store'};
    const reply=(v,status=200)=>Response.json(v,{status,headers});
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
    if(request.method!=='POST'||!request.headers.get('Content-Type')?.startsWith('application/json')||+request.headers.get('Content-Length')>500)return reply({},400);
    const body=await request.json().catch(()=>null);
    const q=typeof body?.q==='string'?body.q.trim().replace(/\s+/g,' '):'';
    if(!/[가-힣a-zA-Z0-9]{2}/.test(q)||!/^[가-힣A-Za-z0-9 +()._-]{2,55}$/.test(q)||/\d{8,}|https?|www\.|계좌|전화번호/i.test(q.replace(/[- .()]/g,'')))return reply({},400);
    if(!env.REEF_KEY)return reply({},503);
    if(!(await env.SEARCH_LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'local'})).success)return reply({},429);
    try {
      const stub=env.DAILY_QUOTES.getByName(quoteKey(q));
      const result=await stub.fetch('https://internal/search',{method:'POST',body:JSON.stringify({q})});
      return reply(await result.json());
    } catch {return reply({},503)}
  }
};
