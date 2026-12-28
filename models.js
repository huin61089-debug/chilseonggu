// 상품별 비교. 장터에서 직접 비교한 결과는 브라우저에 집계만 남긴다.
(function (C) {
  'use strict';
  const norm = value => value.toLowerCase().normalize('NFKC')
    .replace(/iphone/g,'아이폰').replace(/galaxy/g,'갤럭시').replace(/macbook/g,'맥북')
    .replace(/airpods/g,'에어팟').replace(/ipad/g,'아이패드').replace(/apple\s*watch/g,'애플워치')
    .replace(/mac\s*mini/g,'맥미니').replace(/playstation|플레이스테이션|플스/g,'ps')
    .replace(/프로맥스|pro\s*max/g,'프로맥스').replace(/pro(?![a-z])/g,'프로').replace(/max(?![a-z])/g,'맥스')
    .replace(/ultra/g,'울트라').replace(/air(?![a-z])/g,'에어').replace(/plus|\+/g,'플러스')
    .replace(/엘지/g,'lg').replace(/와이파이|wi-fi/g,'wifi').replace(/usb[- ]?c/g,'c타입')
    .replace(/(\d)\s*(?:기가|gb|g(?![a-z]))/g,'$1').replace(/(\d)\s*(?:테라|tb)/g,'$1t')
    .replace(/(\d)세대/g,'$1').replace(/인치/g,'').replace(/시리즈/g,'').replace(/[\s·/()-]/g,'');
  const key = q => norm(q).replace(/^(?:삼성)?갤럭시(?=s\d)/,'').replace(/^애플(?=아이|맥|에어팟)/,'')
    .replace(/^lg(?=스탠바이미|룸앤티비)/,'').replace(/^닌텐도(?=스위치)/,'').replace(/^로보락/,'').replace(/^다이슨/,'');
  const date = '2026-12-28';
  // 모델, 사양, 중위값·최저·최고(만 원), 번개장터·중고나라 건수
  const data = [
    ["아이폰 15","128GB",46,37,62,4,4],
    ["아이폰 15 프로","128GB",64,55,75,8,1],
    ["아이폰 15 프로","256GB",63,54.8,77,6,1],
    ["아이폰 16","128GB",57,50,71,4,1],
    ["아이폰 16 프로","256GB",78,60,88,7,7],
    ["갤럭시 S25","256GB",58,53.5,65,6,1],
    ["갤럭시 S25 울트라","256GB",81.5,72,89,5,1],
    ["갤럭시 S25 울트라","512GB",90.5,77,95,5,1],
    ["갤럭시 S26 울트라","512GB",115,108,126,6,1],
    ["맥북 에어 M2","13인치 8GB 256GB",75.5,66,85,5,5],
    ["맥북 에어 M2","13인치 16GB 256GB",90,90,98,4,4],
    ["맥미니 M4","16GB 256GB",90,75,100,8,5],
    ["아이패드 에어 5세대","64GB WiFi",41,34,52,6,5],
    ["에어팟 프로 2","C타입 풀박스",15,12,16.7,7,6],
    ["애플워치 10","46mm GPS",27.5,14.5,42,10,10],
    ["닌텐도 스위치 OLED","본체만",14,13.5,15.5,2,3],
    ["PS5 슬림","디스크",77,45,95,6,1],
    ["로보락 S8 Pro Ultra","로봇청소기",46,38,62,4,3],
    ["로보락 S8 MaxV Ultra","로봇청소기",60,47,75,5,2],
    ["LG 스탠바이미 2","27인치",73,60,95,4,1],
    ["삼성 스마트모니터 M7","32인치",26,21,30,3,2],
  ].map(([name,detail,price,min,max,b,j]) => ({
    name,detail,q:name+' '+detail,price:Math.round(price*10000),min:Math.round(min*10000),max:Math.round(max*10000),b,j,count:b+j,date
  }));
  function partRows(market) {
    return ['cpu','gpu','ssd','ram','board','psu'].flatMap(slot=>C.PARTS[slot].filter(p=>p.q).map(p=>{
      const r=C.priceOf(p,market);
      return {name:p.name,detail:C.SLOTS.find(s=>s.id===slot).label,q:slot==='board' ? p.name : p.q,
        date:r.date,price:r.won,part:true,guess:r.guess,cat:'part',alias:p.name};
    }));
  }
  function options(q,market={},saved={}) {
    if (C.studioSpec(q)) return C.studioOptions(q).map(r=>({...r,name:r.chip,detail:r.q.split(' ').slice(-2).join(' · '),cat:'desk'}));
    if (norm(q).length<2) return [];
    const k=key(q);
    const tokens=q.trim().split(/\s+/).map(norm).filter(Boolean);
    const rows=[...data,...partRows(market)];
    const seen=new Set(rows.map(r=>key(r.q)));
    for (const p of Object.values(saved)) if (p?.model && !seen.has(key(p.model))) {
      rows.push({...p,name:p.model,q:p.model,detail:'직접 비교',local:true});
      seen.add(key(p.model));
    }
    return rows.filter(r=>[r.q,r.alias].filter(Boolean).some(x=>norm(x).includes(norm(q)) || tokens.every(token=>norm(x).includes(token)) ||
      (k.length>=2 && key(x).includes(k)))).sort((a,b)=>Number(key(b.q)===k)-Number(key(a.q)===k));
  }
  function exact(q,rows) {
    if (C.studioSpec(q)) return C.studioSpec(q).complete ? rows[0] : null;
    return rows.find(r=>key(r.q)===key(q) || r.alias && key(r.alias)===key(q));
  }
  // 1개의 검색에서 사양이 섞인 경우, 값이 확인된 그룹끼리만 비교한다.
  const unitRE=/(?<![\d.])(\d{1,4}(?:\.\d+)?)\s*(gb|기가|tb|테라|인치|형(?![가-힣])|hz|헤르츠|리터|kg|킬로|인용|평|mm|cm|l(?![a-z])|g(?![a-z]))/ig;
  const units={기가:'GB',G:'GB',테라:'TB',형:'인치',헤르츠:'HZ',리터:'L',킬로:'KG'};
  function variant(title,cat) {
    const t=title.toUpperCase().replace(/아이폰/g,'IPHONE').replace(/갤럭시|GALAXY/g,'GALAXY ')
      .replace(/프로/g,'PRO').replace(/울트라(?!마린)/g,'ULTRA').replace(/맥스/g,'MAX').replace(/플러스/g,'PLUS');
    const size=[...t.matchAll(unitRE)].map(m=>m[1]+(units[m[2]]||m[2]));
    const disk=t.match(/(?<!\d)(64|128|256|512|1024)(?!\d|\s*(?:만원|MM|HZ|인치|코어))/)?.[1];
    const space=t.match(/(?<!\d)([1248])\s*(?:T[B]?|테라)/)?.[1];
    const storage=space?space+'TB':disk?disk+'GB':'';
    const pick=(...xs)=>xs.filter(Boolean).join(' ');
    if (cat==='phone') {
      if (/아이패드|IPAD|갤럭시탭|GALAXY\s*탭|태블릿|아이폰\s*케이스/.test(t)) return '';
      const m=t.match(/(IPHONE|(?<![A-Z])S|Z?\s*(?:플립|폴드)|(?<![A-Z])A)\s*(\d{1,2})(?!\d)\s*(PRO\s*MAX|PRO|ULTRA|PLUS|\+|FE|MINI|미니|EDGE|엣지|에어|E(?![A-Z]))?/);
      if (!m || !storage) return '';
      return pick(m[1].trim().replace('IPHONE','아이폰')+m[2],(m[3]||'').replace(/\s/g,'').replace('+','PLUS').replace('PROMAX','프로맥스').replace('PRO','프로').replace('PLUS','플러스').replace('ULTRA','울트라'),storage);
    }
    if (/맥북|MACBOOK|맥\s*미니|MAC\s*MINI/.test(t)) {
      const family=t.match(/(?:삼성|LG|엘지|캐리어|위니아|쿠쿠|쿠첸|다이슨|휘센|비스포크|트롬|디오스|퓨리케어|위닉스)/)?.[0].replace('엘지','LG');
    const model=t.match(/맥북|MACBOOK/)?(/에어|AIR/.test(t)?'맥북 에어':/PRO/.test(t)?'맥북 프로':''):'맥미니';
      const cpu=t.match(/M[1-9](?:\s*(?:MAX|PRO|ULTRA))?/)?.[0].replace(/\s/g,'');
      const ram=t.match(/(?<!\d)(8|12|16|18|24|32|36|48|64|96|128)\s*(?:GB?|램|기가|\/|(?=\s+\d{3}))/)?.[1];
      const inch=t.match(/(?<!\d)(13|14|15|16)(?:\.\d)?\s*인치/)?.[1];
      if (!model||!cpu||!ram||!storage||model!=='맥미니'&&!inch) return '';
      return pick(model,cpu,inch&&inch+'인치',ram+'GB',storage);
    }
    const code=t.match(/(?<![A-Z0-9])(?=[A-Z0-9-]{4,25}(?![A-Z0-9]))(?=[A-Z0-9-]*[A-Z])(?=[A-Z0-9-]*\d)[A-Z0-9-]+(?![A-Z0-9])/g)
      ?.filter(x=>!/^\d+(?:GB|TB|KG|MM|HZ|CM|L|W|G)$/.test(x)).sort((a,b)=>b.length-a.length)[0];
    const link=/셀룰러|CELLULAR|LTE|5G망/.test(t)?'셀룰러':/와이파이|WI-?FI/.test(t)?'WiFi':/GPS/.test(t)?'GPS':'';
    if (cat==='tablet') {
      const tablet=t.match(/(?:아이패드|IPAD|GALAXY\s*탭)\s*(?:에어|AIR|PRO|미니|MINI|S)?\s*(?:M?\d{1,2})(?:세대)?(?:\s*ULTRA|\+)?/)?.[0];
      if (!storage || !link || !tablet) return '';
      return pick(norm(tablet),t.match(/M\d/)?.[0],size.find(x=>x.endsWith('인치')),storage,link);
    }
    if (cat==='watch') return pick(t.match(/(?:애플|GALAXY|APPLE)?\s*(?:워치|WATCH)\s*(?:시리즈\s*)?\d+/)?.[0].trim(),...size,link);
    if (cat==='ear' && /에어팟|AIRPODS/.test(t)) return pick(t.match(/(?:에어팟|AIRPODS)\s*(?:PRO|MAX)?\s*\d+/)?.[0],/USB-?C|C타입/.test(t)?'C타입':/라이트닝/.test(t)?'라이트닝':'',/풀박/.test(t)?'풀박스':'');
    if (cat==='laptop' || cat==='desk') return pick(code,t.match(/(?:I[3579]-?\d{4,5}[A-Z]*|(?:라이젠|RYZEN)\s*\d?\s*\d{4}[A-Z]*)/)?.[0],t.match(/(?:RTX|GTX|RX)\s*\d{3,4}\s*(?:TI|XT)?/)?.[0],...size);
    if (cat==='part' && /라이젠|RYZEN/.test(t)) return t.match(/\d{4}(?:X3D|X|G)?/)?.[0]||'';
    if (cat==='part') return pick(t.match(/(?:RTX|GTX|RX)\s*\d+\s*(?:TI\s*SUPER|TI|SUPER|XT)?/)?.[0].replace(/\s/g,''),...size)||code||'';
    const features=[...t.matchAll(/OLED|QLED|FHD|QHD|UHD|4K|디지털|디스크|슬림|라이트|본체만|드럼|통돌이|양문형|[1-9]도어|직배수|C타입|라이트닝|\d+세대|(?:MAXV|PRO)\s*ULTRA/g)].map(m=>m[0]);
    const family=t.match(/(?:삼성|LG|엘지|캐리어|위니아|쿠쿠|쿠첸|다이슨|휘센|비스포크|트롬|디오스|퓨리케어|위닉스)/)?.[0].replace('엘지','LG');
    const model=t.match(/(?:로보락\s*|ROBOROCK\s*)S\d{1,2}|(?:플스|PS|플레이스테이션)\s*\d+|스탠바이미\s*\d*|M[578](?!\d)|V\d{1,2}(?!\d)/)?.[0];
    if (!code && !model && !size.length && !link && !features.length) return '';
    return pick(code ? '' : family,code,model,...new Set(size.sort()),link,...features);
  }
  function splitModels(items,cat) {
    const groups=new Map(), missing=[];
    for(const i of items) {
      if(i.why) continue;
      const label=variant(i.title,cat);
      if(!label){missing.push(i);continue;}
      if(!groups.has(label)) groups.set(label,[]);
      groups.get(label).push(i);
    }
    return {groups,missing};
  }
  function comparisonItem(q,cat) {
    const base=C.goodsItem(q,cat);
    if (C.studioSpec(q)) return base;
    const clean=t=>t.replace(/wi-fi|와이파이/ig,'wifi').replace(/(\d)\s*세대/g,'$1').replace(/(\d)\s*인치/g,'$1').replace(/(\d)(?:gb|기가|g(?![a-z]))/ig,'$1').replace(/(\d)울트라마린/g,'$1 블루');
    const simple=C.goodsItem(clean(q),cat);
    const wanted=variant(q,cat);
    const broad=['phone','tablet','watch','laptop','ear','game'].includes(cat) && !/\d/.test(q);
    const match=t=>base.match(t)||simple.match(clean(t));
    return {q,match,reject(t) {
      if (/미개봉|새\s*상품|미사용|새제품|대량\s*판매/.test(t)) return '새 상품·대량 판매';
      const reason=base.reject(t);
      if (reason && reason!=='다른 제품') return reason;
      const normal=simple.reject(clean(t));
      if (reason && normal && !(broad && normal==='다른 제품' && simple.match(clean(t)) && variant(t,cat) && !/케이스|필름|파우치|커버|거치대|렌탈|대여|박스만/.test(t))) return normal;
      if (['phone','tablet'].includes(cat) && wanted && wanted!==variant(t,cat)) return '다른 사양';
      return '';
    }};
  }
  Object.assign(C,{comparisonItem,modelOptions:options,exactModel:exact,variant,splitModels,modelKey:key});
})(globalThis.Core);
