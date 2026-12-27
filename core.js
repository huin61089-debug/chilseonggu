// 부품 자료, 호환 확인, 매물 판정. 화면과 상관없는 계산만 둔다.
(function (root) {
  'use strict';

  // ── 매물 제목이 찾는 부품인지 확인 ──────────────────────────
  const SUFFIX = /^[\s-]*(ti\s*super|티아이\s*슈퍼|ti|티아이|super|슈퍼|x3d|xtx|xt|gre|ks|kf|k|f|gt|g|x|s)?(?![a-z0-9])/i;
  const normSuffix = s => (s || '').toLowerCase().replace(/\s/g, '')
    .replace('티아이', 'ti').replace('슈퍼', 'super').replace(/^s$/, 'super');

  // 숫자는 같고 뒤에 붙는 글자(Ti, X 등)가 다른 제품을 구분한다.
  function model(num, suffixes, notBefore) {
    return text => {
      const re = new RegExp('(?<!\\d)' + num + '(?!\\d)', 'g');
      for (const m of text.matchAll(re)) {
        const before = text.slice(0, m.index), after = text.slice(m.index + num.length);
        if (notBefore && notBefore.test(before)) continue;
        if (/^\s*(mhz|mt|cl|원|,\d)/i.test(after)) continue;
        const hit = after.match(SUFFIX);
        if (suffixes.includes(normSuffix(hit && hit[1]))) return true;
      }
      return false;
    };
  }
  const NOT_RYZEN = /(rx|라데온|radeon|i[3579])[\s-]*$/i;
  const NOT_INTEL = /(rx|라데온|radeon|(라이젠|ryzen)\s*[3579]?|(?<![a-z])r[3579])[\s-]*$/i;
  const NOT_CPU = /((라이젠|ryzen)\s*[3579]?|r[3579]|(^|\s)[3579])[\s-]*$/i;
  const all = (...res) => t => res.every(r => r.test(t));

  // ── 부품 자료 ──────────────────────────────────────────────
  // w: 최대 소비전력(W), box: 정품 쿨러가 딸려 나온 제품, igpu: 내장그래픽
  const cpu = (id, name, socket, gen, w, box, igpu, num, suf) =>
    ({ id, name, socket, gen, w, box, igpu, q: name.replace(/^라이젠 \d /, '라이젠 ').replace(/^코어 (i\d)-/, '$1 ') + ' CPU', match: model(num, suf, id[0] === 'r' ? NOT_RYZEN : NOT_INTEL) });
  const gpu = (id, name, w, psu, num, suf, amd) =>
    ({ id, name, w, psu, q: name, match: model(num, suf, amd ? NOT_CPU : null) });
  const board = (id, name, socket, ram, extra) =>
    ({ id, name: `${name} (${ram})`, chip: name, socket, ram, q: `${name} 메인보드`,
       match: t => new RegExp(`(?<![a-z])${name}`, 'i').test(t) && !new RegExp(ram === 'DDR4' ? '(ddr|(?<![a-z])d)5' : '(ddr|(?<![a-z])d)4', 'i').test(t), ...extra });
  const BIOS = '메인보드 BIOS 업데이트가 되어 있어야 켜집니다. 판매자에게 버전을 물어보세요.';

  const old = p => ({ ...p, old: true }); // 새로 맞출 때는 권하지 않고 '지금 쓰는 부품'으로만 고르는 것
  const PARTS = {
    cpu: [
      old(cpu('i6500', '코어 i5-6500', 'LGA1151', '6', 65, true, true, '6500', [''])),
      old(cpu('i7500', '코어 i5-7500', 'LGA1151', '7', 65, true, true, '7500', [''])),
      old(cpu('i7700', '코어 i7-7700', 'LGA1151', '7', 80, true, true, '7700', ['', 'k'])),
      old(cpu('i8400', '코어 i5-8400', 'LGA1151v2', '8', 90, true, true, '8400', [''])),
      old(cpu('i8700', '코어 i7-8700', 'LGA1151v2', '8', 130, true, true, '8700', ['', 'k'])),
      old(cpu('i9400f', '코어 i5-9400F', 'LGA1151v2', '9', 90, true, false, '9400', ['', 'f'])),
      old(cpu('r1600', '라이젠 5 1600', 'AM4', 'zen', 88, true, false, '1600', ['', 'x'])),
      old(cpu('r2600', '라이젠 5 2600', 'AM4', 'zen', 88, true, false, '2600', ['', 'x'])),
      cpu('r3600', '라이젠 5 3600', 'AM4', 'zen2', 88, true, false, '3600', ['']),
      cpu('r5600', '라이젠 5 5600', 'AM4', 'zen3', 88, true, false, '5600', ['']),
      cpu('r5600x', '라이젠 5 5600X', 'AM4', 'zen3', 88, true, false, '5600', ['x']),
      cpu('r5600g', '라이젠 5 5600G', 'AM4', 'zen3', 88, true, true, '5600', ['g', 'gt']),
      cpu('r5700x', '라이젠 7 5700X', 'AM4', 'zen3', 88, false, false, '5700', ['x']),
      cpu('r5700x3d', '라이젠 7 5700X3D', 'AM4', 'zen3', 142, false, false, '5700', ['x3d']),
      cpu('r5800x3d', '라이젠 7 5800X3D', 'AM4', 'zen3', 142, false, false, '5800', ['x3d']),
      cpu('r7500f', '라이젠 5 7500F', 'AM5', 'zen4', 88, true, false, '7500', ['f']),
      cpu('r7600', '라이젠 5 7600', 'AM5', 'zen4', 88, true, true, '7600', ['']),
      cpu('r7800x3d', '라이젠 7 7800X3D', 'AM5', 'zen4', 162, false, true, '7800', ['x3d']),
      cpu('r9600x', '라이젠 5 9600X', 'AM5', 'zen5', 88, false, true, '9600', ['x']),
      cpu('i10400f', '코어 i5-10400F', 'LGA1200', '10', 134, true, false, '10400', ['', 'f']),
      cpu('i11400f', '코어 i5-11400F', 'LGA1200', '11', 154, true, false, '11400', ['', 'f']),
      cpu('i12100f', '코어 i3-12100F', 'LGA1700', '12', 89, true, false, '12100', ['', 'f']),
      cpu('i12400f', '코어 i5-12400F', 'LGA1700', '12', 117, true, false, '12400', ['', 'f']),
      cpu('i12700f', '코어 i7-12700F', 'LGA1700', '12', 180, true, false, '12700', ['', 'f']),
      cpu('i13400f', '코어 i5-13400F', 'LGA1700', '13', 148, true, false, '13400', ['', 'f']),
      cpu('i13600k', '코어 i5-13600K', 'LGA1700', '13', 181, false, true, '13600', ['k']),
      cpu('i14600k', '코어 i5-14600K', 'LGA1700', '14', 181, false, true, '14600', ['k']),
    ],
    board: [
      old({ ...board('h110', '인텔 6·7세대용', 'LGA1151', 'DDR4'), chip: '6·7세대용', q: 'H110 메인보드', match: t => /[hb]110|[hb]150|[hbz]170|b250|[hz]270/i.test(t) }),
      old({ ...board('h310', '인텔 8·9세대용', 'LGA1151v2', 'DDR4'), chip: '8·9세대용', q: 'H310 메인보드', match: t => /h310|b36[05]|[hz]370|z390/i.test(t) }),
      old({ ...board('a320', 'A320·B350', 'AM4', 'DDR4', { bios: ['zen2', 'zen3'], weak: true }), q: 'A320 메인보드', match: t => /a320|b350/i.test(t) }),
      board('b450', 'B450', 'AM4', 'DDR4', { bios: ['zen3'] }),
      board('b550', 'B550', 'AM4', 'DDR4', {}),
      board('x570', 'X570', 'AM4', 'DDR4', {}),
      board('a620', 'A620', 'AM5', 'DDR5', { bios: ['zen5'] }),
      board('b650', 'B650', 'AM5', 'DDR5', { bios: ['zen5'] }),
      board('b460', 'B460', 'LGA1200', 'DDR4', { no: ['11'] }),
      board('b560', 'B560', 'LGA1200', 'DDR4', {}),
      board('h610', 'H610', 'LGA1700', 'DDR4', { bios: ['13', '14'], weak: true }),
      board('b660d4', 'B660', 'LGA1700', 'DDR4', { bios: ['13', '14'] }),
      board('b660d5', 'B660', 'LGA1700', 'DDR5', { bios: ['13', '14'] }),
      board('b760d4', 'B760', 'LGA1700', 'DDR4', { bios: ['14'] }),
      board('b760d5', 'B760', 'LGA1700', 'DDR5', { bios: ['14'] }),
    ],
    ram: [8, 16, 32].flatMap(gb => ['DDR4', 'DDR5'].filter(type => gb > 8 || type === 'DDR4').map(type => ({
      gb, old: gb < 16,
      id: `${type.toLowerCase()}-${gb}`, name: `${type} ${gb}GB (${gb / 2}GB 2개)`, type, q: `${type} ${gb}GB 램`,
      match: t => {
        const n = type.slice(-1);
        if (!new RegExp(`ddr\\s*-?${n}|디디알\\s*${n}|pc${n}|(?<![a-z])d${n}(?!\\d)`, 'i').test(t)) return false;
        const total = g => new RegExp(`(?<!\\d)${g}\\s*(g|기가)|(?<!\\d)${g / 2}\\s*(g|gb|기가)?\\s*[x*×]\\s*2|(?<!\\d)${g / 2}\\s*(g|gb|기가)\\s*2\\s*(개|장)`, 'i').test(t);
        return total(gb) && !total(gb * 2);
      },
    }))),
    gpu: [
      { id: 'none', name: '없음 (내장그래픽 사용)', none: true, w: 0, psu: 0 },
      old(gpu('g1050ti', 'GTX 1050 Ti', 75, 400, '1050', ['ti'])),
      old(gpu('g1060', 'GTX 1060', 120, 400, '1060', [''])),
      old(gpu('g1650', 'GTX 1650', 75, 400, '1650', [''])),
      old(gpu('g1070', 'GTX 1070', 150, 500, '1070', [''])),
      old(gpu('g1080', 'GTX 1080', 180, 500, '1080', [''])),
      old(gpu('a580', 'RX 580', 185, 500, '580', [''], true)),
      gpu('g1660s', 'GTX 1660 Super', 125, 450, '1660', ['super']),
      gpu('g2060', 'RTX 2060', 160, 500, '2060', ['']),
      gpu('g2060s', 'RTX 2060 Super', 175, 550, '2060', ['super']),
      gpu('g3060', 'RTX 3060', 170, 550, '3060', ['']),
      gpu('g3060ti', 'RTX 3060 Ti', 200, 600, '3060', ['ti']),
      gpu('g3070', 'RTX 3070', 220, 650, '3070', ['']),
      gpu('g3080', 'RTX 3080', 320, 750, '3080', ['']),
      gpu('g4060', 'RTX 4060', 115, 550, '4060', ['']),
      gpu('g4060ti', 'RTX 4060 Ti', 165, 550, '4060', ['ti']),
      gpu('g4070', 'RTX 4070', 200, 650, '4070', ['']),
      gpu('g4070s', 'RTX 4070 Super', 220, 650, '4070', ['super']),
      gpu('g4070tis', 'RTX 4070 Ti Super', 285, 700, '4070', ['tisuper']),
      gpu('g4080s', 'RTX 4080 Super', 320, 750, '4080', ['super']),
      gpu('g5070', 'RTX 5070', 250, 650, '5070', ['']),
      gpu('g5070ti', 'RTX 5070 Ti', 300, 750, '5070', ['ti']),
      gpu('a6600', 'RX 6600', 132, 450, '6600', [''], true),
      gpu('a6600xt', 'RX 6600 XT', 160, 500, '6600', ['xt'], true),
      gpu('a6700xt', 'RX 6700 XT', 230, 650, '6700', ['xt'], true),
      gpu('a6800xt', 'RX 6800 XT', 300, 750, '6800', ['xt'], true),
      gpu('a7600', 'RX 7600', 165, 550, '7600', [''], true),
      gpu('a7800xt', 'RX 7800 XT', 263, 700, '7800', ['xt'], true),
    ],
    ssd: [
      ['s500', '500GB', /(?<!\d)(500|512)\s*(g|기가)/i],
      ['s1000', '1TB', /(?<![\d.])1\s*(tb?(?![a-z])|테라)|1000\s*g|1024\s*g/i],
      ['s2000', '2TB', /(?<![\d.])2\s*(tb?(?![a-z])|테라)|2000\s*g|2048\s*g/i],
    ].map(([id, cap, re]) => ({ id, gb: +id.slice(1), name: `NVMe SSD ${cap}`, q: `NVMe SSD ${cap}`, match: all(/ssd|nvme|m\.?2|엠닷투/i, re) })),
    psu: [400, 500, 550, 600, 650, 700, 750, 850, 1000].map(w => ({
      id: `p${w}`, old: w < 500, name: `${w}W 파워`, w, q: `${w}W 파워`,
      match: t => new RegExp(`(?<!\\d)${w}\\s*(w|와트)`, 'i').test(t) || (new RegExp(`(?<!\\d)${w}(?!\\d)`).test(t) && /파워|psu/i.test(t)),
    })),
    case: [
      ['atx', '미들타워 (ATX까지)', 'ATX', 'PC 케이스 미들타워'],
      ['matx', '미니타워 (mATX까지)', 'mATX', 'PC 케이스 미니타워'],
      ['itx', '초소형 (ITX 전용)', 'ITX', 'ITX 케이스'],
    ].map(([id, name, max, q]) => ({ id, name, max, q, match: t => /케이스|case/i.test(t) })),
    cooler: [
      { id: 'stock', name: 'CPU에 딸려 온 정품 쿨러', none: true },
      { id: 'tower', name: '타워형 공랭 쿨러', q: 'CPU 쿨러 공랭', match: t => /쿨러|공랭/i.test(t) && !/수랭|수냉/.test(t) },
      { id: 'aio', name: '수랭 쿨러 240mm', q: '수랭 쿨러 240', match: t => /수랭|수냉|aio/i.test(t) },
    ],
  };

  const SLOTS = [
    { id: 'cpu', label: 'CPU', short: 'CPU', checks: ['작동하던 화면(CPU-Z나 BIOS) 사진을 요청하세요.', 'AM4용 라이젠은 CPU 뒷면 핀이 휘지 않았는지 사진으로 확인하세요.', '정품 쿨러가 포함인지 물어보세요.'] },
    { id: 'board', label: '메인보드', short: '보드', checks: ['CPU 꽂는 자리(소켓) 핀 사진을 가까이서 받으세요.', '램 슬롯이 모두 인식되는지, BIOS 버전은 몇인지 물어보세요.', '뒷면 가림판(IO 실드)이 있는지 확인하세요.'] },
    { id: 'ram', label: '램', short: '램', checks: ['같은 제품 2개 묶음인지 확인하세요.', '노트북용(SO-DIMM)이 아닌지 확인하세요.'] },
    { id: 'gpu', label: '그래픽카드', short: '그래픽', checks: ['채굴에 쓴 적이 있는지 물어보고 답을 남겨 두세요.', '게임이나 벤치마크가 돌아가는 영상을 요청하세요.', '카드 길이가 케이스에 들어가는지 숫자로 비교하세요.', '필요한 전원 단자 개수가 파워에 있는지 확인하세요.', '남은 AS 기간과 시리얼 번호를 확인하세요.'] },
    { id: 'ssd', label: 'SSD', short: 'SSD', checks: ['CrystalDiskInfo 화면으로 남은 수명(%)과 사용 시간을 확인하세요.', 'NVMe 방식인지 확인하세요. 모양이 같은 SATA 제품도 있습니다.'] },
    { id: 'psu', label: '파워', short: '파워', checks: ['라벨 사진으로 제조일과 정격 출력을 확인하세요.', '전용 케이블이 모두 있는지 확인하세요. 다른 모델 케이블을 섞으면 부품이 고장 날 수 있습니다.'] },
    { id: 'case', label: '케이스', short: '케이스', checks: ['들어가는 그래픽카드 길이와 쿨러 높이를 확인하세요.', '나사와 옆판이 모두 있는지 확인하세요.', '부피가 커서 직거래가 편합니다.'] },
    { id: 'cooler', label: '쿨러', short: '쿨러', extra: true, checks: ['내 CPU 소켓에 맞는 고정 부품(브라켓)이 있는지 확인하세요.', '쿨러 높이가 케이스에 들어가는지 확인하세요.'] },
  ];

  const PRESETS = [
    { id: 'office', name: '사무·인터넷', desc: '문서, 영상, 가벼운 게임', parts: { cpu: 'r5600g', board: 'b450', ram: 'ddr4-16', gpu: 'none', ssd: 's500', psu: 'p500', case: 'matx', cooler: 'stock' } },
    { id: 'light', name: '가벼운 게임', desc: '롤, 발로란트, 메이플', parts: { cpu: 'r3600', board: 'b450', ram: 'ddr4-16', gpu: 'g1660s', ssd: 's500', psu: 'p500', case: 'matx', cooler: 'stock' } },
    { id: 'fhd', name: '일반 게임', desc: '배그, 오버워치 (FHD)', parts: { cpu: 'r5600', board: 'b550', ram: 'ddr4-16', gpu: 'g3060ti', ssd: 's1000', psu: 'p650', case: 'atx', cooler: 'stock' } },
    { id: 'qhd', name: '고화질 게임', desc: '최신 게임 (QHD)', parts: { cpu: 'r7500f', board: 'b650', ram: 'ddr5-32', gpu: 'g4070', ssd: 's1000', psu: 'p700', case: 'atx', cooler: 'tower' } },
    { id: 'high', name: '최고 사양', desc: '4K, 고주사율', parts: { cpu: 'r7800x3d', board: 'b650', ram: 'ddr5-32', gpu: 'g4070tis', ssd: 's1000', psu: 'p850', case: 'atx', cooler: 'tower' } },
    { id: 'work', name: '영상·작업', desc: '편집, 방송, 3D', parts: { cpu: 'r5700x', board: 'b550', ram: 'ddr4-32', gpu: 'g3060', ssd: 's2000', psu: 'p650', case: 'atx', cooler: 'tower' } },
  ];

  // ── 가격: 확인한 시세가 있으면 그것, 없으면 어림값 ─────────────
  // low~high는 "적당한 가격"으로 보는 범위. 이보다 싸면 꿀매물, 비싸면 비싼 편이다. 짐작한 어림값은 더 넓게 잡는다.
  const REF = root.PRICES;
  const RISKY = 0.6, DEAL = 0.88, FAIR = 1.08, LOOSE = [0.8, 1.2]; // 중간 가격 대비 비율
  const edges = guess => guess ? LOOSE : [DEAL, FAIR];
  const band = (won, guess) => { const [a, b] = edges(guess); return { won, low: Math.round(won * a), high: Math.round(won * b), guess: !!guess }; };
  function priceOf(p, market) {
    if (!p || p.none) return { ...band(0), real: true };
    const m = market && market[p.id];
    // 직접 확인한 값이 오래됐고 그 뒤에 시세표를 새로 조사했으면 시세표를 쓴다.
    if (m && !(isOld(m.date) && REF.date > m.date)) return { ...band(m.price), real: true, date: m.date };
    return { ...band(Math.round((p.man || REF.man[p.id] || 0) * 10) * 1000, !!p.man || REF.guess.includes(p.id)), real: false, date: REF.date };
  }

  // 조사한 지 오래된 시세는 화면에서 알린다. date는 2026-12-27 꼴.
  const OLD_DAYS = 30;
  const daysOld = (date, now = new Date()) => {
    const d = new Date(`${date}T00:00`), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.max(0, Math.round((today - d) / 864e5)) || 0;
  };
  const isOld = (date, now) => daysOld(date, now) > OLD_DAYS;

  // 12만~15만 원처럼 보여 줄 두 끝. 큰 금액일수록 성기게 끊는다.
  const roundSpan = (low, high) => { const step = high >= 1e6 ? 50000 : high >= 1e5 ? 10000 : 1000; return [low, high].map(n => Math.round(n / step) * step); };

  const part = (slot, id) => PARTS[slot].find(p => p.id === id);
  const SIZE = { ITX: 0, mATX: 1, ATX: 2 };

  // ── 호환 확인 ─────────────────────────────────────────────
  function needWatt(c, g) {
    const calc = Math.ceil((c.w + g.w + 75) * 1.3 / 50) * 50; // 나머지 부품 75W, 여유 30%
    return Math.max(calc, g.psu);
  }

  function checkBuild(ids, boardSize) {
    const p = Object.fromEntries(Object.keys(PARTS).map(s => [s, part(s, ids[s])]));
    const out = [], add = (level, slot, text) => out.push({ level, slot, text });
    const { cpu: c, board: b, ram: r, gpu: g, psu, case: k, cooler } = p;

    if (c.socket !== b.socket) add('bad', 'board', `CPU는 ${c.socket}, 메인보드는 ${b.socket} 규격이라 꽂을 수 없습니다.`);
    else if ((b.no || []).includes(c.gen)) add('bad', 'board', `${b.chip} 메인보드는 소켓은 같지만 ${c.name}을(를) 지원하지 않습니다.`);
    else {
      add('ok', 'board', `CPU와 메인보드 소켓이 맞습니다 (${c.socket}).`);
      if ((b.bios || []).includes(c.gen)) add('warn', 'board', BIOS);
      if (b.weak && c.w > 150) add('warn', 'board', `${b.chip}은 보급형이라 전기를 많이 쓰는 이 CPU의 성능이 덜 나올 수 있습니다.`);
    }

    if (r.type !== b.ram) add('bad', 'ram', `메인보드는 ${b.ram}용인데 고른 램은 ${r.type}입니다. 모양이 달라 꽂을 수 없습니다.`);
    else add('ok', 'ram', `램 종류가 메인보드와 맞습니다 (${r.type}).`);

    if (g.none && !c.igpu) add('bad', 'gpu', '이 CPU는 내장그래픽이 없어 그래픽카드가 꼭 필요합니다.');

    const need = needWatt(c, g);
    if (psu.w < need) add('bad', 'psu', `파워가 부족합니다. ${need}W 이상으로 고르세요.`);
    else add('ok', 'psu', `파워 용량이 충분합니다 (필요 ${need}W, 선택 ${psu.w}W).`);

    if (SIZE[boardSize] > SIZE[k.max]) add('bad', 'case', `${boardSize} 메인보드는 이 케이스에 들어가지 않습니다.`);
    else add('ok', 'case', `메인보드(${boardSize})가 케이스에 들어갑니다.`);
    if (k.id === 'itx') add('warn', 'case', '초소형 케이스는 작은 파워(SFX)만 들어가는 경우가 많습니다. 파워 규격을 확인하세요.');

    if (cooler.id === 'stock' && !c.box) add('bad', 'cooler', '이 CPU는 쿨러 없이 나온 제품입니다. 쿨러를 따로 골라 주세요.');
    if (['i13600k', 'i14600k'].includes(c.id)) add('warn', 'cpu', '13·14세대 고성능 인텔은 불안정 문제가 알려져 있습니다. BIOS 업데이트를 했는지, 멈춘 적은 없는지 물어보세요.');
    return out;
  }

  // ── 예산 나누기: 고른 매물 값을 빼고 남은 돈을 부품 시세 비율대로 나눈다 ──
  const needed = (ids, slot) => !part(slot, ids[slot]).none;
  function budgetPlan(budget, ids, got, market) {
    const slots = SLOTS.filter(s => needed(ids, s.id));
    const spent = slots.reduce((n, s) => n + (got[s.id] ? got[s.id].price : 0), 0);
    const left = budget - spent, open = slots.filter(s => !got[s.id]);
    const ref = s => priceOf(part(s.id, ids[s.id]), market), cost = s => ref(s).won, add = k => open.reduce((n, s) => n + ref(s)[k], 0);
    const need = add('won'), needLow = add('low'), needHigh = add('high'), caps = {};
    for (const s of open) caps[s.id] = Math.max(0, Math.floor(left * cost(s) / need / 5000) * 5000);
    return { spent, left, need, needLow, needHigh, caps, total: slots.length, picked: slots.length - open.length };
  }

  // ── 붙여넣은 글에서 매물 뽑기 ───────────────────────────────
  const PRICE = /(\d{1,4}(?:\.\d{1,2})?)\s*만\s*(?:(\d)\s*천)?\s*(?:(\d{4})(?=\s*원))?\s*원?(?!\s*(?:시간|번|km|회))|(\d{1,3}(?:,\d{3})+)\s*원?|(?<!\d)(\d{4,8})\s*원/g;
  const TIME = /(초|분|시간|일|주|개월|달|년)\s*전\s*$/;
  const META = /^(ad|[・·]?\s*광고|무료배송|배송비.*|택배비.*|안전결제|번개페이|번개케어|검수.*|판매중|찜.*|관심.*|채팅.*|조회.*|좋아요.*|신고|더보기|최신순|정확도순|추천순|(낮은|높은)\s*가격순|저가순|고가순|필터.*|(평균|가장 높은|가장 낮은) 가격|[\d.,%+\s]+)$/i;
  const SOLD_LINE = /^(예약\s*중|판매\s*완료|거래\s*완료)$/;
  const SOLD = /^\W*(예약\s*중|판매\s*완료|거래\s*완료)/;
  const PLACE = /[동읍면리가구시군]$/;
  const BUYING = /삽니다|삼니다|구합니다|구해요|구매합니다|매입/;
  const BROKEN = /고장|불량|부품용|수리용|작동\s*안/;
  const BUNDLE = /보드\s*셋|보드\s*세트|반본체|일괄/;
  const CHIPSET = /(?<![a-z])[abhxz]\d{3}[mi]?(?![a-z\d])/i;
  const EXTRA = /쿨링팬|백플레이트|지지대|박스만|빈\s*박스/;
  const WHOLE = /본체|풀셋|풀세트|데스크탑|데스크톱|노트북|조립\s*pc|게이밍\s*pc/i;
  const PC_WORD = /컴퓨터|(?<![a-z])pc(?![a-z\d])/i;
  const PART_WORD = /그래픽\s*카드|메인보드|마더보드|cpu|램|ssd|파워|케이스|쿨러/i;
  const CPU_NAME = /(라이젠|ryzen)\s*[3579]?\s*-?\d{4}|(?<![a-z])i[3579][\s-]?\d{4,5}/i;
  const GPU_NAME = /(?:rtx|gtx|rx)\s*-?(\d{3,4})/gi;
  const OTHER = { ram: /노트북|so-?dimm|소딤|서버|ecc|reg/i, case: /폰|갤럭시|아이폰|에어팟|아이패드|워치/i, ssd: /외장|노트북/i };

  function firstPrice(line) {
    for (const m of line.matchAll(PRICE)) {
      const won = m[1] ? Math.round(parseFloat(m[1]) * 10000) + (m[2] ? m[2] * 1000 : 0) + (m[3] ? +m[3] : 0)
        : +(m[4] || m[5]).replace(/,/g, '');
      if (won >= 5000 && !(/배송비|택배비/.test(line) && won < 10000)) return { won, rest: (line.slice(0, m.index) + ' ' + line.slice(m.index + m[0].length)).trim() };
    }
    return null;
  }

  // 셈에서 뺄 매물이면 이유를, 쓸 매물이면 빈 글을 돌려준다.
  function reject(slot, p, title, sold, ad) {
    if (ad) return '새 상품 광고';
    if (sold || SOLD.test(title)) return '예약·판매 끝남';
    if (BUYING.test(title)) return '삽니다 글';
    if (BROKEN.test(title)) return '고장·부품용';
    if (p.reject) return p.reject(title); // PC 부품이 아닌 물건(find.js)
    if (OTHER[slot] && OTHER[slot].test(title)) return '다른 물건';
    if (slot !== 'cooler' && EXTRA.test(title)) return '부속품';
    if (!p.match(title)) return '다른 제품';
    const gpus = new Set([...title.matchAll(GPU_NAME)].map(m => m[1]));
    if (slot === 'gpu' && gpus.size > 1) return '여러 제품';
    if (slot !== 'case' && slot !== 'cooler' && WHOLE.test(title)) return '본체 통째로';
    if (PC_WORD.test(title) && !PART_WORD.test(title)) return '본체 통째로';
    if (slot !== 'ram' && BUNDLE.test(title)) return '묶음 판매';
    if (slot === 'cpu' && (/메인보드|마더보드/.test(title) || CHIPSET.test(title))) return '묶음 판매';
    if (slot === 'cpu' && /쿨러/.test(title) && !/포함|기본\s*쿨러|\+/.test(title)) return '부속품';
    if (slot === 'board' && CPU_NAME.test(title)) { if (/\+|포함/.test(title)) return '묶음 판매'; }
    else if (slot !== 'cpu' && slot !== 'cooler' && CPU_NAME.test(title)) return '본체 통째로';
    if (slot !== 'gpu' && slot !== 'cooler' && gpus.size) return '본체 통째로';
    return '';
  }

  // 한 줄을 가격(P), 제목(T), 올린 시각(time), 판매 끝 표시(sold), 주소(url)로 나눈다.
  function toToken(line) {
    const url = (line.match(/https?:\/\/\S+/) || [])[0];
    const body = url ? line.replace(url, '').trim() : line;
    if (url && !body) return { k: 'url', url };
    if (SOLD_LINE.test(body)) return { k: 'sold' };
    if (/^[・·]\s*광고$/.test(body)) return { k: 'ad' };
    if (/\d\s*만?\s*원?\s*~\s*\d/.test(body) && !/[a-z]{2}/i.test(body)) return null; // 가격 범위 고르는 칸
    const hit = firstPrice(body);
    if (hit) {
      const own = hit.rest.replace(/[\s·|/-]+$/, '');
      const titled = own.length >= 4 && /[a-z가-힣]{2,}/i.test(own) && !META.test(own) && !TIME.test(own);
      return { k: 'P', won: hit.won, own: titled ? own : '', text: body, url };
    }
    if (TIME.test(body) && body.length < 40) return { k: 'time' };
    return META.test(body) || body.length < 3 ? null : { k: 'T', text: body, url };
  }

  // 한 묶음(올린 시각까지)에서 매물을 뽑는다.
  // 당근·중고나라는 제목이 먼저, 번개장터는 가격이 먼저 나와서 순서를 알아내야 한다.
  function readGroup(tokens, ended, p) {
    const isTitle = x => x.k === 'T' && (p.match(x.text) || (x.text.length >= 8 && !PLACE.test(x.text)));
    const marks = tokens.filter(x => x.k === 'P' || isTitle(x));
    if (!marks.some(x => x.k === 'P')) return [];
    const priceFirst = ended ? marks[marks.length - 1].k === 'T' : marks[0].k === 'P' && !marks[0].own;
    const out = [];
    let cur = null, held = [], sold = false;
    const pick = list => list.find(x => p.match(x.text)) || list[0];
    const push = (won, title, extra) => { if (title) out.push({ title: title.text, price: won, url: title.url || extra.url || '', sold: extra.sold, ad: extra.ad }); };
    const flush = () => { if (cur) push(cur.won, pick(cur.titles), cur); cur = null; };
    for (const x of tokens) {
      if (x.k === 'sold') { sold = true; if (cur) cur.sold = true; }
      else if (x.k === 'ad') { if (cur) cur.ad = true; }
      else if (x.k === 'url') { if (cur) cur.url = x.url; else if (out.length) out[out.length - 1].url = out[out.length - 1].url || x.url; }
      else if (x.k === 'T') { if (cur) cur.titles.push(x); else held.push(x); }
      else if (x.own && cur && !cur.titles.length) cur.titles.push({ text: x.text, url: x.url });
      else if (x.own) { flush(); push(x.won, { text: x.own, url: x.url }, { sold }); held = []; sold = false; }
      else if (priceFirst) { flush(); cur = { won: x.won, titles: [], sold: false, url: '' }; held = []; sold = false; }
      else { push(x.won, pick(held.slice().reverse()), { sold }); held = []; sold = false; }
    }
    flush();
    if (out.length === 1 && tokens.some(x => x.k === 'sold')) out[0].sold = true;
    return out;
  }

  function parseListings(text, slot, p) {
    const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const joined = lines.join(' ');
    // "25 23.5 31"처럼 숫자만 적으면 만 원 단위로 읽는다.
    if (joined && /^[\d.,\s/]+$/.test(joined) && !/\d,\d{3}/.test(joined)) {
      const nums = joined.split(/[\s,/]+/).map(Number).filter(n => n > 0);
      if (nums.length && nums.every(n => n < 1000)) return nums.map((n, i) => ({ title: `직접 적은 가격 ${i + 1}`, price: Math.round(n * 10000), url: '', why: '' }));
    }
    const found = [];
    let group = [];
    for (const line of lines) {
      const x = toToken(line);
      if (!x) continue;
      if (x.k === 'time') { found.push(...readGroup(group, true, p)); group = []; } else group.push(x);
    }
    found.push(...readGroup(group, false, p));
    const seen = new Set(); // 같은 글이 두 번 보이면 한 번만 센다
    return found.filter(i => { const key = i.title + i.price; return !seen.has(key) && seen.add(key); })
      .map(i => ({ title: i.title.slice(0, 120), price: i.price, url: i.url, why: reject(slot, p, i.title, i.sold, i.ad) }));
  }

  const median = a => {
    const s = a.slice().sort((x, y) => x - y), h = s.length >> 1;
    return s.length % 2 ? s[h] : Math.round((s[h - 1] + s[h]) / 2);
  };

  // 당근, 번개장터, 중고나라를 차례로 붙여넣은 매물을 합친다. 같은 글은 한 번만 센다.
  function mergeListings(a, b) {
    const key = i => i.title + i.price, seen = new Set(a.map(key));
    return [...a, ...b.filter(i => !seen.has(key(i)))];
  }

  const MIN_COUNT = 5; // 이보다 적으면 꿀매물 판정을 하지 않는다
  const grade = (r, [low, high] = edges()) => r <= RISKY ? 'risky' : r <= low ? 'deal' : r <= high ? 'fair' : 'high';
  const percent = r => Math.round((1 - r) * 100);
  // 꿀매물로 볼 가격 범위. 너무 싼 것은 사기나 부속품이 많아 아래쪽도 막는다.
  // cap은 사용자가 적은 최대 가격. 꿀매물 가격보다 낮으면 그 가격까지만 찾는다.
  function dealRange(mid, guess, cap) {
    const max = Math.floor(mid * edges(guess)[0] / 1000) * 1000, min = Math.ceil(mid * RISKY / 1000) * 1000;
    return cap > 0 && cap < max ? { min: cap > min ? min : 1000, max: cap } : { min, max };
  }

  function judge(items, known) {
    const good = items.filter(i => !i.why), enough = good.length >= MIN_COUNT, saved = !enough && !!known;
    const mid = saved ? known : good.length ? median(good.map(i => i.price)) : 0, sure = enough || saved;
    const list = good.map(i => ({ ...i, tag: sure ? grade(i.price / mid) : 'few', diff: percent(i.price / mid) })).sort((a, b) => a.price - b.price);
    return { median: mid, count: good.length, sure, enough, saved, list, dropped: items.filter(i => i.why) };
  }

  // ── 매물 글 하나를 통째로 읽어 판정 ─────────────────────────
  const WARN_WORDS = [
    [/채굴/, '채굴 이야기가 있습니다. 얼마나 썼는지 확인하세요.'],
    [/선입금|선결제|먼저\s*입금/, '먼저 입금하라는 말이 있습니다. 안전결제나 직거래를 이용하세요.'],
    [/카톡|카카오톡|오픈\s*채팅|텔레그램|라인\s*아이디/, '다른 메신저로 부르는 글입니다. 앱 채팅으로만 이야기하세요.'],
    [/직거래\s*(불가|안\s*[돼되]|x)|택배\s*(만|거래만)/i, '직거래가 안 된다고 합니다. 안전결제가 되는지 확인하세요.'],
    [/(교환|환불)[^\n]{0,8}(불가|안\s*[돼되해]|x)/i, '환불이 안 된다고 합니다. 받기 전에 작동 영상을 받아 두세요.'],
    [/수리|리퍼|재생\s*(품|제품)/, '수리하거나 재생한 제품인지 확인하세요.'],
    [/(as|에이에스)\s*(기간)?\s*(만료|불가|없|끝|지남)/i, 'AS가 끝난 제품입니다. 고장 나면 수리비가 듭니다.'],
  ];
  const NOT_ASKING = /택배|배송|구매가|구입가|구매\s*당시|정가|출고가|신품|새\s*제품|최저가|원가|시세/;
  const FIND_ORDER = ['gpu', 'cpu', 'board', 'ssd', 'ram', 'psu', 'cooler', 'case'];

  const askPrice = text => (String(text).split(/\r?\n/).filter(l => !NOT_ASKING.test(l)).map(firstPrice).find(Boolean) || { won: 0 }).won;
  const warnings = text => WARN_WORDS.filter(([re]) => re.test(text)).map(w => w[1]);

  function quickCheck(text, ids, market) {
    const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!lines.length) return null;
    let found = null;
    for (const line of lines) {
      if (/^https?:\/\/\S+$/.test(line)) continue;
      for (const slot of FIND_ORDER) {
        const list = PARTS[slot].filter(p => !p.none).sort((a, b) => (b.id === ids[slot]) - (a.id === ids[slot])); // 견적에 있는 제품 먼저
        const p = list.find(x => x.match(line));
        if (!p) continue;
        const hit = { slot, part: p, title: line.slice(0, 120), why: reject(slot, p, line, false) };
        if (!found || (found.why && !hit.why && found.title === hit.title)) found = hit;
      }
      if (found) break;
    }
    if (!found) return { none: true };
    const ask = askPrice(text), flags = warnings(text);
    const url = (String(text).match(/https?:\/\/\S+/) || [''])[0];
    const ref = priceOf(found.part, market), r = ask / ref.won;
    return { ...found, price: ask, url, flags, known: { ...ref, price: ref.won }, tag: r ? grade(r, edges(ref.guess)) : '', diff: r ? percent(r) : 0 };
  }

  // ── 검색 주소 ─────────────────────────────────────────────
  // range를 주면 그 가격 안의 매물만, 최신순으로 연다. 당근의 price=최저__최고는 공개된 코드에서 찾은 것이고 직접 열어 보지는 않았다.
  function searchLinks(q, town, range) {
    const e = encodeURIComponent(q), list = v => encodeURIComponent(JSON.stringify([String(v)]));
    return [
      { name: '당근', url: `https://www.daangn.com/kr/buy-sell/?${town ? `in=${encodeURIComponent(town)}&` : ''}search=${e}${range ? `&only_on_sale=true&price=${range.min}__${range.max}` : ''}` },
      { name: '번개장터', url: `https://m.bunjang.co.kr/keywords/${e}${range ? `?sort=${list('latest')}&minPrice=${list(range.min)}&maxPrice=${list(range.max)}` : ''}` },
      { name: '중고나라', url: `https://web.joongna.com/search/${e}${range ? `?sort=RECENT_SORT&minPrice=${range.min}&maxPrice=${range.max}` : ''}` },
    ];
  }
  function townFromUrl(text) {
    try {
      const u = new URL(text.trim());
      const t = /(^|\.)daangn\.com$/.test(u.hostname) && u.searchParams.get('in');
      return t && /^.+-\d+$/.test(t) ? t : '';
    } catch { return ''; }
  }

  root.Core = { priceOf, band, roundSpan, daysOld, isOld, REF, PARTS, SLOTS, PRESETS, MIN_COUNT, part, needed, needWatt, checkBuild, budgetPlan, parseListings, mergeListings, judge, median, dealRange, quickCheck, searchLinks, townFromUrl,
    model, NOT_RYZEN, NOT_INTEL, NOT_CPU, CPU_NAME, askPrice, warnings, grade, percent };
})(typeof window === 'undefined' ? globalThis : window);
