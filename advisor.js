// 할 일에 맞는 사양 추천과 갈아타기 계산.
(function (root) {
  'use strict';
  const C = root.Core, { PARTS, part, priceOf, needWatt } = C;

  // 성능 어림 점수. 그래픽카드는 RTX 3060, CPU는 라이젠 5 3600을 100으로 본 상대값이며 게임마다 차이가 난다.
  // [점수, 그래픽 메모리(GB)] / [점수, 동시 작업 수(스레드)]
  const GPU = {
    g1050ti: [33, 4], g1060: [55, 6], g1650: [48, 4], g1070: [72, 8], g1080: [88, 8], a580: [55, 8], g1660s: [77, 6], g2060: [90, 6], g2060s: [100, 8],
    g3060: [100, 12], g3060ti: [131, 8], g3070: [150, 8], g3080: [190, 10], g4060: [118, 8], g4060ti: [142, 8], g4070: [190, 12], g4070s: [218, 12],
    g4070tis: [258, 16], g4080s: [300, 16], g5070: [225, 12], g5070ti: [290, 16], a6600: [97, 8], a6600xt: [113, 8], a6700xt: [140, 12], a6800xt: [195, 16], a7600: [117, 8], a7800xt: [195, 16],
  };
  const CPU = {
    i6500: [62, 4], i7500: [66, 4], i7700: [82, 8], i8400: [82, 6], i8700: [95, 12], i9400f: [84, 6], r1600: [70, 12], r2600: [82, 12],
    r3600: [100, 12], r5600: [128, 12], r5600x: [130, 12], r5600g: [108, 12], r5700x: [132, 16], r5700x3d: [158, 16], r5800x3d: [168, 16],
    r7500f: [155, 12], r7600: [158, 12], r7800x3d: [205, 16], r9600x: [172, 12], i10400f: [102, 12], i11400f: [112, 12], i12100f: [122, 8],
    i12400f: [135, 12], i12700f: [150, 20], i13400f: [142, 16], i13600k: [172, 20], i14600k: [175, 20],
  };
  const nvidia = g => g.id[0] === 'g';

  const LEVELS = [
    { name: '돌아가기만 하면 돼요', desc: '보통 화면(FHD), 낮은 그래픽' },
    { name: '끊김 없이 쾌적하게', desc: '보통 화면(FHD), 높은 그래픽' },
    { name: '화질도 좋게', desc: '더 선명한 화면(QHD)' },
    { name: '최고로', desc: '4K 화면이나 아주 부드러운 화면' },
  ];
  // 수준 4단계별 필요 점수. ram·ssd는 GB, cores는 스레드, vram은 그래픽 메모리(GB)
  const USES = [
    { id: 'web', group: '일', name: '인터넷·문서·인강', gpu: [0, 0, 0, 0], cpu: [60, 80, 100, 100] },
    { id: 'photo', group: '일', name: '사진 편집·디자인', gpu: [33, 55, 97, 131], cpu: [80, 100, 128, 150], cores: [8, 12, 12, 16], ram: [16, 32, 32, 32] },
    { id: 'video', group: '일', name: '영상 편집·유튜브', gpu: [77, 100, 131, 190], cpu: [100, 125, 130, 150], cores: [12, 12, 16, 16], ram: [16, 32, 32, 32], ssd: [1000, 1000, 2000, 2000], nvidia: true },
    { id: 'cad', group: '일', name: '캐드·3D', gpu: [77, 100, 150, 258], cpu: [100, 125, 130, 170], cores: [12, 12, 16, 16], ram: [16, 32, 32, 32], nvidia: true },
    { id: 'ai', group: '일', name: 'AI 그림 만들기', gpu: [97, 100, 190, 258], cpu: [80, 100, 125, 150], vram: [8, 12, 12, 16], ram: [16, 32, 32, 32], ssd: [1000, 1000, 2000, 2000], nvidia: true },
    { id: 'lol', group: '게임', name: '롤·메이플·FC 온라인', gpu: [33, 77, 97, 150], cpu: [60, 100, 128, 150] },
    { id: 'valo', group: '게임', name: '발로란트·오버워치 2', gpu: [55, 110, 150, 190], cpu: [80, 120, 150, 170] },
    { id: 'pubg', group: '게임', name: '배틀그라운드·로스트아크', gpu: [77, 131, 190, 258], cpu: [90, 125, 150, 170], ram: [16, 16, 32, 32] },
    { id: 'aaa', group: '게임', name: '사이버펑크 같은 최신 대작', gpu: [97, 140, 195, 290], cpu: [100, 125, 150, 170], ram: [16, 16, 32, 32], ssd: [1000, 1000, 1000, 2000] },
    { id: 'stream', group: '게임', name: '게임 방송·녹화', gpu: [77, 110, 150, 190], cpu: [100, 125, 130, 160], cores: [12, 12, 16, 16], ram: [16, 32, 32, 32], ssd: [1000, 1000, 1000, 2000], nvidia: true },
  ];

  function needFor(useIds, level) {
    const need = { gpu: 0, cpu: 60, cores: 4, vram: 0, ram: 16, ssd: 500, nvidia: false };
    for (const u of USES.filter(x => useIds.includes(x.id))) {
      for (const k of ['gpu', 'cpu', 'cores', 'vram', 'ram', 'ssd']) if (u[k]) need[k] = Math.max(need[k], u[k][level]);
      if (u.nvidia) need.nvidia = true;
    }
    return need;
  }

  const gpuOk = (g, need) => g.none ? need.gpu === 0 : GPU[g.id][0] >= need.gpu && GPU[g.id][1] >= need.vram && (!need.nvidia || nvidia(g));
  const cpuOk = (c, need) => CPU[c.id][0] >= need.cpu && CPU[c.id][1] >= need.cores;
  const fits = (c, b) => c.socket === b.socket && !(b.no || []).includes(c.gen);
  const easy = (c, b) => fits(c, b) && !(b.bios || []).includes(c.gen) && !(b.weak && c.w > 150); // BIOS 업데이트 없이 바로 켜지는 조합

  // 가장 싼 것을 고르되, 6% 안쪽 차이로 성능이 10% 이상 좋으면 그쪽을 고른다.
  function bestValue(list, cost, perf) {
    const s = list.map(x => ({ x, c: cost(x), p: perf(x) })).sort((a, b) => a.c - b.c || b.p - a.p);
    let best = s[0];
    for (const i of s) if (i.c <= s[0].c * 1.06 && i.p >= best.p * 1.1) best = i;
    return best && best.x;
  }

  function pickGpu(need, market) {
    if (need.gpu === 0) return part('gpu', 'none');
    return bestValue(PARTS.gpu.filter(g => !g.old && !g.none && gpuOk(g, need)), g => priceOf(g, market).won, g => GPU[g.id][0]);
  }
  const pickPsu = (c, g, market) => PARTS.psu.filter(p => !p.old && p.w >= needWatt(c, g)).sort((a, b) => priceOf(a, market).won - priceOf(b, market).won)[0];
  const coolerFor = c => part('cooler', c.box ? 'stock' : 'tower');

  function recommend(need, market) {
    const won = p => priceOf(p, market).won, g = pickGpu(need, market), sets = [];
    for (const c of PARTS.cpu) {
      if (c.old || !cpuOk(c, need) || (g.none && !c.igpu)) continue;
      for (const b of PARTS.board) if (!b.old && easy(c, b))
        for (const r of PARTS.ram) if (r.type === b.ram && r.gb >= need.ram) sets.push({ c, b, r });
    }
    const s = g && bestValue(sets, x => won(x.c) + won(x.b) + won(x.r) + won(coolerFor(x.c)), x => CPU[x.c.id][0]);
    if (!s) return null;
    const ids = {
      cpu: s.c.id, board: s.b.id, ram: s.r.id, gpu: g.id, psu: pickPsu(s.c, g, market).id, cooler: coolerFor(s.c).id,
      ssd: PARTS.ssd.find(x => x.gb >= need.ssd).id, case: !g.none && GPU[g.id][0] >= 190 ? 'atx' : 'matx',
    };
    return { ids, size: 'mATX', ...total(ids, market) };
  }

  // 부품마다 적당한 가격 범위를 더한다.
  function total(ids, market) {
    const all = Object.keys(PARTS).map(slot => priceOf(part(slot, ids[slot]), market)), add = k => all.reduce((n, p) => n + p[k], 0);
    return { sum: add('won'), low: add('low'), high: add('high') };
  }

  // ── 갈아타기 ──────────────────────────────────────────────
  // own: { cpu, board, ram, gpu, psu } 부품 id. 모르면 빈 값.
  const SELL = 0.9; // 파는 값은 시세보다 10% 낮게 잡는다
  function upgrade(own, need, market) {
    const won = p => priceOf(p, market).won, notes = [];
    const mine = Object.fromEntries(['cpu', 'board', 'ram', 'gpu', 'psu'].map(s => [s, (own[s] && part(s, own[s])) || null]));
    if (mine.cpu && !mine.board) {
      mine.board = PARTS.board.find(b => easy(mine.cpu, b) && (!mine.ram || b.ram === mine.ram.type)) || null;
      if (mine.board) notes.push(`메인보드를 몰라서 ${mine.board.name}라고 보고 계산했습니다. 상자나 보드에 적힌 이름을 확인하세요.`);
    }
    const hasGpu = mine.gpu && !mine.gpu.none;
    const g = mine.gpu && (gpuOk(mine.gpu, need) || need.gpu === 0) ? mine.gpu : pickGpu(need, market);
    if (!g) return null;

    // 지금 부품으로 되는 것은 그대로 둔다. 바꿀 때는 지금보다 나은 것만 본다.
    const cpuStays = mine.cpu && cpuOk(mine.cpu, need) && !(g.none && !mine.cpu.igpu);
    let best = null;
    for (const c of PARTS.cpu) {
      const keepCpu = mine.cpu === c;
      if (cpuStays ? !keepCpu : mine.cpu && CPU[c.id][0] < CPU[mine.cpu.id][0]) continue;
      if (!cpuOk(c, need) || (c.old && !keepCpu) || (g.none && !c.igpu)) continue;
      for (const b of PARTS.board) {
        const keepBoard = mine.board === b;
        if (keepBoard ? !fits(c, b) : b.old || !easy(c, b) || (mine.board && fits(c, mine.board))) continue;
        for (const r of PARTS.ram) {
          const keepRam = mine.ram === r;
          if (r.type !== b.ram || r.gb < need.ram || (r.old && !keepRam)) continue;
          if (!keepRam && mine.ram && mine.ram.type === b.ram && mine.ram.gb >= need.ram) continue;
          const cooler = keepCpu ? null : c.box ? null : part('cooler', 'tower');
          const swap = [[keepCpu, 'cpu', c], [keepBoard, 'board', b], [keepRam, 'ram', r]].filter(x => !x[0]);
          const buy = swap.reduce((n, x) => n + won(x[2]), 0) + (cooler ? won(cooler) : 0);
          const sell = swap.reduce((n, x) => n + (mine[x[1]] ? won(mine[x[1]]) * SELL : 0), 0);
          const score = buy - sell + swap.reduce((n, x) => n + (x[1] === 'board' ? 40000 : 10000), 0) - CPU[c.id][0] * 100; // 덜 뜯는 쪽, 같은 값이면 빠른 쪽
          if (!best || score < best.score) best = { score, c, b, r, cooler };
        }
      }
    }
    if (!best) return null;
    const { c, b, r, cooler } = best, watt = needWatt(c, g);
    let psu = mine.psu;
    if (psu && psu.w < watt) psu = pickPsu(c, g, market);
    if (!mine.psu) notes.push(`파워 용량을 모릅니다. 옆면 라벨에서 ${watt}W 이상인지 꼭 확인하세요. 모자라면 파워도 바꿔야 합니다.`);

    const change = (slot, from, to) => {
      const b = priceOf(to, market), s = priceOf(from, market), sold = n => Math.round(n * SELL / 1000) * 1000;
      return { slot, from, to, buy: b.won, buyLow: b.low, buyHigh: b.high, sell: sold(s.won), sellLow: sold(s.low), sellHigh: sold(s.high) };
    };
    const to = { cpu: c, board: b, ram: r, gpu: g, psu }, changes = [], keep = [];
    for (const slot of Object.keys(to)) {
      if (!to[slot] || to[slot] === mine[slot]) { if (to[slot] && !to[slot].none) keep.push({ slot, part: to[slot] }); continue; }
      const from = mine[slot] && !mine[slot].none ? mine[slot] : null;
      changes.push(change(slot, from, to[slot]));
    }
    if (cooler) changes.push(change('cooler', null, cooler));
    if (c !== mine.cpu && b === mine.board && (b.bios || []).includes(c.gen)) notes.push('CPU를 바꾸기 전에, 지금 CPU가 꽂힌 상태에서 메인보드 BIOS를 먼저 업데이트하세요.');
    if (hasGpu && g !== mine.gpu) notes.push('새 그래픽카드가 지금 케이스에 들어가는지 길이를 재 보세요.');
    const sum = Object.fromEntries(['buy', 'buyLow', 'buyHigh', 'sell', 'sellLow', 'sellHigh'].map(k => [k, changes.reduce((n, x) => n + x[k], 0)]));
    return { changes, keep, notes, ...sum, net: sum.buy - sum.sell, low: sum.buyLow - sum.sellHigh, high: sum.buyHigh - sum.sellLow, watt }; // 싸게 사고 비싸게 팔 때 ~ 비싸게 사고 싸게 팔 때
  }

  // 윈도우 '시스템 정보' 글에서 부품을 알아낸다.
  function detectSpec(text) {
    const out = {};
    for (const line of String(text || '').split(/\r?\n/)) {
      for (const slot of ['cpu', 'gpu', 'board', 'psu']) if (!out[slot]) {
        const p = PARTS[slot].find(x => !x.none && x.match(line));
        if (p) out[slot] = p.id;
      }
      const gb = /(ram|메모리|memory)/i.test(line) && !/그래픽|video|display/i.test(line) && line.match(/(\d{1,3})(?:[.,]\d+)?\s*(gb|기가)/i);
      if (gb && !out.gb) out.gb = +gb[1];
      const type = line.match(/ddr\s*([45])/i);
      if (type && !out.type && !/gddr/i.test(line)) out.type = `DDR${type[1]}`;
    }
    if (out.gb) {
      const c = out.cpu && part('cpu', out.cpu), type = out.type || (c && c.socket === 'AM5' ? 'DDR5' : 'DDR4');
      const size = out.gb >= 30 ? 32 : out.gb >= 15 ? 16 : 8, r = PARTS.ram.find(x => x.type === type && x.gb === size);
      if (r) out.ram = r.id;
    }
    delete out.gb; delete out.type;
    return out;
  }

  const PLAIN = {
    cpu: '컴퓨터의 두뇌입니다.', board: '모든 부품을 꽂는 판입니다.', ram: '여러 프로그램을 펼쳐 놓는 책상입니다.', gpu: '게임과 영상 화면을 그립니다.',
    ssd: '파일과 게임을 담는 창고입니다.', psu: '부품에 전기를 나눠 줍니다.', case: '부품을 담는 상자입니다.', cooler: 'CPU의 열을 식힙니다.',
  };

  Object.assign(C, { USES, LEVELS, PLAIN, needFor, recommend, upgrade, detectSpec, total, perf: { GPU, CPU } });
})(typeof window === 'undefined' ? globalThis : window);
