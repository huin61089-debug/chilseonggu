// 본체 통매물 비교: 글에서 부품을 읽어 하나씩 살 때의 값과 견준다.
(function (root) {
  'use strict';
  const C = root.Core, { PARTS, part, priceOf, model } = C;

  // ── 새 견적에는 권하지 않지만 본체 글에 자주 나오는 부품 ─────────
  // man: 중고 매입가를 보고 비슷한 제품의 비율로 어림한 값(만 원)
  const intel = (num, name, socket, man, w, suf = ['', 'k', 'f', 'kf']) => ({ id: `x${num}`, name, socket, man, w, igpu: true, match: model(num, suf, C.NOT_INTEL) });
  const ryzen = (num, suf, name, socket, man, w, igpu) => ({ id: `x${num}${suf[0]}`, name, socket, man, w, igpu, match: model(num, suf, C.NOT_RYZEN) });
  const CPUS = [
    intel('6700', '코어 i7-6700', 'LGA1151', 4, 80), intel('7400', '코어 i5-7400', 'LGA1151', 1.8, 65, ['']), intel('7600', '코어 i5-7600', 'LGA1151', 2.6, 91, ['', 'k']),
    intel('8100', '코어 i3-8100', 'LGA1151v2', 1.5, 65), intel('8500', '코어 i5-8500', 'LGA1151v2', 5, 90, ['']), intel('8600', '코어 i5-8600', 'LGA1151v2', 5.5, 95, ['', 'k']),
    intel('9100', '코어 i3-9100', 'LGA1151v2', 2, 65), intel('9500', '코어 i5-9500', 'LGA1151v2', 6.5, 90, ['']), intel('9600', '코어 i5-9600K', 'LGA1151v2', 5.7, 95, ['k', 'kf']),
    intel('9700', '코어 i7-9700', 'LGA1151v2', 11, 110), intel('9900', '코어 i9-9900K', 'LGA1151v2', 19, 140, ['', 'k', 'kf', 'ks']),
    intel('10100', '코어 i3-10100', 'LGA1200', 4.5, 90), intel('10105', '코어 i3-10105', 'LGA1200', 4.5, 90), intel('10500', '코어 i5-10500', 'LGA1200', 12.5, 134), intel('10600', '코어 i5-10600', 'LGA1200', 11, 150),
    intel('10700', '코어 i7-10700', 'LGA1200', 17, 200), intel('10900', '코어 i9-10900', 'LGA1200', 28, 224),
    intel('11500', '코어 i5-11500', 'LGA1200', 12.5, 154), intel('11600', '코어 i5-11600', 'LGA1200', 12, 182), intel('11700', '코어 i7-11700', 'LGA1200', 17, 224), intel('11900', '코어 i9-11900', 'LGA1200', 25, 224),
    intel('12500', '코어 i5-12500', 'LGA1700', 17.5, 117), intel('12600', '코어 i5-12600K', 'LGA1700', 15, 150), intel('12900', '코어 i9-12900K', 'LGA1700', 36, 241),
    intel('13100', '코어 i3-13100', 'LGA1700', 8, 89), intel('13500', '코어 i5-13500', 'LGA1700', 22, 154), intel('13700', '코어 i7-13700', 'LGA1700', 30, 219), intel('13900', '코어 i9-13900K', 'LGA1700', 37, 253),
    intel('14100', '코어 i3-14100', 'LGA1700', 8.5, 89), intel('14400', '코어 i5-14400F', 'LGA1700', 15, 148), intel('14500', '코어 i5-14500', 'LGA1700', 25, 154), intel('14700', '코어 i7-14700K', 'LGA1700', 33, 253), intel('14900', '코어 i9-14900K', 'LGA1700', 42, 253),
    ryzen('1700', ['', 'x'], '라이젠 7 1700', 'AM4', 2.5, 88), ryzen('2700', ['', 'x'], '라이젠 7 2700', 'AM4', 6, 120), ryzen('2400', ['g'], '라이젠 5 2400G', 'AM4', 3, 88, true), ryzen('3200', ['g'], '라이젠 3 3200G', 'AM4', 3.5, 88, true), ryzen('3400', ['g'], '라이젠 5 3400G', 'AM4', 5.5, 88, true),
    ryzen('3500', ['', 'x'], '라이젠 5 3500X', 'AM4', 4, 88), ryzen('3600', ['x', 'xt'], '라이젠 5 3600X', 'AM4', 7, 120), ryzen('3700', ['x'], '라이젠 7 3700X', 'AM4', 11.5, 88), ryzen('3800', ['x', 'xt'], '라이젠 7 3800X', 'AM4', 12, 142), ryzen('3900', ['x', 'xt'], '라이젠 9 3900X', 'AM4', 13, 142),
    ryzen('4500', [''], '라이젠 5 4500', 'AM4', 5.5, 88), ryzen('4650', ['g'], '라이젠 5 4650G', 'AM4', 11.5, 88, true), ryzen('5500', [''], '라이젠 5 5500', 'AM4', 8, 88), ryzen('5500', ['g', 'gt'], '라이젠 5 5500GT', 'AM4', 9, 88, true), ryzen('5700', ['g'], '라이젠 7 5700G', 'AM4', 17, 88, true), ryzen('5700', [''], '라이젠 7 5700', 'AM4', 15, 88),
    ryzen('5800', ['x', 'xt', ''], '라이젠 7 5800X', 'AM4', 20, 142), ryzen('5900', ['x', ''], '라이젠 9 5900X', 'AM4', 25, 142), ryzen('5950', ['x'], '라이젠 9 5950X', 'AM4', 30, 142),
    ryzen('7400', ['f'], '라이젠 5 7400F', 'AM5', 9, 88), ryzen('7600', ['x'], '라이젠 5 7600X', 'AM5', 17.5, 142, true), ryzen('7700', [''], '라이젠 7 7700', 'AM5', 18, 88, true), ryzen('7700', ['x'], '라이젠 7 7700X', 'AM5', 21, 142, true), ryzen('7900', ['x', ''], '라이젠 9 7900X', 'AM5', 28, 230, true), ryzen('7950', ['x'], '라이젠 9 7950X', 'AM5', 34, 230, true), ryzen('7950', ['x3d'], '라이젠 9 7950X3D', 'AM5', 43, 162, true),
    ryzen('8400', ['f'], '라이젠 5 8400F', 'AM5', 8.5, 88), ryzen('8500', ['g'], '라이젠 5 8500G', 'AM5', 10, 88, true), ryzen('8600', ['g'], '라이젠 5 8600G', 'AM5', 14, 88, true), ryzen('8700', ['g'], '라이젠 7 8700G', 'AM5', 23, 88, true), ryzen('8700', ['f'], '라이젠 7 8700F', 'AM5', 15, 88),
    ryzen('9500', ['f'], '라이젠 5 9500F', 'AM5', 14, 88), ryzen('9600', [''], '라이젠 5 9600', 'AM5', 18, 88, true), ryzen('9700', ['x'], '라이젠 7 9700X', 'AM5', 26, 88, true), ryzen('9800', ['x3d'], '라이젠 7 9800X3D', 'AM5', 47, 162, true), ryzen('9900', ['x'], '라이젠 9 9900X', 'AM5', 38, 162, true), ryzen('9950', ['x', 'x3d'], '라이젠 9 9950X', 'AM5', 58, 230, true),
  ];
  const nv = (num, suf, name, man, vram, w) => ({ id: `x${num}${suf[0]}`, name, man, vram, w, psu: 0, match: model(num, suf) });
  const amd = (num, suf, name, man, vram, w) => ({ id: `a${num}${suf[0]}`, name, man, vram, w, psu: 0, match: model(num, suf, C.NOT_CPU) });
  const GPUS = [
    nv('1050', [''], 'GTX 1050', 5.4, 2, 75), nv('1070', ['ti'], 'GTX 1070 Ti', 13, 8, 180), nv('1080', ['ti'], 'GTX 1080 Ti', 18.5, 11, 250), nv('1660', [''], 'GTX 1660', 13.5, 6, 120), nv('1660', ['ti'], 'GTX 1660 Ti', 15, 6, 120),
    nv('2070', [''], 'RTX 2070', 24, 8, 175), nv('2070', ['super'], 'RTX 2070 Super', 26, 8, 215), nv('2080', [''], 'RTX 2080', 27, 8, 215), nv('2080', ['super'], 'RTX 2080 Super', 28.5, 8, 250), nv('2080', ['ti'], 'RTX 2080 Ti', 32, 11, 250),
    nv('3050', [''], 'RTX 3050', 17, 8, 130), nv('3070', ['ti'], 'RTX 3070 Ti', 39, 8, 290), nv('3080', ['ti'], 'RTX 3080 Ti', 52, 12, 350), nv('3090', [''], 'RTX 3090', 105, 24, 350), nv('3090', ['ti'], 'RTX 3090 Ti', 115, 24, 450),
    nv('4070', ['ti'], 'RTX 4070 Ti', 92, 12, 285), nv('4080', [''], 'RTX 4080', 140, 16, 320), nv('4090', [''], 'RTX 4090', 360, 24, 450),
    nv('5050', [''], 'RTX 5050', 29, 8, 130), nv('5060', [''], 'RTX 5060', 44, 8, 145), nv('5060', ['ti'], 'RTX 5060 Ti', 57, 16, 180), nv('5080', [''], 'RTX 5080', 200, 16, 360), nv('5090', [''], 'RTX 5090', 650, 32, 575),
    { id: 'a570', name: 'RX 570', man: 5, vram: 8, w: 150, psu: 0, match: t => /rx\s*-?570(?!\d)/i.test(t) }, { id: 'a580rx', name: 'RX 580', man: 9, vram: 8, w: 185, psu: 0, match: t => /rx\s*-?580(?!\d)/i.test(t) },
    amd('5500', ['xt'], 'RX 5500 XT', 7, 8, 130), amd('5600', ['xt'], 'RX 5600 XT', 10, 6, 150), amd('5700', ['xt'], 'RX 5700 XT', 17, 8, 225), amd('6500', ['xt'], 'RX 6500 XT', 8, 4, 107), amd('6650', ['xt'], 'RX 6650 XT', 24, 8, 180), amd('6750', ['xt'], 'RX 6750 XT', 30, 12, 250),
    amd('6800', [''], 'RX 6800', 38, 16, 250), amd('6900', ['xt'], 'RX 6900 XT', 48, 16, 300), amd('6950', ['xt'], 'RX 6950 XT', 55, 16, 335), amd('7600', ['xt'], 'RX 7600 XT', 35, 16, 190), amd('7700', ['xt'], 'RX 7700 XT', 47, 12, 245),
    amd('7900', ['gre'], 'RX 7900 GRE', 72, 16, 260), amd('7900', ['xt'], 'RX 7900 XT', 80, 20, 315), amd('7900', ['xtx'], 'RX 7900 XTX', 110, 24, 355), amd('9060', ['xt'], 'RX 9060 XT', 48, 16, 160), amd('9070', [''], 'RX 9070', 78, 16, 220), amd('9070', ['xt'], 'RX 9070 XT', 100, 16, 304),
  ];
  const VRAM = { g1050ti: 4, g1060: 6, g1650: 4, g1070: 8, g1080: 8, a580: 8, g1660s: 6, g2060: 6, g2060s: 8, g3060: 12, g3060ti: 8, g3070: 8, g3080: 10, g4060: 8, g4060ti: 8, g4070: 12, g4070s: 12, g4070tis: 16, g4080s: 16, g5070: 12, g5070ti: 16, a6600: 8, a6600xt: 8, a6700xt: 12, a6800xt: 16, a7600: 8, a7800xt: 16 };

  const WORD = /본체|데스크탑|데스크톱|컴퓨터|완본체|풀\s*(셋|세트)|조립\s*(pc|피씨)|게이밍\s*(pc|피씨)|(?<![a-z])pc(?![a-z\d])/i;
  const LAPTOP = /노트북|랩탑|맥북|laptop|그램\s*\d{2}/i;
  const findIn = (lists, text) => { for (const line of text.split('\n')) for (const p of lists) if (!p.none && p.match(line)) return p; return null; };

  // ── 글에서 용량 읽기: 램, SSD, 하드디스크, 그래픽카드 메모리를 구분한다 ──
  function capacities(text, gpu) {
    const vram = gpu && (gpu.vram || VRAM[gpu.id]);
    let ram = null, hdd = false; const ssd = {};
    const unit = text.replace(/gddr\s*\d?x?/gi, '그래픽 ')
      .replace(/((?:ssd|nvme|hdd|하드|램|메모리|ram)\s*:?\s*)(8|16|32|64|120|128|240|250|256|480|500|512)(?!\s*(?:[\dgt기테]|[x*×]\s*\d))/gi, '$1$2GB'); // 단위를 빼먹은 글
    for (const line of unit.split('\n')) {
      const here = {};
      for (const m of line.matchAll(/(\d{1,4})\s*(tb|테라|t(?![a-z])|gb|기가(?!바이트\s*(?:rtx|gtx|rx|[a-z]\d))|g(?![a-z]))/gi)) {
        const before = line.slice(Math.max(0, m.index - 12), m.index), after = line.slice(m.index + m[0].length, m.index + m[0].length + 9);
        const gb = +m[1] * (/^(t|테)/i.test(m[2]) ? 1000 : 1);
        if (/(hdd|하드)[^,/+]*$/i.test(before) || /^\s*(sata\s*)?(hdd|하드)/i.test(after)) { hdd = true; continue; }
        if (gb >= 120) { const size = [120, 250, 500, 1000, 2000, 4000].find(x => gb <= x * 1.1) || 4000; here[size] = (here[size] || 0) + 1; continue; }
        const k = +((after.match(/^\s*[x*×]\s*([1248])(?!\d)/i) || after.match(/^\s*([24])\s*(개|장|ea)/i) || before.match(/(?<!\d)([1248])\s*[x*×]\s*$/i) || [0, 1])[1]);
        const total = gb * k;
        if (![8, 16, 24, 32, 48, 64, 128].includes(total)) continue;
        const named = /(램|메모리|ram|ddr\s*\d?)[^,/+]*$/i.test(before) || /^\s*\)?\s*(램|메모리|ram|ddr)/i.test(after);
        const onCard = !named && gb === vram && /(그래픽|vga|vram|\d{3,4}\s*(ti|super|xt|s)?)[\s(]*$/i.test(before);
        const score = named ? 3 : onCard ? 0 : 1;
        if (score && (!ram || score > ram.score)) ram = { gb: total, score };
      }
      for (const [s, n] of Object.entries(here)) ssd[s] = Math.max(ssd[s] || 0, n); // 제목과 본문에 같은 용량이 또 나오면 한 번만 센다
    }
    return { ram: ram && ram.gb, ssd: Object.entries(ssd).flatMap(([s, n]) => Array(n).fill(+s)), hdd };
  }

  function isPC(text, cpu, gpu) {
    const title = text.split('\n').find(l => l.trim() && !/^https?:/.test(l.trim())) || '';
    const has = (lists, t) => !!findIn(lists, t), inTitle = [has(CPU_ALL, title), has(GPU_ALL, title)];
    if (WORD.test(title)) return !!(cpu || gpu || C.CPU_NAME.test(text));
    if (inTitle[0] && inTitle[1]) return true;
    if (inTitle[0] || inTitle[1]) return false;
    return !!(cpu && gpu) || (!!cpu && WORD.test(text));
  }
  const CPU_ALL = [...PARTS.cpu, ...CPUS], GPU_ALL = [...PARTS.gpu.filter(g => g.id !== 'a580'), ...GPUS, ...PARTS.gpu.filter(g => g.id === 'a580')];
  const SSD_MAN = { 120: 1.8, 250: 4.5, 4000: 55 }, SSD_ID = { 500: 's500', 1000: 's1000', 2000: 's2000' };

  // 본체 글이 아니면 null. 노트북은 비교하지 않는다.
  function checkPC(raw, market) {
    const text = String(raw || '').replace(/\r/g, '').trim();
    if (!text) return null;
    const cpu = findIn(CPU_ALL, text), gpu = findIn(GPU_ALL, text);
    if (!isPC(text, cpu, gpu)) return null;
    const price = C.askPrice(text), flags = C.warnings(text), url = (text.match(/https?:\/\/\S+/) || [''])[0];
    if (LAPTOP.test(text.split('\n')[0])) return { pc: true, laptop: true, price, flags, url };
    if (!cpu) return { pc: true, noCpu: true, name: (text.match(C.CPU_NAME) || [''])[0], price, flags, url };

    const rows = [], notes = [], cap = capacities(text, gpu);
    const add = (slot, name, { won, low, high, date }, given) => rows.push({ slot, name, won, low, high, date, given });
    const ref = p => priceOf(p, market), won = p => ref(p).won;
    add('cpu', cpu.name, ref(cpu), true);
    if (gpu) add('gpu', gpu.name, ref(gpu), true);
    else if (!cpu.igpu) notes.push('그래픽카드 이름을 찾지 못했습니다. 판매자에게 물어보세요.');

    const said = findIn(PARTS.board, text), socket = PARTS.board.filter(b => b.socket === cpu.socket), modern = socket.filter(b => !b.old && !(b.no || []).includes(cpu.gen)), fits = modern.length ? modern : socket;
    const type = (text.replace(/gddr/gi, '').match(/ddr\s*-?([45])/i) || [])[1];
    const board = (said && said.socket === cpu.socket && said) || fits.filter(b => !type || b.ram === `DDR${type}`).sort((a, b) => won(a) - won(b))[0] || fits[0];
    if (board) add('board', board === said ? board.name : `${board.chip} 이상`, ref(board), board === said);

    const kind = type ? `DDR${type}` : board ? board.ram : 'DDR4', gb = cap.ram || 16;
    const ram = g => PARTS.ram.find(x => x.type === kind && x.gb === g), base = gb < 16 ? 16 : 32; // 목록에 없는 용량은 가까운 용량 값으로 짐작한다
    add('ram', `${kind} ${gb}GB`, ram(gb) ? ref(ram(gb)) : { ...C.band(Math.round(won(ram(base)) * gb / base), true), date: ref(ram(base)).date }, !!cap.ram);

    const disks = cap.ssd.length ? cap.ssd : cap.hdd ? [] : [500];
    disks.forEach(s => add('ssd', `SSD ${s >= 1000 ? `${s / 1000}TB` : `${s}GB`}`, SSD_ID[s] ? ref(part('ssd', SSD_ID[s])) : { ...C.band(SSD_MAN[s] * 10000, true), date: C.REF.date }, cap.ssd.length > 0));
    const watt = C.needWatt(cpu, gpu || { w: 0, psu: 0 }), psuSaid = findIn(PARTS.psu, text), psu = psuSaid || PARTS.psu.find(p => p.w >= watt) || PARTS.psu[PARTS.psu.length - 1];
    add('psu', psuSaid ? psu.name : `${psu.w}W 파워`, ref(psu), !!psuSaid);
    add('case', '케이스', ref(part('case', 'matx')), false);

    if (psuSaid && psuSaid.w < watt) notes.push(`파워가 ${psuSaid.w}W라 조금 모자랄 수 있습니다. 이 사양에는 ${watt}W를 권합니다.`);
    if (cap.hdd) notes.push('하드디스크 값은 넣지 않았습니다.');
    if (/모니터|키보드|마우스/.test(text)) notes.push('모니터, 키보드, 마우스 값은 넣지 않았습니다.');
    const all = k => rows.reduce((n, r) => n + r[k], 0), sum = all('won'), low = all('low'), high = all('high'), r = price / sum;
    const ids = PARTS.cpu.includes(cpu) && !cpu.old && (!gpu || (PARTS.gpu.includes(gpu) && !gpu.old)) && board && !board.old
      ? { cpu: cpu.id, board: board.id, ram: `${kind.toLowerCase()}-${gb >= 32 ? 32 : 16}`, gpu: gpu ? gpu.id : 'none', ssd: disks.some(s => s >= 2000) ? 's2000' : disks.some(s => s >= 1000) ? 's1000' : 's500', psu: psu.w >= watt ? psu.id : PARTS.psu.find(p => p.w >= watt).id, case: 'atx', cooler: cpu.box ? 'stock' : 'tower' } : null;
    return { pc: true, price, rows, sum, low, high, notes, flags, url, ids, guessed: rows.filter(x => !x.given && x.slot !== 'case').length, tag: price ? C.grade(r, [low / sum, high / sum]) : '', diff: price ? C.percent(r) : 0, gap: sum - price };
  }

  // ── 사기 조회 ─────────────────────────────────────────────
  // 번호는 주소에 넣지 않는다. 복사만 해 두고 조회 화면을 연다(더치트는 바깥에서 바로 조회하는 길이 제휴 API뿐이다).
  const FRAUD = [
    { name: '더치트', desc: '계좌번호, 전화번호로 피해 사례를 찾습니다.', url: 'https://thecheat.co.kr/rb/?mod=_search' },
    { name: '경찰청', desc: '최근 3개월 안에 3번 이상 신고된 번호인지 알려 줍니다.', url: 'https://www.police.go.kr/www/security/cyber/cyber04.jsp' },
    { name: '중고나라', desc: '최근 3개월 동안 중고나라와 경찰 신고 시스템에 오른 기록을 봅니다.', url: 'https://web.joongna.com/fraud' },
    { name: '피싱안심SOS', desc: '보이스피싱에 쓰인 전화번호인지 봅니다.', url: 'https://www.counterscam112.go.kr/' },
  ];
  const REPORT = { name: '사이버범죄 신고시스템', url: 'https://ecrm.police.go.kr/minwon/main' };
  const BANK = /은행|농협|수협|신협|새마을|우체국|국민|신한|우리|하나|기업|카카오뱅크|케이뱅크|토스뱅크|카뱅|케뱅|토뱅|계좌|kb|nh|ibk|sc제일/i;
  function findNumbers(text) {
    const out = [], push = (kind, raw) => { const n = raw.replace(/\D/g, ''); if (!out.some(x => x.number === n)) out.push({ kind, number: n, shown: raw.trim() }); };
    const lines = String(text || '').replace(/https?:\/\/\S+/g, ' ').split('\n'), whole = lines.join('').trim();
    for (const line of lines) for (const m of line.matchAll(/(?<![\d,])\d(?:[ -]?\d){8,15}(?![\d,]|\s*원)/g)) {
      const n = m[0].replace(/\D/g, '');
      if (/^01[016789]\d{7,8}$/.test(n) || /^0\d{8,10}$/.test(n) && /-/.test(m[0]) && !BANK.test(line)) push('전화번호', m[0]);
      else if (n.length >= 10 && n.length <= 16 && (BANK.test(line) || whole === m[0].trim())) push('계좌번호', m[0]);
    }
    return out;
  }

  Object.assign(C, { checkPC, capacities, FRAUD, REPORT, findNumbers, EXTRA: { CPUS, GPUS } });
})(typeof window === 'undefined' ? globalThis : window);
