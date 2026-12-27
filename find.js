// PC가 아닌 중고 물건 찾기: 검색어와 맞는 글만 골라 시세를 낸다. 휴대폰, 가전, 가구 등.
(function (root) {
  'use strict';
  const C = root.Core;
  const RECALL = { name: '리콜 제품인지 보기', desc: '제품안전정보센터에서 리콜된 제품을 찾습니다.', url: 'https://www.safetykorea.kr/' };
  // re: 검색어로 종류를 알아낸다. models: 프로, 플러스처럼 뒤에 붙는 말이 다르면 다른 제품으로 본다.
  const GOODS = [
    { id: 'phone', name: '휴대폰', models: true, re: /아이폰|iphone|갤럭시\s*(s|z|a|노트|폴드|플립)|플립|폴드|픽셀|휴대폰|스마트폰|공기계/i, terms: ['아이폰 16', '아이폰 15 프로', '갤럭시 S25', '갤럭시 Z플립6'],
      checks: ['잃어버렸거나 도난당한 폰인지 조회하세요. *#06#을 누르면 나오는 IMEI 번호가 필요합니다.', '할부금과 밀린 요금이 없는지 물어보세요. 나중에 사용이 막힐 수 있습니다.', '애플, 구글, 삼성 계정에서 로그아웃하고 초기화했는지 확인하세요.', '배터리 상태, 화면 잔상, 카메라, 통화를 그 자리에서 확인하세요.'],
      link: { name: '분실·도난 휴대폰 조회', desc: 'IMEI 번호로 신고된 폰인지 봅니다.', url: 'https://www.imei.kr/user/inquire/contents/lostInquireFree.do' } },
    { id: 'tablet', name: '태블릿', models: true, re: /아이패드|ipad|갤럭시\s*탭|갤탭|태블릿/i, terms: ['아이패드 에어', '아이패드 프로 11', '갤럭시탭 S9'],
      checks: ['애플, 구글, 삼성 계정에서 로그아웃하고 초기화했는지 확인하세요.', '와이파이 전용인지, 유심도 들어가는지 물어보세요.', '화면 휨, 잔상, 배터리와 펜이 되는지 확인하세요.'] },
    { id: 'laptop', name: '노트북', models: true, re: /노트북|맥북|macbook|그램|갤럭시\s*북|씽크패드|thinkpad/i, terms: ['맥북 에어 M2', 'LG 그램 16', '갤럭시북4'],
      checks: ['CPU, 램, SSD 용량을 정확히 물어보세요.', '배터리를 얼마나 썼는지 화면 사진으로 받아 보세요.', '회사나 학교에서 관리하던 기기인지 확인하세요. 잠겨서 못 쓸 수 있습니다.'] },
    { id: 'wear', name: '이어폰·워치', models: true, re: /에어팟|airpods|버즈|이어폰|헤드폰|헤드셋|워치|wh-?1000/i, terms: ['에어팟 프로 2', '갤럭시 버즈3', '애플워치 10'],
      checks: ['가짜가 많습니다. 일련번호와 구매 내역을 확인하세요.', '전 주인의 계정 연결이 풀렸는지 확인하세요.', '양쪽 소리와 배터리가 버티는 시간을 확인하세요.'] },
    { id: 'game', name: '게임기', models: true, re: /닌텐도|스위치|플스|ps\s*[45]|플레이스테이션|엑스박스|xbox|스팀\s*덱/i, terms: ['닌텐도 스위치 2', 'PS5', '스팀덱'],
      checks: ['온라인 이용이 정지된 기기가 아닌지 물어보세요.', '조이스틱이 저절로 움직이지 않는지 확인하세요.', '디스크가 들어가는 모델인지, 빠진 구성품이 없는지 확인하세요.'] },
    { id: 'tv', name: 'TV·모니터', re: /tv|티비|텔레비전|모니터|프로젝터|스탠바이미/i, terms: ['LG 스탠바이미', '65인치 TV', '27인치 모니터'],
      checks: ['화면을 켠 사진으로 줄, 얼룩, 잔상을 확인하세요.', '화면 크기와 스탠드, 벽걸이 부품이 있는지 물어보세요.', '큰 TV는 운반비와 설치비가 따로 듭니다.'] },
    { id: 'big', name: '큰 가전', re: /냉장고|세탁기|건조기|에어컨|워시타워|식기\s*세척기|스타일러|김치\s*냉장고|인덕션/i, terms: ['LG 냉장고', '삼성 세탁기', '건조기', '벽걸이 에어컨'],
      checks: ['옆면이나 문 안쪽 스티커에서 만든 해를 확인하세요. 오래되면 부품이 없을 수 있습니다.', '운반비와 설치비를 더해 새 제품과 비교하세요.', '현관, 엘리베이터, 놓을 자리의 크기를 재 보세요.', '작동하는 영상을 받고, 소리와 물 새는 곳을 확인하세요.'], link: RECALL },
    { id: 'small', name: '작은 가전', re: /청소기|다이슨|밥솥|에어\s*프라이|전자\s*레인지|공기\s*청정기|제습기|가습기|선풍기|커피\s*머신|드라이기|안마/i, terms: ['다이슨 청소기', '로봇청소기', '공기청정기', '제습기'],
      checks: ['배터리와 필터 값을 알아보세요. 새로 사면 본체만큼 들 수 있습니다.', '작동하는 영상을 받아 두세요.', '해외에서 산 제품은 국내 AS가 안 될 수 있습니다.'], link: RECALL },
    { id: 'camera', name: '카메라', models: true, re: /카메라|렌즈|캐논|니콘|소니\s*a|후지|고프로|미러리스|dslr/i, terms: ['소니 A7 III', '캐논 R50', '고프로 12'],
      checks: ['찍은 횟수(컷수)를 물어보세요.', '렌즈에 곰팡이나 긁힌 자국이 없는지 불빛에 비춰 보세요.', '국내 정식 제품인지 확인하세요. 수리 가능 여부가 달라집니다.'] },
    { id: 'baby', name: '육아용품', re: /유모차|카시트|아기|유아|분유|젖병|보행기/i, terms: ['휴대용 유모차', '카시트', '아기 침대'],
      checks: ['카시트는 사고 난 차에서 쓰던 것이 아닌지 물어보세요.', '만든 해와 KC 인증 표시를 확인하세요.', '빠진 부품과 헐거운 곳이 없는지 확인하세요.'], link: RECALL },
    { id: 'home', name: '가구', re: /소파|쇼파|침대|책상|의자|식탁|옷장|서랍|매트리스|책장|허먼\s*밀러/i, terms: ['4인 식탁', '책상', '퀸 침대', '허먼밀러 의자'],
      checks: ['크기를 재고 현관과 엘리베이터에 들어가는지 확인하세요.', '운반비를 누가 내는지 정하세요.', '얼룩, 냄새, 벌레 흔적을 직접 보고 확인하세요.'] },
    { id: 'out', name: '자전거·캠핑', re: /자전거|로드\s*바이크|킥보드|텐트|캠핑|타프/i, terms: ['로드 자전거', '전동킥보드', '4인용 텐트'],
      checks: ['자전거는 몸체의 등록번호(차대번호)가 지워지지 않았는지 보세요. 훔친 물건일 수 있습니다.', '몸체에 금이 가지 않았는지 확인하세요.', '전동 제품은 배터리를 바꾸는 값을 알아보세요.'] },
  ];
  const ANY = { id: '', name: '그 밖의 물건', checks: ['작동하는 영상이나 오늘 날짜를 적은 사진을 받아 보세요.', '왜 파는지, 고장 난 적이 있는지 물어보세요.', '직거래하거나 안전결제를 이용하세요.'] };
  const goodsOf = id => GOODS.find(g => g.id === id) || ANY;
  const guessGoods = q => { const g = GOODS.find(x => x.re.test(q)); return g ? g.id : ''; };

  // ── 검색어와 제목 맞추기 ─────────────────────────────────────
  const word = (en, ko, not) => new RegExp(`(?<![a-z])${en}(?![a-z])${ko ? `|${ko}${not ? `(?!${not})` : ''}` : ''}`, 'i');
  const KIND = [word('pro', '프로', '젝터|그램|모션|필'), word('max', '맥스'), /(?<![a-z])plus(?![a-z])|플러스|\d\+(?=\s|$)/i, word('mini', '미니'), word('ultra', '울트라'), word('air', '에어', '\\s*(?:컨|팟|프라이|드랍)'), word('flip', '플립'), word('fold', '폴드'), word('fe'), word('lite', '라이트'), word('se'), /\de(?![a-z])/i];
  const SAME = [['iphone', '아이폰'], ['galaxy', '갤럭시'], ['ipad', '아이패드'], ['macbook', '맥북'], ['airpods', '에어팟'], ['watch', '워치'], ['switch', '스위치'], ['nintendo', '닌텐도'], ['dyson', '다이슨'], ['lg', '엘지'], ['samsung', '삼성'], ['sony', '소니'], ['tv', '티비'],
    ['pro', '프로'], ['max', '맥스'], ['plus', '플러스', '\\+'], ['mini', '미니'], ['ultra', '울트라'], ['air', '에어'], ['flip', '플립'], ['fold', '폴드'], ['lite', '라이트']];
  const loose = w => /[가-힣]/.test(w) ? w.split('').join('\\s*') : w;
  function tester(q) {
    const runs = q.toLowerCase().match(/(?<![a-z])[a-z]\d+|[a-z]+|\d+(?:\.\d+)?|[가-힣]+/g) || [], res = [];
    for (let i = 0; i < runs.length; i++) {
      const w = runs[i], unit = /^\d/.test(w) && (runs[i + 1] || '').match(/^(tb|테라|gb|기가|g|인치|리터|l|kg|평|평형|인용)$/);
      if (unit) { res.push(new RegExp(`(?<!\\d)${w}(?!\\d)${/^(tb|테라)$/.test(unit[1]) ? '\\s*(?:t|테라)' : ''}`, 'i')); i++; continue; }
      if (/^\d/.test(w)) res.push(new RegExp(`(?<!\\d)${w.replace('.', '\\.')}(?!\\d)`));
      else if (/^[a-z]\d/.test(w)) res.push(new RegExp(`(?<![a-z])${w[0]}[\\s-]*${w.slice(1)}(?!\\d)`, 'i'));
      else { const same = SAME.find(s => s.includes(w)); res.push(new RegExp((same || [w]).map(x => /^[a-z]+$/.test(x) ? `(?<![a-z])${x}(?![a-z])` : x === '\\+' ? '\\d\\+' : loose(x)).join('|'), 'i')); }
    }
    return t => res.length > 0 && res.every(r => r.test(t));
  }

  const ACC = /케이스|필름|충전기|어댑터|케이블|거치대|스트랩|커버|키스킨|파우치|리모컨|먼지통|브러[쉬시]|이어팁|박스만|빈\s*박스|공\s*박스|부품|호환|필터/;
  const WITH = /포함|증정|드립|드려|드림|같이|까지|풀\s*(박|셋|세트|구성)|있음|있어요|\+/;
  const RENT = /렌탈|대여|빌려|구독|임대/;
  // parseListings에 부품 대신 넣어 쓴다.
  function goodsItem(q, cat) {
    const match = tester(q), models = goodsOf(cat || guessGoods(q)).models;
    return { q, match, reject(title) {
      if (!match(title)) return '다른 제품';
      if (models && KIND.some(k => k.test(title) && !k.test(q))) return '다른 제품';
      if (RENT.test(title) && !RENT.test(q)) return '빌려주는 글';
      const acc = title.match(ACC);
      if (acc && !q.includes(acc[0]) && !WITH.test(title)) return '부속품';
      return '';
    } };
  }
  const goodsKey = q => q.toLowerCase().replace(/\s+/g, ' ').trim();
  // 가격 조건: 시세를 알면 꿀매물 가격, 모르면 적어 준 최대 가격까지. 1,000원 밑은 장난 글이라 뺀다.
  const goodsRange = max => max > 0 ? { min: 1000, max } : null;

  Object.assign(C, { GOODS, goodsOf, guessGoods, goodsItem, goodsKey, goodsRange });
})(typeof window === 'undefined' ? globalThis : window);
