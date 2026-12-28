// PC가 아닌 중고 물건 찾기: 검색어와 맞는 글만 골라 시세를 낸다. 휴대폰, 가전, 가구 등.
(function (root) {
  'use strict';
  const C = root.Core;
  const RECALL = { name: '리콜 제품인지 보기', desc: '제품안전정보센터에서 리콜된 제품을 찾습니다.', url: 'https://www.safetykorea.kr/' };
  // re: 검색어로 종류를 알아낸다. models: 프로, 플러스처럼 뒤에 붙는 말이 다르면 다른 제품으로 본다.
  const GOODS = [
    { id: 'phone', name: '휴대폰', models: true, re: /아이폰|iphone|(?<!탭\s*)(?<![a-z0-9])s[12]\d\s*(?:울트라|플러스|엣지|자급제|ultra|plus|edge|fe|\+|\d{3}|$)|갤럭시\s*(s|z|a|노트|폴드|플립)|플립|폴드|픽셀|휴대폰|스마트폰|공기계/i, terms: ['아이폰 16', '아이폰 15 프로', '갤럭시 S25', '갤럭시 Z플립6'],
      checks: ['잃어버렸거나 도난당한 폰인지 조회하세요. *#06#을 누르면 나오는 IMEI 번호가 필요합니다.', '할부금과 밀린 요금이 없는지 물어보세요. 나중에 사용이 막힐 수 있습니다.', '애플, 구글, 삼성 계정에서 로그아웃하고 초기화했는지 확인하세요.', '배터리 상태, 화면 잔상, 카메라, 통화를 그 자리에서 확인하세요.'],
      link: { name: '분실·도난 휴대폰 조회', desc: 'IMEI 번호로 신고된 폰인지 봅니다.', url: 'https://www.imei.kr/user/inquire/contents/lostInquireFree.do' } },
    { id: 'tablet', name: '태블릿', models: true, re: /아이패드|ipad|갤럭시\s*탭|갤탭|태블릿/i, terms: ['아이패드 에어', '아이패드 프로 11', '갤럭시탭 S9'],
      checks: ['애플, 구글, 삼성 계정에서 로그아웃하고 초기화했는지 확인하세요.', '와이파이 전용인지, 유심도 들어가는지 물어보세요.', '화면 휨, 잔상, 배터리와 펜이 되는지 확인하세요.'] },
    { id: 'laptop', name: '노트북', models: true, re: /노트북|맥북|macbook|그램|갤럭시\s*북|씽크패드|thinkpad/i, terms: ['맥북 에어 M2', 'LG 그램 16', '갤럭시북4'],
      checks: ['CPU, 램, SSD 용량을 정확히 물어보세요.', '배터리를 얼마나 썼는지 화면 사진으로 받아 보세요.', '회사나 학교에서 관리하던 기기인지 확인하세요. 잠겨서 못 쓸 수 있습니다.'] },
    { id: 'gear', name: '키보드·마우스', re: /키보드|마우스|웹캠|트랙패드/i, terms: ['기계식 키보드', '로지텍 마우스', '매직 키보드'],
      checks: ['모든 키와 버튼이 눌리는지 확인하세요.', '무선 제품은 USB 수신기가 있는지 물어보세요. 잃어버리면 못 쓸 수 있습니다.', '번들거림과 얼룩은 밝은 곳에서 찍은 사진으로 보세요.'] },
    { id: 'net', name: '공유기·프린터', re: /공유기|프린터|복합기|스캐너/i, terms: ['와이파이 6 공유기', '레이저 프린터', '잉크젯 복합기'],
      checks: ['프린터는 시험 인쇄한 종이를 사진으로 받아 보세요.', '잉크나 토너 값을 알아보세요. 본체보다 비쌀 수 있습니다.', '공유기는 초기화했는지, 어댑터가 있는지 확인하세요.'] },
    { id: 'ear', name: '이어폰·스피커', models: true, re: /에어팟|airpods|버즈|이어폰|헤드폰|헤드셋|스피커|사운드바|wh-?1000/i, terms: ['에어팟 프로 2', '갤럭시 버즈3', '소니 헤드폰', '블루투스 스피커'],
      checks: ['가짜가 많습니다. 일련번호와 구매 내역을 확인하세요.', '전 주인의 계정 연결이 풀렸는지 확인하세요.', '양쪽 소리와 배터리가 버티는 시간을 확인하세요.'] },
    { id: 'watch', name: '스마트워치', models: true, re: /워치|갤럭시\s*핏|미\s*밴드|가민|핏빗/i, terms: ['애플워치 10', '갤럭시 워치7', '가민 포러너'],
      checks: ['전 주인의 계정 연결이 풀렸는지 확인하세요. 안 풀리면 쓸 수 없습니다.', '배터리 상태와 화면 긁힘을 확인하세요.', '시계 크기와 유심(셀룰러)이 되는 모델인지 물어보세요.'] },
    { id: 'game', name: '게임기', models: true, re: /닌텐도|스위치|플스|ps\s*[45]|플레이스테이션|엑스박스|xbox|스팀\s*덱/i, terms: ['닌텐도 스위치 2', 'PS5', '스팀덱'],
      checks: ['온라인 이용이 정지된 기기가 아닌지 물어보세요.', '조이스틱이 저절로 움직이지 않는지 확인하세요.', '디스크가 들어가는 모델인지, 빠진 구성품이 없는지 확인하세요.'] },
    { id: 'camera', name: '카메라', models: true, re: /카메라|렌즈|캐논|니콘|소니\s*a|후지|고프로|미러리스|dslr/i, terms: ['소니 A7 III', '캐논 R50', '고프로 12'],
      checks: ['찍은 횟수(컷수)를 물어보세요.', '렌즈에 곰팡이나 긁힌 자국이 없는지 불빛에 비춰 보세요.', '국내 정식 제품인지 확인하세요. 수리 가능 여부가 달라집니다.'] },
    { id: 'monitor', name: '모니터', re: /모니터/i, terms: ['27인치 모니터', '144Hz 모니터', 'LG 울트라기어 모니터'],
      checks: ['하얀 화면과 검은 화면 사진으로 줄, 얼룩, 빛샘을 확인하세요.', '해상도(FHD, QHD, 4K)와 주사율(Hz)을 물어보세요.', '받침대와 전원 어댑터가 있는지 확인하세요.'] },
    { id: 'tv', name: 'TV·프로젝터', re: /(?<![a-z])tv|티비|텔레비전|프로젝터|스탠바이미/i, terms: ['LG 스탠바이미', '65인치 TV', '빔프로젝터'],
      checks: ['화면을 켠 사진으로 줄, 얼룩, 잔상을 확인하세요.', '화면 크기와 스탠드, 벽걸이 부품이 있는지 물어보세요.', '큰 TV는 운반비와 설치비가 따로 듭니다.'] },
    { id: 'fridge', name: '냉장고', re: /냉장고|냉동고|와인\s*셀러/i, terms: ['LG 냉장고', '삼성 냉장고', '김치냉장고', '미니 냉장고'],
      checks: ['옆면이나 문 안쪽 스티커에서 만든 해를 확인하세요. 오래되면 부품이 없을 수 있습니다.', '문 고무가 헐겁지 않은지, 냄새가 배지 않았는지 확인하세요.', '현관, 엘리베이터, 놓을 자리의 크기를 재 보세요.', '운반비와 설치비를 더해 새 제품과 비교하세요.'], link: RECALL },
    { id: 'cook', name: '주방가전', re: /밥솥|에어\s*프라이|전자\s*레인지|오븐|커피\s*머신|식기\s*(?:세척기|건조기)|인덕션|믹서기|정수기|전기\s*포트|토스터/i, terms: ['쿠쿠 밥솥', '에어프라이어', '식기세척기', '커피머신'],
      checks: ['안쪽 코팅이 벗겨지거나 냄새가 나지 않는지 확인하세요.', '작동하는 영상을 받아 두세요.', '식기세척기와 인덕션은 설치비가 따로 듭니다. 놓을 자리의 크기도 재 보세요.'], link: RECALL },
    { id: 'wash', name: '세탁기·건조기', re: /세탁기|건조기|워시\s*타워|워시\s*콤보|스타일러|에어\s*드레서/i, terms: ['LG 세탁기', '삼성 세탁기', '건조기', '스타일러'],
      checks: ['옆면이나 문 안쪽 스티커에서 만든 해를 확인하세요. 오래되면 부품이 없을 수 있습니다.', '탈수할 때의 소리와 물 새는 곳을 영상으로 확인하세요.', '현관, 엘리베이터, 놓을 자리의 크기를 재 보세요.', '운반비와 설치비를 더해 새 제품과 비교하세요.'], link: RECALL },
    { id: 'aircon', name: '에어컨', re: /에어컨|실외기/i, terms: ['벽걸이 에어컨', '스탠드 에어컨', '창문형 에어컨'],
      checks: ['떼는 비용과 다는 비용이 따로 듭니다. 물건값보다 비쌀 수 있으니 먼저 알아보세요.', '만든 해와 몇 평형인지 확인하세요.', '찬 바람이 나오는 영상을 받고, 실외기도 함께 주는지 물어보세요.'], link: RECALL },
    { id: 'heat', name: '난방', re: /히터|온풍기|난로|전기\s*장판|온수\s*매트|전기\s*요|라디에이터/i, terms: ['온풍기', '전기히터', '온수매트'],
      checks: ['전선과 플러그에 눌리거나 탄 자국이 없는지 확인하세요.', '넘어지면 저절로 꺼지는지 물어보세요.', 'KC 인증 표시가 있는지, 리콜 제품이 아닌지 확인하세요.'], link: RECALL },
    { id: 'air', name: '공기·제습', re: /공기\s*청정기|제습기|가습기|선풍기|서큘레이터/i, terms: ['공기청정기', '제습기', '가습기', '서큘레이터'],
      checks: ['필터를 언제 갈았는지, 새 필터는 얼마인지 알아보세요.', '물통에 곰팡이나 물때가 없는지 확인하세요.', '작동하는 영상을 받고 소리를 들어 보세요.'], link: RECALL },
    { id: 'clean', name: '청소기', re: /청소기|다이슨\s*v|로보락|코드제로/i, terms: ['다이슨 청소기', '로봇청소기', 'LG 코드제로'],
      checks: ['배터리와 필터 값을 알아보세요. 새로 사면 본체만큼 들 수 있습니다.', '작동하는 영상을 받아 두세요.', '해외에서 산 제품은 국내 AS가 안 될 수 있습니다.'], link: RECALL },
    { id: 'beauty', name: '미용·안마', re: /드라이[기어]|에어랩|고데기|안마|마사지/i, terms: ['다이슨 에어랩', '안마의자', '드라이기'],
      checks: ['가짜가 있는 제품입니다. 구매 내역과 일련번호를 확인하세요.', '안마의자는 떼고 옮기는 비용을 먼저 알아보세요.', '피부에 닿는 곳이 닳거나 찢어지지 않았는지 확인하세요.'], link: RECALL },
    { id: 'baby', name: '육아용품', re: /유모차|카시트|아기|유아|분유|젖병|보행기/i, terms: ['휴대용 유모차', '카시트', '아기 침대'],
      checks: ['카시트는 사고 난 차에서 쓰던 것이 아닌지 물어보세요.', '만든 해와 KC 인증 표시를 확인하세요.', '빠진 부품과 헐거운 곳이 없는지 확인하세요.'], link: RECALL },
    { id: 'bike', name: '자전거·킥보드', re: /자전거|로드\s*바이크|mtb|킥보드/i, terms: ['로드 자전거', '전기자전거', '전동킥보드'],
      checks: ['몸체의 등록번호(차대번호)가 지워지지 않았는지 보세요. 훔친 물건일 수 있습니다.', '몸체에 금이 가지 않았는지, 브레이크가 잘 듣는지 확인하세요.', '전동 제품은 배터리를 바꾸는 값을 알아보세요.'] },
    { id: 'camp', name: '캠핑', re: /텐트|캠핑|타프|침낭/i, terms: ['4인용 텐트', '캠핑 의자', '타프'],
      checks: ['펼친 사진으로 찢어진 곳, 곰팡이, 끈적임을 확인하세요.', '폴대와 팩 등 빠진 부품이 없는지 물어보세요.', '난로와 버너는 가스가 새지 않는지, 리콜 제품이 아닌지 확인하세요.'], link: RECALL },
    { id: 'sport', name: '운동·골프', re: /골프|아이언\s*세트|[런러]닝\s*머신|덤벨|아령|실내\s*사이클|테니스|배드민턴/i, terms: ['골프채 세트', '러닝머신', '덤벨 세트'],
      checks: ['골프채는 가짜가 있습니다. 일련번호와 구매 내역을 확인하세요.', '골프채는 길이, 강도, 오른손용인지 왼손용인지 물어보세요.', '러닝머신처럼 무거운 기구는 운반비와 층수를 먼저 따져 보세요.'] },
    { id: 'cloth', name: '옷·신발', re: /패딩|코트(?!\s*걸이)|자켓|재킷|운동화|신발|구두|가방|나이키|뉴발란스/i, terms: ['나이키 운동화', '뉴발란스 993', '노스페이스 패딩'],
      checks: ['가짜가 많습니다. 안쪽 표시(택)와 구매 내역 사진을 받아 보세요.', '표시된 치수만 믿지 말고 실제로 잰 길이를 물어보세요.', '얼룩, 보풀, 수선한 곳을 밝은 곳에서 찍은 사진으로 보세요.'] },
    { id: 'home', name: '가구', re: /소파|쇼파|침대|책상|의자|식탁|옷장|서랍|매트리스|책장|허먼\s*밀러/i, terms: ['4인 식탁', '책상', '퀸 침대', '허먼밀러 의자'],
      checks: ['크기를 재고 현관과 엘리베이터에 들어가는지 확인하세요.', '운반비를 누가 내는지 정하세요.', '얼룩, 냄새, 벌레 흔적을 직접 보고 확인하세요.'] },
    { id: 'desk', name: 'PC 본체', models: true, re: /본체|데스크\s*[탑톱]|미니\s*pc|아이맥|맥\s*미니|(?:컴퓨터|pc)\s*$/i, terms: ['게이밍 PC 본체', '사무용 PC 본체', '맥미니 M4'],
      checks: ['CPU, 그래픽카드, 램, SSD 이름을 정확히 물어보세요.', '꿀매물 칸에 글을 붙여넣으면 부품값 합계와 비교해 드립니다.', '켜진 화면과 본체 안쪽 사진을 받아 보세요.'] },
    { id: 'part', name: 'PC 부품', models: true, re: /(?<![a-z])(?:rtx|gtx|rx)\s*\d{3,4}|라이젠|ryzen|(?<![a-z])i[3579][-\s]?\d{4,5}|그래픽\s*카드|메인보드|파워\s*서플라이|(?<![a-z])(?:cpu|ssd)(?![a-z])|ddr\s*[345]/i, terms: ['RTX 4060', '라이젠 5600', 'SSD 1TB'],
      checks: ['채굴에 썼는지, 수리한 적이 있는지 물어보세요.', '남은 보증 기간과 영수증이 있는지 확인하세요.', '작동하는 화면 사진을 받아 보세요.', '다른 부품과 맞는지는 모으기 칸에서 확인할 수 있습니다.'] },
  ];
  const ANY = { id: '', name: '그 밖의 물건', checks: ['작동하는 영상이나 오늘 날짜를 적은 사진을 받아 보세요.', '왜 파는지, 고장 난 적이 있는지 물어보세요.', '직거래하거나 안전결제를 이용하세요.'] };
  // 큰 카테고리. kinds는 화면에 나오는 순서다.
  const GROUPS = [
    { id: 'pc', name: '컴퓨터', desc: 'PC 맞추기, 노트북', kinds: ['part', 'desk', 'laptop', 'monitor', 'gear', 'net'] },
    { id: 'it', name: 'IT기기', desc: '휴대폰, 태블릿, 게임기', kinds: ['phone', 'tablet', 'watch', 'ear', 'game', 'camera'] },
    { id: 'elec', name: '가전', desc: '냉장고, 세탁기, TV', kinds: ['tv', 'fridge', 'wash', 'aircon', 'heat', 'air', 'clean', 'cook', 'beauty'] },
    { id: 'life', name: '생활', desc: '가구, 육아용품, 자전거', kinds: ['home', 'baby', 'cloth', 'bike', 'camp', 'sport'] },
  ];
  const groupOf = kind => { const g = GROUPS.find(x => x.kinds.includes(kind)); return g ? g.id : ''; };
  const goodsOf = id => GOODS.find(g => g.id === id) || ANY;
  // 종류를 바꿔 누를 때: 다른 종류의 물건 이름이면 비우고, 무엇인지 모르는 이름이면 적은 그대로 둔다.
  const keepName = (q, kind) => { const g = guessGoods(q); return !g || g === kind ? q : ''; };
  const guessGoods = q => { if (studioName.test(q)) return "desk"; const g = GOODS.find(x => x.re.test(q)); return g ? g.id : ''; };

  // ── 검색어와 제목 맞추기 ─────────────────────────────────────
  const word = (en, ko, not) => new RegExp(`(?<![a-z])${en}(?![a-z])${ko ? `|${ko}${not ? `(?!${not})` : ''}` : ''}`, 'i');
  const KIND = [word('pro', '프로', '젝터|그램|모션|필'), word('max', '맥스'), /(?<![a-z])plus(?![a-z])|플러스|\d\+(?=\s|$)/i, word('mini', '미니'), word('ultra', '울트라'), word('air', '에어', '\\s*(?:컨|팟|프라이|드랍)'), word('flip', '플립'), word('fold', '폴드'), word('fe'), word('lite', '라이트'), word('se'), /\de(?![a-z])/i];
  const CHIP = [word('ti'), word('super', '슈퍼'), /(?<![a-z])xt(?![a-z])/i, /\d{4}\s?x(?![a-z0-9])/i, /\d{4}\s?g(?![a-z0-9])/i, /x3d/i, /\d{5}k/i]; // 4060과 4060 Ti, 5600과 5600X는 다른 부품이다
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
  // 검색 결과에 표시된 판매 희망가의 집계만 보관한다. 금액은 만 원 단위.
  const studioDate = '2026-12-28';
  const studioRows = [
    // 칩, 메모리, SSD(GB), 중위값, 최저, 최고, 번개장터 수, 중고나라 수
    ['M1 Max',32,512,185,100,200,8,1], ['M1 Max',64,1024,280,200,340,5,4],
    ['M1 Ultra',64,1024,0,0,0,2,1],
    ['M2 Max',32,512,230,113,250,7,2], ['M2 Max',64,1024,325,200,380,3,2],
    ['M2 Ultra',64,1024,0,0,0,2,1], ['M4 Max',36,512,295,247,349,5,3],
    ['M3 Ultra',96,1024,740,500,800,4,1], ['M5 Max',36,512,0,0,0,1,0],
    ['M5 Ultra',256,2048,0,0,0,0,0]
  ].map(([chip,ram,ssd,mid,lo,hi,b,j]) => ({
    chip,ram,ssd,b,j,count:b+j,date:studioDate,price:mid*10000,min:lo*10000,max:hi*10000,
    q:'맥 스튜디오 '+chip+' '+ram+'GB '+(ssd>=1024 ? ssd/1024+'TB' : ssd+'GB')
  }));
  const studioName = /(?:맥|mac)\s*스튜디오|(?:맥|mac)\s*studio/i;
  function studioSpec(q) {
    if (!studioName.test(q)) return null;
    const s = q.toLowerCase().replace(studioName, " ").replace(/맥스/g,'max').replace(/울트라/g,'ultra');
    const gen = s.match(/m\s*([1-9])(?!\d)/)?.[1];
    const tier = s.match(/max|ultra/)?.[0];
    const tb = s.match(/(?<!\d)(1|2|4|8|16)\s*(?:tb?|테라)/)?.[1];
    const ssd = tb ? +tb*1024 : +(s.match(/(?<!\d)(512|1024|2048|4096|8192)(?!\d)/)?.[1] || 0);
    const memoryText = tb ? s : s.replace(/(?<!\d)512(?!\d)/g,' ');
    const ram = +(memoryText.match(/(?<!\d)(16|24|32|36|48|64|96|128|192|256|512)(?=\s*(?:gb?|기가|램|ram|\/|$|\s+\d))/)?.[1] || 0);
    const chip = gen && tier ? 'M'+gen+' '+(tier==='max'?'Max':'Ultra') : '';
    return { gen,tier,chip,ram,ssd,complete:!!(chip && ram && ssd) };
  }
  function studioOptions(q) {
    const s = studioSpec(q);
    return s ? studioRows.filter(r => (!s.gen || r.chip.startsWith('M'+s.gen)) &&
      (!s.tier || r.chip.toLowerCase().endsWith(s.tier)) && (!s.ram || s.ram===r.ram) && (!s.ssd || s.ssd===r.ssd)) : [];
  }
  function studioItem(q, spec) {
    function reject(t) {
      const x = studioSpec(t);
      if (!x || /맥북|macbook|디스플레이|display|일괄|미개봉|새제품|새상품|렌탈|대여/i.test(t)) return '다른 제품·구성';
      if (ACC.test(t) && !WITH.test(t)) return '부속품';
      if (new Set(t.toLowerCase().match(/m[1-9](?!\d)/g)).size > 1 || /max|맥스(?!튜디오)/i.test(t) && /ultra|울트라/i.test(t)) return '여러 모델';
      if (!x.complete || !spec.complete) return '사양 확인 필요';
      if (x.chip !== spec.chip) return '다른 칩';
      if (x.ram !== spec.ram) return '다른 메모리';
      if (x.ssd !== spec.ssd) return '다른 저장 용량';
      return '';
    }
    return { q, reject, match:t => !reject(t) };
  }
  Object.assign(C, {studioSpec, studioOptions});
  function goodsItem(q, cat) {
    const spec = studioSpec(q);
    if (spec) return studioItem(q, spec);
    const match = tester(q), kind = cat || guessGoods(q), models = goodsOf(kind).models;
    return { q, match, reject(title) {
      if (!match(title)) return '다른 제품';
      if (models && KIND.some(k => k.test(title) && !k.test(q))) return '다른 제품';
      if (kind === 'part' && CHIP.some(k => k.test(title) && !k.test(q))) return '다른 제품';
      if (RENT.test(title) && !RENT.test(q)) return '빌려주는 글';
      const acc = title.match(ACC);
      if (acc && !q.includes(acc[0]) && !WITH.test(title)) return '부속품';
      return '';
    } };
  }
  const goodsKey = q => {
    const spec = studioSpec(q);
    if (spec?.complete) return ['studio',spec.chip,spec.ram,spec.ssd].join('/');
    return q.toLowerCase().replace(/\s+/g, ' ').trim();
  };
  // 가격 조건: 시세를 알면 꿀매물 가격, 모르면 적어 준 최대 가격까지. 1,000원 밑은 장난 글이라 뺀다.
  const goodsRange = max => max > 0 ? { min: 1000, max } : null;

  Object.assign(C, { GOODS, GROUPS, groupOf, goodsOf, guessGoods, keepName, goodsItem, goodsKey, goodsRange });
})(typeof window === 'undefined' ? globalThis : window);
