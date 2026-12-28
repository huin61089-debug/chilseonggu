// 화면. 계산은 core.js(호환·매물 판정)와 advisor.js(추천·갈아타기)가 한다.
(function () {
  'use strict';
  const C = window.Core, $ = id => document.getElementById(id), $$ = q => [...document.querySelectorAll(q)];
  const KEY = 'ilgopal-v1'; // 예전 이름. 바꾸면 저장된 찜이 사라진다.
  const wide = matchMedia('(min-width: 900px) and (min-height: 481px)');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
  const won = n => Math.abs(n) >= 10000 ? `${(Math.round(n / 1000) / 10).toLocaleString('ko-KR')}만\u00a0원` : `${n.toLocaleString('ko-KR')}원`;
  const span = (low, high) => { const [a, b] = C.roundSpan(low, high); return a === b ? won(b) : `${a < 10000 ? won(a) : won(a).replace(/\u00a0원$/, '')}\u2060~\u2060${won(b)}`; }; // \u2060은 물결표에서 줄이 갈라지지 않게 한다
  const slotOf = id => C.SLOTS.find(s => s.id === id);
  const partOf = slot => C.part(slot, S.ids[slot]);
  const price = p => C.priceOf(p, S.market);

  const fresh = id => ({ preset: id, budget: 800000, ids: { ...C.PRESETS.find(p => p.id === id).parts }, size: 'mATX', got: {}, market: {}, checks: {}, town: '', uses: [], level: 1, own: {}, goods: { q: '', cat: '', max: 0, page: '', list: [], price: {} } });
  let S = load(), view = '', group = '', arrive = false, openSlot = null, pasted = '', results = null, pool = [], goodsPool = [], popped = '', cameFromList = false;

  function load() {
    try {
      const s = { ...fresh('fhd'), ...JSON.parse(localStorage.getItem(KEY)) };
      const kind = x => { if (x.cat && !C.goodsOf(x.cat).id) x.cat = C.guessGoods(x.q); }; // 예전 종류 이름을 새 이름으로 바꾼다
      kind(s.goods); s.goods.list.forEach(kind);
      if (C.SLOTS.every(x => C.part(x.id, s.ids[x.id]))) return s;
    } catch { /* 저장된 것이 없거나 깨졌으면 새로 시작 */ }
    return fresh('fhd');
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('이 브라우저에는 저장할 수 없습니다.'); } }
  let timer;
  function toast(text) { $('toast').textContent = text; $('toast').classList.add('on'); clearTimeout(timer); timer = setTimeout(() => $('toast').classList.remove('on'), 2600); }

  // ── 구슬: 유리(찾는 중) → 흐린 호박(찜) → 빛나는 호박(샀음). 별 개수가 부품 번호다 ──
  const ring = (n, r) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [20 + r * Math.cos(a), 20 + r * Math.sin(a)]; });
  const STARS = [null, [[[20, 20]], 9.5], [[[14.3, 15], [25.7, 25]], 6.6], [ring(3, 8), 6], [[[14, 14], [26, 14], [14, 26], [26, 26]], 5.4], [ring(5, 9.4), 4.8], [ring(6, 10), 4.4], [[[20, 20], ...ring(6, 10.4)], 4.2]];
  const star = (x, y, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.42 : r; return `${(x + d * Math.cos(a)).toFixed(2)},${(y + d * Math.sin(a)).toFixed(2)}`; }).join(' ');
  // 유리알: 바탕 → 속으로 모인 빛 → 무늬 → 가장자리 그늘과 테 → 위쪽 반사와 반짝임
  const disc = (fill, opacity = 1) => `<circle cx="20" cy="20" r="19" fill="url(#${fill})" opacity="${opacity}"/>`;
  const glass = (base, inside, light = 1) => `<svg class="orb" viewBox="0 0 40 40" aria-hidden="true">${base}
      <ellipse cx="23.4" cy="30.6" rx="12.5" ry="7.2" transform="rotate(-24 23.4 30.6)" fill="url(#o-light)" opacity="${light}"/>${inside}${disc('o-deep', light === 1 ? 1 : 0.2)}
      <circle cx="20" cy="20" r="18.4" fill="none" stroke="url(#o-edge)" stroke-width=".9"/>
      <ellipse cx="17.6" cy="9.4" rx="12" ry="7" transform="rotate(-14 17.6 9.4)" fill="url(#o-shine)"/>
      <ellipse cx="10.9" cy="9.7" rx="4.3" ry="2.3" transform="rotate(-42 10.9 9.7)" fill="url(#o-spark)"/><circle cx="6.9" cy="15" r="1.1" fill="url(#o-spark)"/></svg>`;
  // 빛이 훑고 지나가는 구슬. 큰 구슬에만 쓴다
  const gem = svg => `<i class="gem">${svg}<i class="glint"></i></i>`;
  function orbSvg(n, state) {
    const lit = state !== 'empty', ink = lit ? 'url(#o-star)' : '#e3ebf8';
    const marks = STARS[n] ? STARS[n][0].map(([x, y]) => `<polygon points="${star(x, y, STARS[n][1])}"/>`).join('') : '<path d="M20 12v16M12 20h16" stroke-width="3.4" stroke-linecap="round" stroke="currentColor"/>';
    return glass(`${state === 'full' ? '' : disc('o-glass')}${lit ? disc('o-body', state === 'pick' ? 0.66 : 1) : ''}`, `<g fill="#6b1a00" color="#6b1a00" opacity="${lit ? 0.3 : 0}" transform="translate(.5 .8)">${marks}</g><g fill="${ink}" color="${ink}" opacity="${lit ? 0.96 : 0.8}">${marks}</g>`, lit ? 1 : 0.6);
  }
  const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true">${C.ICON[id]}</svg>`;
  const iconOrb = id => glass(disc('o-body'), `<g transform="translate(8.6 9.2) scale(.95)" fill="none" stroke="#8f0f0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${C.ICON[id]}</g>`);
  const numberOf = slot => C.SLOTS.findIndex(s => s.id === slot) + 1;
  const stateOf = slot => partOf(slot).none ? 'full' : !S.got[slot] ? 'empty' : S.got[slot].bought ? 'full' : 'pick';
  const orb = slot => orbSvg(numberOf(slot), stateOf(slot));

  // ── 맨 위 하늘 ────────────────────────────────────────────
  const HEAD = {
    home: ['중고, 무엇을 찾으세요?', '구슬을 고르거나 이름을 적으면 당근, 번개장터, 중고나라 검색을 열어 드립니다.', 4],
    pc: ['컴퓨터', 'PC를 맞추거나, 부품과 노트북을 찾습니다.', 1],
    it: ['IT기기', '종류를 고르거나 이름을 적으세요.', 2],
    elec: ['가전', '종류를 고르거나 이름을 적으세요.', 3],
    life: ['생활', '종류를 고르거나 이름을 적으세요.', 4],
    safe: ['판매자 사기 조회', '돈을 보내기 전에 피해 신고가 있는지 확인하세요.', 7],
    ask: ['무엇을 할지만 고르세요', '컴퓨터를 몰라도 됩니다. 필요한 사양과 중고로 살 때 드는 돈을 알려 드립니다.', 5],
    swap: ['지금 PC에서 얼마면 될까?', '바꿔야 할 부품만 골라, 쓰던 부품을 판 값까지 빼고 계산합니다.', 2],
    deal: ['꿀매물을 찾아봅시다', '시세보다 싼 매물만 골라 열고, 마음에 드는 글이 살 만한지 확인합니다.', 6],
    find: ['무엇이든 찾기', '카테고리에 없는 물건도 이름만 적으면 됩니다.', 5],
  };
  function renderSky() {
    const sky = $('sky'), balls = view === 'build', head = HEAD[view === 'find' ? group || 'find' : view];
    sky.className = `sky ${balls ? 'balls' : 'plain'} ${view === 'home' ? 'front' : ''}`; $('h-form').hidden = $('h-groups').hidden = view !== 'home';
    $('orbs').hidden = !balls; $('art').hidden = balls;
    if (!balls) { [$('headline').textContent, $('subline').textContent] = head; $('art').innerHTML = gem(orbSvg(head[2], 'full')); return; }
    const main = C.SLOTS.filter(s => !s.extra), have = main.filter(s => stateOf(s.id) !== 'empty').length, all = main.every(s => stateOf(s.id) === 'full'), plan = C.budgetPlan(S.budget, S.ids, S.got, S.market);
    $('headline').textContent = all ? '칠성구를 모두 모았습니다' : have === 7 ? '구슬 7개를 모두 찾았습니다' : have ? `구슬 7개 중 ${have}개를 찾았습니다` : '구슬 7개를 모으면 PC가 완성됩니다';
    $('subline').textContent = plan.left < 0 ? `고른 매물이 예산보다 ${won(-plan.left)} 많습니다.`
      : !plan.need ? `모두 ${won(plan.spent)}입니다. 예산에서 ${won(plan.left)} 남았습니다.`
        : plan.needLow - plan.left >= 10000 ? `남은 부품이 약 ${span(plan.needLow, plan.needHigh)}이라, 남은 예산 ${won(plan.left)}으로는 ${span(plan.needLow - plan.left, plan.needHigh - plan.left)}쯤 모자랍니다.`
          : plan.needHigh > plan.left ? `남은 부품이 약 ${span(plan.needLow, plan.needHigh)}이라, 남은 예산 ${won(plan.left)}으로는 조금 모자랄 수 있습니다.`
            : `남은 부품은 약 ${span(plan.needLow, plan.needHigh)}, 남은 예산은 ${won(plan.left)}입니다.`;
    const lift = [16, 7, 2, 0, 2, 7, 16];
    $('orbs').innerHTML = main.map((s, i) => { const st = stateOf(s.id); return `<button type="button" class="ball ${st} ${popped === s.id ? 'pop' : ''}" style="--y:${lift[i]}px; --n:${i}" data-open="${s.id}" aria-label="${s.label}, ${{ empty: '찾는 중', pick: '찜', full: '모음' }[st]}">${st === 'full' ? gem(orb(s.id)) : orb(s.id)}<span>${s.short}</span></button>`; }).join('');
    popped = '';
    sky.classList.toggle('done', all);
  }

  // ── 할 일과 수준 고르기 (추천받기·갈아타기 공용) ─────────────
  function buildNeeds() {
    $$('[data-needs]').forEach((box, n) => {
      const chips = g => C.USES.filter(u => u.group === g).map(u => `<button type="button" data-use="${u.id}">${u.name}</button>`).join('');
      box.innerHTML = `<section class="step"><h2>무엇을 하실 건가요?</h2><p class="note">여러 개를 골라도 됩니다.</p>
          <p class="kind">게임</p><div class="chips">${chips('게임')}</div><p class="kind">일</p><div class="chips">${chips('일')}</div></section>
        <section class="step"><h2>어느 정도면 좋을까요?</h2>${C.LEVELS.map((l, i) => `<label class="choice"><input type="radio" name="level-${n}" data-level="${i}"><span><b>${l.name}</b><small>${l.desc}</small></span></label>`).join('')}</section>`;
    });
  }
  function syncNeeds() {
    $$('[data-use]').forEach(b => b.setAttribute('aria-pressed', S.uses.includes(b.dataset.use)));
    $$('[data-level]').forEach(r => { r.checked = +r.dataset.level === S.level; });
  }
  const need = () => C.needFor(S.uses, S.level);
  const useNames = () => C.USES.filter(u => S.uses.includes(u.id)).map(u => u.name).join(', ');
  const source = r => r.real ? '확인한 시세' : r.guess ? '어림값' : '국내 시세';
  // 조사한 지 30일이 넘은 시세는 며칠 전 값인지 적는다.
  const origin = r => {
    if (!C.isOld(r.date)) return `<small>${source(r)}</small>`;
    const days = `${C.daysOld(r.date)}일 전`;
    return `<small class="old">${r.real ? `${days} 확인` : r.guess ? `어림값, ${days}` : `${days} 시세`}</small>`;
  };
  const oldNote = date => C.isOld(date) ? ` <b class="old">${C.daysOld(date)}일이 지나 지금 가격과 다를 수 있습니다.</b>` : '';
  const priceLabel = p => { const r = price(p); return `${span(r.low, r.high)}${origin(r)}`; };

  let advice = null, plan = null;
  function renderAsk() {
    if (!S.uses.length) { $('ask-result').innerHTML = '<h2>고르면 여기에 답이 나옵니다</h2><p class="note">할 일이나 게임을 하나 이상 눌러 주세요.</p>'; return; }
    advice = C.recommend(need(), S.market);
    if (!advice) { $('ask-result').innerHTML = '<h2>조건에 맞는 구성을 찾지 못했습니다</h2><p class="note">수준을 한 단계 낮춰 보세요.</p>'; return; }
    const p = s => C.part(s, advice.ids[s]), whole = `${p('cpu').q.replace(/ CPU$/, '')} ${p('gpu').none ? '' : p('gpu').name} 본체`.replace(/\s+/g, ' ');
    $('ask-result').innerHTML = `<p class="note">${esc(useNames())}</p>
      <p class="sum">약 ${span(advice.low, advice.high)}</p>
      <p class="note">중고 부품을 하나씩 모았을 때 드는 돈입니다. 모니터, 키보드, 윈도우 값은 뺐습니다.</p>
      <ul class="parts">${C.SLOTS.filter(s => !p(s.id).none).map(s => `<li>${orbSvg(numberOf(s.id), 'full')}<span><b>${esc(p(s.id).name)}</b><small>${s.label}. ${C.PLAIN[s.id]}</small></span><span class="won">${priceLabel(p(s.id))}</span></li>`).join('')}</ul>
      <div class="stack"><button type="button" class="btn go wide" data-apply>이 구성으로 모으기</button><a class="btn plain" href="#swap">지금 PC에서 갈아타기</a></div>
      <div class="tip"><b>본체를 통째로 사는 편이 더 쌀 때도 많습니다.</b> 비슷한 본체를 찾아보고, 마음에 드는 글을 복사해 <a href="#deal">꿀매물</a>에 붙여넣으면 부품값과 비교해 드립니다.
        <div class="shops">${shopLinks(whole)}</div></div>`;
  }
  const shopLinks = (q, range) => C.searchLinks(q, S.town, range).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${l.name}</a>`).join('');

  // ── 갈아타기 ──────────────────────────────────────────────
  const OWN = ['cpu', 'gpu', 'ram', 'board', 'psu'];
  function renderOwn() {
    $('own').innerHTML = OWN.map(slot => `<label class="field"><span>${slotOf(slot).label}</span><select data-own="${slot}">
      <option value="">${slot === 'cpu' ? '모름, 목록에 없음' : '모름'}</option>${C.PARTS[slot].map(p => `<option value="${p.id}" ${S.own[slot] === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`).join('');
  }
  function renderSwap() {
    const box = $('swap-result');
    plan = null;
    if (!S.own.cpu && !S.own.gpu) { box.innerHTML = '<h2>지금 PC를 먼저 알려 주세요</h2><p class="note">CPU와 그래픽카드만 알아도 계산할 수 있습니다.</p>'; return; }
    if (!S.uses.length) { box.innerHTML = '<h2>무엇을 하실지 골라 주세요</h2><p class="note">할 일에 따라 바꿀 부품이 달라집니다.</p>'; return; }
    plan = C.upgrade(S.own, need(), S.market);
    if (!plan) { box.innerHTML = '<h2>맞는 방법을 찾지 못했습니다</h2><p class="note">수준을 한 단계 낮춰 보세요.</p>'; return; }
    const notes = plan.notes.map(n => `<li class="warn">${esc(n)}</li>`).join('');
    if (!plan.changes.length) { box.innerHTML = `<p class="note">${esc(useNames())}</p><p class="sum">바꾸지 않아도 됩니다</p><p>지금 PC로 충분합니다. 돈을 아끼세요.</p>`; return; }
    box.innerHTML = `<p class="note">${esc(useNames())}</p><p class="sum">${plan.net <= 0 ? '추가로 드는 돈이 거의 없습니다' : plan.low > 0 ? `약 ${span(plan.low, plan.high)}이면 됩니다` : `많아야 약 ${won(C.roundSpan(0, plan.high)[1])}입니다`}</p>
      <dl class="count"><div><dt>새로 사는 값</dt><dd>${span(plan.buyLow, plan.buyHigh)}</dd></div><div><dt>쓰던 부품 파는 값</dt><dd>${span(plan.sellLow, plan.sellHigh)}</dd></div></dl>
      <ul class="parts">${plan.changes.map(c => `<li>${orbSvg(numberOf(c.slot), 'full')}<span><small>${slotOf(c.slot).label}${c.from ? `, 지금은 ${esc(c.from.name)}` : ''}</small><b>${esc(c.to.name)}</b></span><span class="won">${span(c.buyLow, c.buyHigh)}${C.isOld(price(c.to).date) ? origin(price(c.to)) : ''}${c.sell ? `<small>팔면 ${span(c.sellLow, c.sellHigh)}</small>` : ''}</span></li>`).join('')}</ul>
      ${plan.keep.length ? `<p class="note">그대로 쓰는 것: ${plan.keep.map(k => esc(k.part.name)).join(', ')}. 저장장치와 케이스도 그대로 씁니다.</p>` : ''}
      ${notes ? `<div class="fit"><ul>${notes}</ul></div>` : ''}
      <div class="stack"><button type="button" class="btn go wide" data-apply-swap>바꿀 부품만 모으기</button></div>`;
  }

  // ── 꿀매물 ───────────────────────────────────────────────
  const VERDICT = { deal: '꿀매물입니다', fair: '적당한 가격입니다', high: '비싼 편입니다', risky: '너무 쌉니다. 사기를 의심하세요' };
  const WHY = { '본체 통째로': '본체를 통째로 파는 글입니다', '삽니다 글': '사겠다는 글입니다', '고장·부품용': '고장 난 제품입니다', '부속품': '부속품만 파는 글입니다', '묶음 판매': '여러 부품을 묶어 파는 글입니다', '여러 제품': '여러 제품이 섞인 글입니다', '예약·판매 끝남': '이미 팔린 글입니다', '다른 물건': '다른 물건으로 보입니다' };
  let quick = null;
  function renderQuick() {
    const text = $('q-text').value, r = quick = C.checkPC(text, S.market) || C.quickCheck(text, S.ids, S.market), box = $('q-result');
    if (!r) { box.innerHTML = ''; return; }
    if (r.pc) { box.innerHTML = pcHtml(r); return; }
    if (r.none) { box.innerHTML = '<div class="verdict"><h3>어떤 부품인지 모르겠습니다</h3><p>RTX 3060 Ti, 라이젠 5600처럼 제품 이름이 든 글을 붙여넣어 주세요. PC 부품이 아니면 <a href="#home">다른 카테고리</a>에서 찾아 비교할 수 있습니다.</p></div>'; return; }
    const flags = r.flags.length ? `<ul>${r.flags.map(f => `<li>${f}</li>`).join('')}</ul>` : '';
    if (r.why) { box.innerHTML = `<div class="verdict"><h3>${WHY[r.why] || '비교할 수 없는 글입니다'}</h3><p>${esc(r.part.name)} 하나만 정상으로 파는 글이 아니라서 시세와 비교하지 않았습니다.</p>${flags}</div>`; return; }
    if (!r.price) { box.innerHTML = `<div class="verdict"><h3>가격도 알려 주세요</h3><p>${esc(r.part.name)} 글로 보입니다. 25만원처럼 가격을 함께 적어 주세요.</p>${flags}</div>`; return; }
    const diff = Math.abs(r.diff) < 1 ? '시세(중위값)와 같습니다' : `시세(중위값)보다 ${Math.abs(r.diff)}% ${r.diff > 0 ? '쌉니다' : '비쌉니다'}`;
    const mine = S.ids[r.slot] === r.part.id;
    box.innerHTML = `<div class="verdict ${r.tag}"><h3>${VERDICT[r.tag]}</h3><p>${esc(r.part.name)}, ${won(r.price)}. ${diff}.</p>
      <p class="note">적당한 가격은 ${span(r.known.low, r.known.high)}, 중위값은 ${won(r.known.price)}입니다. ${r.known.real ? '직접 확인한 시세입니다.' : r.known.guess ? '비슷한 제품으로 짐작한 어림값이라 실제와 다를 수 있습니다.' : `${C.REF.date}에 조사한 국내 중고 시세입니다.`}${oldNote(r.known.date)}</p>${flags}
      <button type="button" class="btn" data-quick-pick>${mine ? '찜하기' : `${slotOf(r.slot).label}${r.slot === 'ram' ? '을' : '를'} 이 제품으로 바꾸고 찜하기`}</button></div>`;
  }

  const PC_VERDICT = { deal: '부품값보다 쌉니다', fair: '부품값과 비슷합니다', high: '부품을 따로 사는 편이 쌉니다', risky: '너무 쌉니다. 사기를 의심하세요' };
  function pcHtml(r) {
    const flags = [...r.flags, ...(r.notes || [])], list = flags.length ? `<ul>${flags.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : '';
    if (r.laptop) return '<div class="verdict"><h3>노트북은 비교할 수 없습니다</h3><p>부품을 나눠 팔지 않아 부품값과 견줄 수 없습니다.</p></div>';
    if (r.noCpu) return `<div class="verdict"><h3>${r.name ? '아직 모르는 CPU입니다' : 'CPU 이름을 찾지 못했습니다'}</h3><p>${r.name ? `${esc(r.name)}은 너무 오래됐거나 목록에 없는 제품입니다.` : '라이젠 5600, i5-12400F처럼 CPU 이름이 든 내용까지 붙여넣어 주세요.'}</p>${list}</div>`;
    const rows = r.rows.map(x => `<li><span><b>${esc(x.name)}</b><small>${slotOf(x.slot).label}${x.given ? '' : ', 글에 없어 짐작함'}</small></span><span class="won">${span(x.low, x.high)}</span></li>`).join('');
    const head = !r.price ? '<h3>가격도 알려 주세요</h3><p>70만원처럼 본체 가격을 함께 붙여넣으면 비교해 드립니다.</p>'
      : `<h3>${PC_VERDICT[r.tag]}</h3><p>본체는 ${won(r.price)}, 부품을 하나씩 사면 약 ${span(r.low, r.high)}입니다. ${Math.abs(r.diff) < 1 ? '중위값과 거의 같습니다.' : `본체가 중위값보다 ${won(Math.abs(r.gap))} ${r.gap > 0 ? '쌉니다' : '비쌉니다'}.`}</p>`;
    return `<div class="verdict ${r.tag}">${head}<ul class="parts">${rows}<li class="total"><span>부품값 합계</span><span class="won">${span(r.low, r.high)}</span></li></ul>${r.rows.some(x => C.isOld(x.date)) ? '<p class="note"><b class="old">부품 시세가 오래돼 지금 가격과 다를 수 있습니다.</b></p>' : ''}
      ${r.guessed > 2 ? '<p class="note">글에 없는 부품이 많습니다. 판매자에게 메인보드, 램, SSD, 파워를 물어보고 다시 비교하세요.</p>' : ''}${list}
      ${r.ids && r.tag !== 'deal' ? '<button type="button" class="btn" data-pc-build>같은 사양을 부품으로 모으기</button>' : ''}</div>`;
  }

  // ── 사기 조회 ─────────────────────────────────────────────
  function renderFraud() {
    $('f-links').innerHTML = C.FRAUD.map(f => `<li><a href="${f.url}" target="_blank" rel="noopener noreferrer" data-look><b>${f.name}</b><small>${f.desc}</small><i>조회</i></a></li>`).join('');
    $('f-report').innerHTML = `이미 돈을 보냈다면 <a href="${C.REPORT.url}" target="_blank" rel="noopener noreferrer">${C.REPORT.name}</a>에 신고하고, 은행에도 바로 전화하세요.`;
  }
  function fillNumber(text) {
    const [first] = C.findNumbers(text);
    if (!first || $('f-number').value) return;
    $('f-number').value = first.shown; $('f-found').textContent = `붙여넣은 글에서 ${first.kind}를 찾아 넣었습니다.`;
  }

  function renderRadar() {
    const slots = C.SLOTS.filter(s => !partOf(s.id).none && !S.got[s.id]);
    const dots = slots.map(s => { const a = (numberOf(s.id) * 51 - 70) * Math.PI / 180, d = 34 + (numberOf(s.id) * 17) % 44; return `<circle cx="${(100 + d * Math.cos(a)).toFixed(1)}" cy="${(100 + d * Math.sin(a)).toFixed(1)}" r="6" fill="#ffb13d"/>`; }).join('');
    $('radar').innerHTML = `<h2 id="radar-title">꿀매물 레이더</h2><p class="note">${slots.length ? `아직 못 모은 부품 ${slots.length}개를 찾습니다. 누르면 꿀매물 가격만 최신순으로 열립니다.` : '찾을 부품이 없습니다. 모두 모았습니다.'}</p>
      <svg class="dish" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#0f4a33" stroke="#7fe0ae" stroke-width="3"/><g fill="none" stroke="#7fe0ae" stroke-opacity=".45"><circle cx="100" cy="100" r="64"/><circle cx="100" cy="100" r="32"/><path d="M100 4v192M4 100h192"/></g><path class="sweep" d="M100 100V6a94 94 0 0 1 66 28z" fill="#9dffc9" fill-opacity=".3"/>${dots}</svg>
      <ul>${slots.map(s => { const p = partOf(s.id), r = price(p), range = C.dealRange(r.won, r.guess); return `<li><div class="top"><b>${esc(p.name)}</b><span>${won(range.max)} 이하${C.isOld(r.date) ? origin(r) : ''}</span></div>
        <div class="shops">${shopLinks(p.q, range)}<button type="button" data-copy="${esc(p.q.replace(/ (CPU|메인보드|램)$/, ''))}">검색어 복사</button></div></li>`; }).join('')}</ul>
      <p class="note">시세보다 12% 이상 싼 가격을 꿀매물로 봅니다. 어림값은 20%입니다. 당근에서 더 비싼 물건이 보이면 당근 화면의 가격 칸에 같은 금액을 넣으세요.</p>`;
  }

  // ── 홈과 카테고리 ─────────────────────────────────────────
  const TOOLS = [['ask', '추천받기', '할 일만 고르면 사양과 값이 나옵니다'], ['build', '모으기', '부품 7개를 중고로 하나씩 모읍니다'], ['swap', '갈아타기', '지금 PC에서 얼마가 더 드는지 봅니다'], ['deal', '꿀매물', '이 글이 살 만한지 확인합니다']];
  const look = (href, name, desc, act, out) => `<li><a href="${href}" ${out ? 'target="_blank" rel="noopener noreferrer"' : ''}><b>${name}</b><small>${desc}</small><i>${act}</i></a></li>`;
  function renderMenu() {
    $('tabs').innerHTML = [['home', '홈', 'house'], ...C.GROUPS.map(g => [g.id, g.name, g.id])].map(([id, name, pic]) => `<a href="#${id}">${icon(pic)}${name}</a>`).join('');
    $('safe-link').innerHTML = `${icon('safe')}사기 조회`;
    $('subtabs').innerHTML = TOOLS.map(([id, name]) => `<a href="#${id}">${icon(id)}${name}</a>`).join('');
    $('h-groups').innerHTML = [...C.GROUPS.map(g => [g.id, g.name, g.desc]), ['ask', 'PC 추천'], ['deal', '꿀매물'], ['safe', '사기 조회']]
      .map(([id, name, desc], i) => `<li class="${desc ? 'lg' : 'sm'}" style="--n:${i}"><a href="#${id}">${gem(orbSvg(i + 1, 'full'))}<b>${name}</b>${desc ? `<small>${desc}</small>` : ''}</a></li>`).join('');
    $('g-tools').innerHTML = `<h2>PC 맞추기</h2><ul class="tools">${TOOLS.map(([id, name, desc]) => `<li><a href="#${id}">${iconOrb(id)}<b>${name}</b><small>${desc}</small></a></li>`).join('')}</ul>`;
  }
  function recent(only) {
    const g = S.goods, rows = g.list.map((x, n) => { // n은 전체 목록에서의 자리다
      const p = g.price[C.goodsKey(x.q)], kind = C.goodsOf(x.cat);
      if (only && C.groupOf(x.cat) !== only) return '';
      return `<li><button type="button" data-goods-open="${n}">${esc(x.q)}<small>${[kind.name, x.max ? `${won(x.max)} 이하` : '', p ? `시세 ${won(p.price)}${C.isOld(p.date) ? ` (${C.daysOld(p.date)}일 전)` : ''}` : ''].filter(Boolean).join(', ')}</small></button><button type="button" data-goods-drop="${n}" aria-label="${esc(x.q)} 지우기">지움</button></li>`;
    }).join('');
    return rows && `<h2>최근 찾은 물건</h2><ul class="recent">${rows}</ul>`;
  }
  function renderHome() {
    const main = C.SLOTS.filter(s => !s.extra), have = main.filter(s => stateOf(s.id) !== 'empty').length;
    $('h-more').innerHTML = Object.keys(S.got).length ? `<h2>모으던 PC</h2><ul class="look">${look('#build', `구슬 7개 중 ${have}개를 찾았습니다`, '남은 부품을 이어서 모읍니다.', '열기')}</ul>` : '';
    $('h-recent').innerHTML = recent('');
  }
  const modelsFor = q => C.modelOptions(q,S.market,S.goods.price);
  const quoteFor = q => C.exactModel(q,modelsFor(q));
  function modelPanel(id,q) {
    const box = $(id), s = C.studioSpec(q), rows = modelsFor(q);
    const oldInput = box.dataset.query === q && $('studio-ask')?.value;
    box.dataset.query = q;
    const own = Object.hasOwn(S.goods.price,C.goodsKey(q)) ? S.goods.price[C.goodsKey(q)] : null;
    box.hidden = !s && !rows.length && !own; box.innerHTML = '';
    if (box.hidden) return null;
    const row = C.exactModel(q,rows);
    const local = r => S.goods.price[C.goodsKey(r.q)];
    if (id === 'g-models' && (s?.complete || row || own)) {
      const saved = own || (row && local(row));
      const p = saved || row;
      box.innerHTML = p?.price ? `<div class="quote"><small>${esc(row?.q || q)} · ${p.date}</small>
        <h2>${p.part ? p.guess ? '어림값' : '부품 참고가' : '중위값'} ${won(p.price)}</h2>
        <p>${p.part ? '국내 중고 부품 시세표 기준' : saved ? '직접 비교한 매물 '+p.count+'건'+(p.min ? '<br>최저 '+won(p.min)+' ~ 최고 '+won(p.max) : '') : '번개장터 '+row.b+'건 · 중고나라 '+row.j+'건<br>최저 '+won(row.min)+' ~ 최고 '+won(row.max)}</p>
        <label class="field"><span>보고 있는 매물 가격 (만 원)</span><input id="studio-ask" data-price="${p.price}" data-label="${p.part ? '참고가' : '중위값'}" type="number" min="0" step="any" inputmode="decimal" placeholder="예) 180"></label>
        <output id="studio-gap" aria-live="polite"></output>
        <p class="note">판매 희망가 기준입니다. 세부 구성, 보증과 상태도 확인하세요.${oldNote(p.date)}</p></div>`
        : `<p>같은 사양 ${row?.count || 0}건 · 5건부터 시세 표시</p><p class="note">아래에서 같은 사양의 매물을 직접 비교할 수 있어요.</p>`;
      if (oldInput && $('studio-ask')) {
        $('studio-ask').value = oldInput;
        $('studio-ask').dispatchEvent(new Event('input',{bubbles:true}));
      }
      return p?.price ? p : null;
    }
    box.innerHTML = `<p>${s ? 'Mac Studio' : '모델별 시세'} · ${rows.length}개 사양</p>` + rows.map(r => {
      const p = local(r) || r;
      return `<button type="button" data-model="${esc(r.q)}" data-category="${esc(r.cat || C.guessGoods(r.q))}"><span>${esc(r.name)}<small>${esc(r.detail)}</small></span><span>${p.price ? won(p.price) : '자료 부족'}<small>${p.part ? p.guess ? '어림값' : '참고가' : p.count+'건'} · ${p.date.slice(5).replace('-', '/')}</small></span></button>`;
    }).join('') + `<p class="note">${rows.length ? '같은 사양 5건부터 중위값을 표시합니다. 부품 참고가는 별도 시세표 기준입니다.' : '등록된 사양이 없습니다. 칩, 메모리와 저장 용량을 적어 직접 비교하세요.'}</p>`;
    return null;
  }
  // 검색할 때만 장터에 요청한다. 매물 원문과 조회 결과를 기기에 저장하지 않는다.
  let liveRequest = null;
  function clearLive() {
    liveRequest?.abort();
    liveRequest = null;
    $('live-result').replaceChildren();
    $('live-search').disabled = false;
  }
  function liveHtml(q, data) {
    const counts = ns => ns.map((n,i)=>n ? data.sources[i].name+' '+n+'건' : '').filter(Boolean).join(' · ');
    const status = data.sources.map(s=>esc(s.name)+' '+(s.ok ? s.count+'건' : '조회 실패')).join(' · ');
    const groups = data.rows.map((row,i)=>{
      const detail = row.median ? `<p class="note">최저 ${won(row.min)} ~ 최고 ${won(row.max)}</p>
        <label class="field">매물 가격 (만 원)<input type="number" inputmode="decimal" min="0" step="any" data-price="${row.median}" data-label="중위값" placeholder="가격 차이 계산"></label><output aria-live="polite"></output>` :
        '<p class="note">같은 사양이 5건 이상이어야 중위값을 표시합니다.</p>';
      return `<details ${i===0?'open':''}><summary><b>${esc(row.label)}</b><strong>${row.median ? row.median.toLocaleString('ko-KR')+'원' : '자료 부족'}</strong></summary>
        <small>${esc(counts(row.counts))}</small>${detail}</details>`;
    }).join('');
    const stamp = ms => new Date(ms).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
    const freshness = data.checkedAt ? `<p class="note"><b>${data.cached ? '저장된 결과 · 추가 차감 없음' : '새로 조회한 결과'}</b><br>${stamp(data.checkedAt)} 기준 · ${stamp(data.expiresAt)}까지 재사용</p>` : '';
    return `<h2>${esc(q)} · 검색 중위값</h2>${freshness}<p class="note">${status}</p>
      ${groups || '<p>모델과 가격을 함께 확인할 수 있는 매물이 없습니다. 제품명과 모델 번호를 함께 검색해 보세요.</p>'}
      <p class="note">번개장터는 매물 검색, 중고나라·당근은 웹 검색에서 가격이 보이는 글만 반영합니다. 같은 제목·가격과 중위값의 절반 미만 또는 두 배 초과 가격은 제외합니다. 0건은 확인한 가격이 없다는 뜻입니다. 판매가 끝난 글도 있을 수 있습니다.</p>`;
  }
  async function searchLive() {
    const q = S.goods.q.trim();
    if (!q || view !== 'find') return;
    clearLive();
    const req = liveRequest = new AbortController();
    const box = $('live-result'), button = $('live-search');
    if (/\d{8,}|https?|www\.|계좌|전화번호/i.test(q.replace(/[- .()]/g,'')) || q.includes('@')) {
      box.textContent='개인정보를 빼고 제품 이름만 입력해 주세요.';
      liveRequest=null;
      return;
    }
    button.disabled = true;
    box.textContent = '같은 모델과 사양의 시세를 확인하고 있어요…';
    box.scrollIntoView({block:'nearest'});
    const timer = setTimeout(()=>req.abort(),24000);
    try {
      const response = await fetch('https://chilseonggu-market.palicity-ev.workers.dev/search',{
        method:'POST', headers:{'Content-Type':'application/json'}, credentials:'omit',referrerPolicy:'no-referrer',
        body:JSON.stringify({q}),signal:req.signal
      });
      if (liveRequest !== req) return;
      if (!response.ok) {
        box.textContent = response.status===429 ? '잠시 후 다시 검색해 주세요. 1분에 5번까지 조회할 수 있습니다.' :
          response.status===400 ? '개인정보 없이 제품명과 사양만 2~55자로 적어 주세요.' : '자동 검색을 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.';
        return;
      }
      const data = await response.json();
      if (liveRequest !== req) return;
      box.innerHTML = data.sources.some(s=>s.ok) ? liveHtml(q,data) : '세 장터 조회에 실패했습니다. 아래 시세표와 직접 검색은 이용할 수 있습니다.';
    } catch {
      if(liveRequest === req) box.textContent = '자동 검색 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.';
    } finally {
      clearTimeout(timer);
      if (liveRequest === req) { liveRequest=null; button.disabled=false; }
    }
  }
  $('live-search').addEventListener('click',searchLive);
  $('g-text').addEventListener('keydown',e=>{
    if(e.key==='Enter' && !e.isComposing && !liveRequest){ e.preventDefault(); e.target.blur(); searchLive(); }
  });
  function renderFind() {
    const g = S.goods, q = g.q.trim(), cat = C.goodsOf(g.cat), spec = C.studioSpec(q), ref = modelPanel('g-models',q), known = ref, here = C.GROUPS.find(x => x.id === group);
    $('live-tools').hidden = !q;
    if (document.activeElement !== $('g-text')) $('g-text').value = g.q;
    if (document.activeElement !== $('g-max')) $('g-max').value = g.max ? g.max / 10000 : '';
    $('g-text').placeholder = cat.terms ? cat.terms[0] : here ? C.goodsOf(here.kinds[0]).terms[0] : '바이올린';
    $('g-tools').hidden = group !== 'pc'; $('g-compare').hidden = !q || !!(spec && !spec.complete); $('g-cats').hidden = !here;
    $('g-title').textContent = group === 'pc' ? '부품과 기기 찾기' : '물건 찾기'; $('g-title').className = group === 'pc' ? '' : 'sr';
    $('g-cats').innerHTML = here ? here.kinds.map(k => `<li><button type="button" data-goods-cat="${k}" aria-pressed="${k === g.cat}">${iconOrb(k)}<span>${C.goodsOf(k).name}</span></button></li>`).join('') : '';
    const suggestions = {it:['아이폰','갤럭시 S25','아이패드','에어팟','애플워치','PS5'],pc:['맥북','맥미니','맥 스튜디오','라이젠','RTX 4060','삼성 스마트모니터'],elec:['로보락','LG 스탠바이미']};
    $('g-terms').innerHTML = !q && !g.cat && suggestions[group] ? `<p class="kind">사양별 시세 보기</p><div class="chips">${suggestions[group].map(t=>`<button type="button" data-goods-term="${t}">${t}</button>`).join('')}</div>` : !spec && !ref && cat.terms ? `<p class="kind">${cat.name} 예시</p><div class="chips">${((cat.id==='desk' ? ['맥 스튜디오'] : []).concat(cat.terms)).map(t => `<button type="button" data-goods-term="${t}" aria-pressed="${t === q}">${t}</button>`).join('')}</div>` : '';
    const range = known && C.dealRange(known.price, false, g.max);
    $('g-go').innerHTML = q ? `<p>${esc(q)}${g.max ? `, ${won(g.max)} 이하` : ''}</p><div class="shops">${shopLinks(q, C.goodsRange(g.max))}</div>` : '';
    $('g-shops').innerHTML = !q ? `<p class="note">${here && !g.cat ? '구슬을 누르면 예시가 나옵니다.' : '이름을 적거나 예시를 누르면 검색 버튼이 나옵니다.'}</p>`
      : `${known ? `<p class="kind">꿀매물만, ${won(range.max)} 이하</p><div class="shops">${shopLinks(q, range)}</div><p class="note">${known.date} 기준 ${known.part ? '부품 참고가' : '매물 '+known.count+'건의 중위값'} ${won(known.price)}을 기준으로 했습니다.${oldNote(known.date)}</p>` : ''}
        ${g.max || known ? '<p class="note">당근에서 더 비싼 물건이 보이면 당근 화면의 가격 칸에 같은 금액을 넣으세요.</p>' : ''}
        <button type="button" class="btn plain wide" data-copy="${esc(q)}">검색어 복사 (앱의 키워드 알림에 쓰기)</button>`;
    $('g-tips').innerHTML = `<h2>${cat.id ? `${cat.name}, 살` : '살'} 때 확인할 것</h2><ul class="tips">${cat.checks.map(t => `<li>${t}</li>`).join('')}</ul>
      <ul class="look">${cat.link ? look(cat.link.url, cat.link.name, cat.link.desc, '열기', true) : ''}${look('#safe', '판매자 사기 조회', '전화번호나 계좌번호로 피해 신고를 찾습니다.', '열기')}</ul>`;
    $('g-recent').innerHTML = recent(group);
  }
  // 카테고리마다 적던 내용을 따로 기억한다.
  const drafts = {}, pageNow = () => S.goods.page ?? C.groupOf(S.goods.cat);
  function turnTo(page, next) {
    const g = S.goods; if (pageNow() === page && !next) return;
    clearLive();
    drafts[pageNow()] = { q: g.q, cat: g.cat, max: g.max };
    Object.assign(g, next || drafts[page] || { q: '', cat: '', max: 0 }, { page });
    $('g-paste').value = ''; $('g-result').innerHTML = ''; goodsPool = []; save();
  }
  function jump({ q, cat, max }) { const page = C.groupOf(cat); turnTo(page, { q, cat, max }); arrive = true; go(page || 'find'); }
  function keepGoods() {
    const g = S.goods, q = g.q.trim(), key = C.goodsKey(q); if (!q) return;
    g.list = [{ q, cat: g.cat, max: g.max }, ...g.list.filter(x => C.goodsKey(x.q) !== key)].slice(0, 10);
    save();
  }
  function setGoods(next) {
    if ('q' in next || 'cat' in next) { clearLive(); $('g-result').innerHTML = ''; goodsPool = []; }
    Object.assign(S.goods, next); save(); renderFind();
  }

  // ── 모으기 ───────────────────────────────────────────────
  function renderBuild() {
    const fit = C.checkBuild(S.ids, S.size);
    $('list').innerHTML = C.SLOTS.map(s => {
      const p = partOf(s.id), g = S.got[s.id], r = price(p), bad = fit.some(f => f.level === 'bad' && f.slot === s.id);
      const cost = p.none ? '<small>안 사도 됨</small>' : g && g.own ? '<small>쓰던 것</small>' : g ? `<b>${won(g.price)}</b><small>${g.bought ? '샀음' : '찜'}</small>` : `<b>${span(r.low, r.high)}</b>${origin(r)}`;
      return `<li><button type="button" class="row" data-open="${s.id}" ${openSlot === s.id ? 'aria-current="true"' : ''}>${orb(s.id)}
        <span><small>${s.label}</small><b>${esc(p.name)}</b>${bad ? '<span class="alert">다른 부품과 안 맞음</span>' : ''}</span><span class="cost">${cost}</span></button></li>`;
    }).join('');
    const bads = fit.filter(f => f.level === 'bad').length, order = { bad: 0, warn: 1, ok: 2 };
    $('fit-title').textContent = bads ? `안 맞는 곳이 ${bads}개 있습니다` : '부품끼리 잘 맞습니다';
    $('fit').innerHTML = fit.slice().sort((a, b) => order[a.level] - order[b.level]).map(f => `<li class="${f.level}">${esc(f.text)}</li>`).join('');
    $('preset').innerHTML = (S.preset === 'custom' ? '<option value="custom">추천받은 구성</option>' : '') + C.PRESETS.map(p => `<option value="${p.id}">${p.name}: ${p.desc}</option>`).join('');
    $('preset').value = S.preset;
    if (document.activeElement !== $('budget')) $('budget').value = S.budget / 10000;
  }

  const TAG = { deal: i => `꿀매물, ${i.diff}% 쌈`, risky: i => `너무 쌈(${i.diff}%), 사기 주의`, fair: () => '적당한 가격', high: i => `${-i.diff}% 비쌈`, few: () => '' };
  function resultHtml(results, what = '이 부품', pick = true) {
    if (!results) return '';
    const dropped = results.dropped.length ? `<details><summary>뺀 매물 ${results.dropped.length}개 보기</summary>${results.dropped.map(i => `<p>${esc(i.title)}, ${won(i.price)} (${i.why})</p>`).join('')}</details>` : '';
    if (!results.count) return `<p class="note market">${what}의 매물을 찾지 못했습니다. 제목과 가격이 함께 복사됐는지 확인하세요.</p>${dropped}`;
    return `<div class="market"><p>${results.saved ? '비교 기준 시세' : results.enough ? '시세(중위값)' : '중위값'} <b>${won(results.median)}</b> <span class="note">${results.saved ? '' : `매물 ${results.count}개의 가운데 값`}</span></p>
      ${results.sure ? '' : `<p class="note">${C.MIN_COUNT}개 이상 모이면 시세를 정하고 꿀매물인지 알려 드립니다.</p>`}<p class="note">다른 사이트의 검색 화면도 이어서 붙여넣으면 합쳐서 다시 계산합니다.</p><button type="button" class="btn plain" data-again>모은 매물 비우기</button></div>
      <ul class="offers">${results.list.map((i, n) => `<li><span class="t">${esc(i.title)}</span><span><span class="p">${won(i.price)}</span><span class="tag ${i.tag}">${TAG[i.tag](i)}</span></span>
        ${pick ? `<button type="button" class="btn plain" data-pick="${n}" aria-label="${esc(i.title)} 찜하기">찜</button>` : ''}</li>`).join('')}</ul>${dropped}`;
  }

  function compareGoods(q,g,items) {
    const key = C.goodsKey(q), row = quoteFor(q), spec = C.studioSpec(q);
    const {groups,missing} = C.splitModels(items,g.cat);
    const strict = ['phone','tablet'].includes(g.cat) || /맥북|macbook|맥\s*미니|mac\s*mini/i.test(q);
    const querySpec = C.variant(q,g.cat);
    const broad = groups.size && !row && (!querySpec || !groups.has(querySpec));
    if (!spec && (broad || groups.size>1 || (missing.length && (groups.size || strict)))) {
      const html = [...groups].map(([name,group])=>{
        const r=C.judge(group);
        const values=r.list.map(i=>i.price);
        return `<details class="market"><summary>${esc(name)} · ${r.count}건<br>${r.enough ? '중위값 '+won(r.median) : '자료 부족'}</summary>
          <p class="note">최저 ${won(values[0])} ~ 최고 ${won(values.at(-1))}</p>
          ${r.enough ? `<label class="field">매물 가격 (만 원)<input type="number" min="0" step="any" inputmode="decimal" data-price="${r.median}" data-label="중위값"></label><output aria-live="polite"></output>` : ''}
          ${r.list.map(i=>`<p>${esc(i.title)} · ${won(i.price)} ${r.enough ? '· '+TAG[i.tag](i) : ''}</p>`).join('')}</details>`;
      }).join('');
      const skip = items.length - [...groups.values()].reduce((sum,v)=>sum+v.length,0);
      return `<p class="note">사양별로 5건부터 시세를 표시합니다. ${skip ? '제목에서 사양을 확인하기 어렵거나 조건이 다른 매물 '+skip+'건은 뺐습니다.' : '다른 장터의 매물도 이어서 붙여넣을 수 있습니다.'}</p>${html}<button class="btn plain" data-again>모은 매물 비우기</button>`;
    }
    if (!spec && !row && !groups.size && missing.length && !/\d/.test(q) && ['fridge','wash','monitor','tv','desk','laptop','part','watch','aircon'].includes(g.cat)) {
      return '<p class="note">같은 사양인지 확인하기 어렵습니다. 검색어에 모델 번호나 용량을 넣고 다시 비교하세요.</p><button type="button" class="btn plain" data-again>모은 매물 비우기</button>';
    }
    const r = C.judge(items,g.price[key]?.price || row?.price);
    if (r.enough) {
      const values=r.list.map(i=>i.price);
      g.price[key]={price:r.median,count:r.count,date:new Date().toLocaleDateString('sv'),min:values[0],max:values.at(-1),model:q,cat:g.cat};
      keepGoods(); renderFind();
    }
    return resultHtml(r,esc(q),false);
  }

  function renderDetail() {
    const s = slotOf(openSlot);
    if (!s) { $('detail').innerHTML = ''; return; }
    const p = partOf(s.id), g = S.got[s.id], url = g && safeUrl(g.url), r = price(p), m = S.market[p.id];
    const cap = C.budgetPlan(S.budget, S.ids, S.got, S.market).caps[s.id];
    const bads = C.checkBuild(S.ids, S.size).filter(f => f.slot === s.id && f.level !== 'ok');
    const options = C.PARTS[s.id].filter(o => !o.old || o === p).map(o => `<option value="${o.id}" ${o === p ? 'selected' : ''}>${esc(o.name)}</option>`).join('');
    $('detail').innerHTML = `
      <button type="button" class="back" data-close>← 부품 목록</button>
      <div class="d-head">${orb(s.id)}<div><h2 id="d-title">${s.label}</h2><p class="note">${p.none ? '따로 살 필요가 없습니다.' : g ? (g.own ? '쓰던 부품을 그대로 씁니다.' : '고른 매물이 있습니다.') : `${r.real ? `${r.date}에 확인한 시세` : r.guess ? '어림값' : '국내 시세'} ${span(r.low, r.high)}${cap < r.won ? `, 예산으로는 ${won(cap)}까지` : ''}.${oldNote(r.date)}`}</p></div></div>
      <label class="field"><span>찾을 제품</span><select id="d-part">${options}</select></label>
      ${s.id === 'board' ? `<label class="field"><span>크기</span><select id="d-size">${['mATX', 'ATX', 'ITX'].map(z => `<option ${S.size === z ? 'selected' : ''}>${z}</option>`).join('')}</select></label>` : ''}
      ${bads.length ? `<div class="fit"><ul>${bads.map(f => `<li class="${f.level}">${esc(f.text)}</li>`).join('')}</ul></div>` : ''}
      ${g ? `<section class="chosen"><p class="t">${esc(g.title)}</p>${g.own ? '<p>따로 사지 않아도 됩니다.</p>' : `<p>${won(g.price)}${g.bought ? ', 샀음' : ''}</p>`}${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">매물 보기</a>` : ''}
        ${g.own ? '<button type="button" class="btn plain wide" data-drop>새로 구하기</button>' : `<div class="pair"><button type="button" class="btn go" data-bought>${g.bought ? '아직 안 샀음' : '샀습니다'}</button><button type="button" class="btn plain" data-drop>빼기</button></div>`}</section>` : ''}
      ${p.none ? '' : `
      <section><h3>매물 찾기</h3><div class="shops">${shopLinks(p.q)}</div>
        <details><summary>당근을 내 동네로 검색하기</summary>
          <p>당근 웹에서 동네를 고른 뒤 주소창의 주소를 복사해 여기에 한 번만 붙여넣으세요.${S.town ? ` 지금은 ${esc(S.town.replace(/-\d+$/, ''))}입니다.` : ''}</p>
          <input id="d-town" type="url" placeholder="https://www.daangn.com/kr/buy-sell/?in=..." aria-label="당근 주소"></details></section>
      <section><h3>진짜 시세 확인하기</h3>
        <p class="note">당근, 번개장터, 중고나라 검색 화면의 글자를 전부 복사해 차례로 붙여넣으세요. 모두 합친 중위값(가운데 값)을 시세로 씁니다. <b>25 23.5 31</b>처럼 가격만 적어도 됩니다.</p>
        <details><summary>휴대폰에서 복사하는 방법</summary><p>검색 화면을 캡처한 뒤 사진 속 글자를 길게 눌러 복사하세요. 아이폰은 사진 앱, 안드로이드는 구글 렌즈에서 됩니다.</p></details>
        <textarea id="d-paste" aria-label="복사한 매물 글" placeholder="RTX 3070 팝니다&#10;250,000원">${esc(pasted)}</textarea>
        <button type="button" class="btn wide" data-judge>가격 비교</button><div id="d-result">${resultHtml(results)}</div></section>
      <section><h3>매물 직접 적기</h3><form id="d-manual" class="manual">
          <label class="field"><span>가격 (만 원)</span><input name="price" inputmode="decimal" autocomplete="off" required></label>
          <label class="field"><span>메모</span><input name="title" autocomplete="off" placeholder="판매자, 상태"></label>
          <label class="field full"><span>매물 주소 (없어도 됨)</span><input name="url" type="url" autocomplete="off"></label>
          <button class="btn plain full">찜하기</button></form></section>
      <section><h3>돈 보내기 전에 확인하기</h3><a class="btn plain" href="#safe">판매자 사기 조회</a><ul class="checks">${s.checks.map((t, n) => `<li><label><input type="checkbox" data-check="${s.id}-${n}" ${S.checks[`${s.id}-${n}`] ? 'checked' : ''}><span>${esc(t)}</span></label></li>`).join('')}</ul></section>`}`;
  }

  // ── 화면 바꾸기: 주소의 #it, #ask, #build/gpu 를 따른다 ───────
  const FOOT = { all: '시세를 찾을 때 제품명을 ReefAPI로 보내 장터와 웹 검색 결과를 비교합니다. 칠성구는 검색한 매물 원문을 보관하지 않습니다.', pc: `국내 시세는 ${C.REF.date}에 중고나라, 번개장터 등에 올라온 매물 가격의 중위값(가운데 값)으로 정했습니다. 매물이 적은 부품은 업체의 매입가와 판매가로 정했습니다. 범위는 적당하다고 보는 가격이고, 그보다 싸면 꿀매물로 봅니다. 어림값은 비슷한 제품으로 짐작한 값이라 더 부정확합니다. 부품 화면에서 매물을 붙여넣으면 지금 시세로 바뀝니다. 성능 비교도 어림한 것이라 게임마다 다를 수 있습니다.` };
  const VIEWS = ['home', 'ask', 'build', 'swap', 'deal', 'find', 'safe'], isTool = v => TOOLS.some(x => x[0] === v);
  function render() {
    renderSky(); syncNeeds();
    if (view === 'home') renderHome();
    if (view === 'ask') renderAsk();
    if (view === 'swap') renderSwap();
    if (view === 'deal') { renderQuick(); renderRadar(); }
    if (view === 'find') renderFind();
    if (view === 'build') { renderBuild(); renderDetail(); }
    renderPeek();
  }
  // 휴대폰에서 결과가 화면 밖에 있으면 메뉴 위에 값을 띄운다.
  function renderPeek() {
    const box = { ask: 'ask-result', swap: 'swap-result' }[view], sum = box && $(box).querySelector('.sum');
    $('peek').hidden = !sum || $(box).getBoundingClientRect().top < innerHeight - 120;
    if (sum) $('peek').innerHTML = `<span>${sum.textContent}</span><b>결과 보기</b>`;
  }
  const watch = new IntersectionObserver(renderPeek, { rootMargin: '0px 0px -120px' });
  function route() {
    const [v, slot] = location.hash.slice(1).split('/'), before = view + group, wasOpen = document.body.classList.contains('open');
    if (v === 'deal' && slot === 'fraud') { location.replace('#safe'); return; } // 예전 주소
    group = C.GROUPS.some(g => g.id === v) ? v : '';
    view = group ? 'find' : VIEWS.includes(v) ? v : 'home';
    if (view === 'find') turnTo(group);
    const next = view === 'build' ? (slotOf(slot) ? slot : wide.matches ? openSlot || 'gpu' : null) : null;
    if (next !== openSlot) { pasted = ''; results = null; }
    const last = openSlot; openSlot = next;
    VIEWS.forEach(x => { $(`v-${x}`).hidden = x !== view; });
    const tab = isTool(view) ? 'pc' : view === 'find' ? group || 'home' : view;
    $$('.tabs a, .subtabs a, .safe').forEach(a => [`#${tab}`, `#${view}`].includes(a.getAttribute('href')) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('subtabs').hidden = !isTool(view); $('aged').hidden = !isTool(view) || !C.isOld(C.REF.date);
    $('aged').textContent = `부품 시세를 조사한 지 ${C.daysOld(C.REF.date)}일이 지났습니다. 지금 가격과 다를 수 있으니, 사기 전에 모으기에서 부품을 눌러 요즘 매물과 비교하세요.`; $('foot').textContent = isTool(view) ? FOOT.pc : FOOT.all;
    const opened = view === 'build' && !!slotOf(slot);
    document.body.classList.toggle('open', opened);
    render();
    if (opened) { $('detail').scrollTop = 0; $('detail').focus({ preventScroll: true }); }
    else if (wasOpen && view === 'build') { const row = document.querySelector(`.row[data-open="${last}"]`); if (row) row.focus({ preventScroll: true }); }
    else if (arrive && group === 'pc') $('g-box').scrollIntoView(); // PC 맞추기 카드 아래에 있어 바로 보여 준다
    else if (arrive || before !== view + group) { scrollTo(0, 0); $('headline').focus({ preventScroll: true }); }
    if (view !== 'find') clearLive();
    if (arrive && view === 'find' && S.goods.q.trim()) searchLive();
    arrive = false; document.title = `${$('headline').textContent} | 칠성구`;
  }
  const go = hash => { if (location.hash === `#${hash}`) route(); else location.hash = hash; };
  function closeDetail() { if (cameFromList) { cameFromList = false; history.back(); } else go('build'); }

  function update() { save(); render(); }
  function take(slot, item) {
    S.got[slot] = { title: item.title, price: item.price, url: safeUrl(item.url), bought: false };
    popped = slot; update(); $('detail').scrollTop = 0; toast(`${slotOf(slot).label} 매물을 찜했습니다.`);
  }
  const mayReplace = () => !Object.keys(S.got).length || confirm('지금 모으던 매물이 지워집니다. 새 구성으로 바꿀까요?');
  function applyBuild(ids, size, budget, got) {
    S = { ...S, preset: 'custom', ids: { ...ids }, size, budget: Math.max(10000, Math.ceil(budget / 10000) * 10000), got, checks: {} };
    save(); openSlot = null; go('build');
  }

  // ── 누르기·입력 ───────────────────────────────────────────
  document.addEventListener('click', e => {
    if (e.target.closest('[data-look]')) { // 번호는 주소에 넣지 않고 복사만 한다
      const n = $('f-number').value.replace(/\D/g, '');
      if (n && navigator.clipboard) navigator.clipboard.writeText(n).then(() => toast('번호를 복사했습니다. 열린 화면에 붙여넣으세요.'), () => toast('번호를 직접 옮겨 적어 주세요.'));
      return;
    }
    if (e.target.closest('#g-go a, #g-shops a')) { keepGoods(); setTimeout(renderFind); return; }
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.model) {
      if (view === 'home') { $('h-text').value = ''; $('h-models').hidden = true; jump({q:d.model,cat:d.category,max:0}); }
      else if (group !== C.groupOf(d.category)) jump({q:d.model,cat:d.category,max:S.goods.max});
      else { setGoods({q:d.model,cat:d.category}); $('g-models').scrollIntoView({block:'nearest'}); }
      return;
    }
    if (b.id === 'peek') { $(`${view}-result`).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
    if (d.open) { cameFromList = !document.body.classList.contains('open'); go(`build/${d.open}`); }
    else if ('close' in d) closeDetail();
    else if (d.use) { S.uses = S.uses.includes(d.use) ? S.uses.filter(x => x !== d.use) : [...S.uses, d.use]; update(); }
    else if ('apply' in d) { if (advice && mayReplace()) applyBuild(advice.ids, advice.size, advice.high, {}); }
    else if ('applySwap' in d) {
      if (!plan || !mayReplace()) return;
      const kept = { title: '쓰던 부품', price: 0, url: '', bought: true, own: true }, got = { ssd: kept, case: kept }, ids = { ssd: 's1000', case: 'atx', cooler: 'stock' };
      plan.keep.forEach(k => { ids[k.slot] = k.part.id; got[k.slot] = kept; });
      plan.changes.forEach(c => { ids[c.slot] = c.to.id; });
      const c = C.part('cpu', ids.cpu);
      if (!ids.gpu) ids.gpu = 'none';
      if (!ids.psu) { ids.psu = C.PARTS.psu.find(p => p.w >= plan.watt).id; got.psu = { ...kept, title: `쓰던 파워 (${plan.watt}W 이상인지 확인)` }; }
      if (!c.box && ids.cooler === 'stock') { ids.cooler = 'tower'; got.cooler = kept; }
      applyBuild(ids, 'mATX', plan.buyHigh, got);
    }
    else if ('quickPick' in d) {
      if (S.ids[quick.slot] !== quick.part.id) S.ids[quick.slot] = quick.part.id;
      take(quick.slot, quick);
    }
    else if ('pcBuild' in d) { if (mayReplace()) applyBuild(quick.ids, 'mATX', quick.high, {}); }
    else if (d.copy) navigator.clipboard ? navigator.clipboard.writeText(d.copy).then(() => toast(`"${d.copy}"를 복사했습니다.`), () => prompt('복사하세요', d.copy)) : prompt('복사하세요', d.copy);
    else if ('judge' in d) {
      pasted = $('d-paste').value;
      const p = partOf(openSlot), m = S.market[p.id];
      if (!results) pool = [];
      const read = C.parseListings(pasted, openSlot, p); pool = C.mergeListings(pool, read);
      results = C.judge(pool, m && m.price);
      if (read.length) $('d-paste').value = pasted = ''; // 다음 사이트를 바로 붙여넣게 비운다
      if (results.enough) { S.market[p.id] = { price: results.median, count: results.count, date: new Date().toLocaleDateString('sv') }; save(); renderSky(); renderBuild(); }
      $('d-result').innerHTML = resultHtml(results);
    }
    else if (d.goodsCat) setGoods(S.goods.cat === d.goodsCat ? { cat: '' } : { cat: d.goodsCat, q: C.keepName(S.goods.q, d.goodsCat) });
    else if (d.goodsTerm) setGoods({ q: d.goodsTerm, cat:C.guessGoods(d.goodsTerm) || S.goods.cat });
    else if (d.goodsOpen) jump(S.goods.list[+d.goodsOpen]);
    else if (d.goodsDrop) { const [x] = S.goods.list.splice(+d.goodsDrop, 1); delete S.goods.price[C.goodsKey(x.q)]; save(); render(); }
    else if ('goodsJudge' in d) {
      const g = S.goods, q = g.q.trim();
      if (!q) { toast('위에 물건 이름을 먼저 적어 주세요.'); $('g-text').focus(); return; }
      const read = C.parseListings($('g-paste').value, 'any', C.comparisonItem(q, g.cat)); goodsPool = C.mergeListings(goodsPool, read);
      if (read.length && (/\d/.test(q) || goodsPool.some(i=>!i.why && C.variant(i.title,g.cat)))) $('g-paste').value = '';
      $('g-result').innerHTML = compareGoods(q,g,goodsPool);
    }
    else if ('again' in d) { if (b.closest('#g-result')) { goodsPool = []; $('g-result').innerHTML = ''; $('g-paste').focus(); } else { pool = []; results = null; $('d-result').innerHTML = ''; $('d-paste').focus(); } }
    else if (d.pick) take(openSlot, results.list[+d.pick]);
    else if ('bought' in d) { S.got[openSlot].bought = !S.got[openSlot].bought; popped = openSlot; update(); }
    else if ('drop' in d) { delete S.got[openSlot]; update(); }
    else if (b.id === 'reset' && confirm('찜한 매물을 모두 지울까요? 확인한 시세는 남겨 둡니다.')) { S.got = {}; S.checks = {}; results = null; pasted = ''; update(); }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'preset') {
      if (t.value === 'custom') return;
      if (!mayReplace()) { t.value = S.preset; return; }
      S.preset = t.value; S.ids = { ...C.PRESETS.find(p => p.id === t.value).parts }; S.size = 'mATX'; S.got = {}; S.checks = {}; pasted = ''; results = null; update();
    } else if (t.id === 'd-part') {
      if (S.got[openSlot] && !confirm('제품을 바꾸면 찜한 매물이 빠집니다. 바꿀까요?')) { t.value = S.ids[openSlot]; return; }
      S.ids[openSlot] = t.value; delete S.got[openSlot]; pasted = ''; results = null; update();
    } else if (t.id === 'd-size') { S.size = t.value; update(); }
    else if (t.id === 'd-town') {
      const town = C.townFromUrl(t.value);
      if (!town) { toast('동네가 들어 있는 당근 주소가 아닙니다.'); return; }
      S.town = town; update(); toast('이제 내 동네로 검색합니다.');
    }
    else if (t.dataset.level) { S.level = +t.dataset.level; update(); }
    else if (t.dataset.own) { S.own[t.dataset.own] = t.value; update(); }
    else if (t.dataset.check) { S.checks[t.dataset.check] = t.checked; save(); }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'h-text') modelPanel('h-models',t.value);
    else if (t.matches('input[data-price]')) {
      const price = +t.value*10000, mid = +t.dataset.price, label = t.dataset.label;
      const delta = Math.round(price - mid);
      t.closest('label').nextElementSibling.textContent = price > 0 ? delta ? `${label}보다 ${won(Math.abs(delta))} (${Math.abs(delta/mid*100).toFixed(1)}%) ${delta<0?'저렴':'비쌈'}` : `${label}과 같습니다.` : '';
    }
    else if (t.id === 'd-paste') pasted = t.value;
    else if (t.id === 'g-text') setGoods({ q: t.value, cat: C.guessGoods(t.value) || S.goods.cat });
    else if (t.id === 'g-max') { const n = Number(t.value.replace(/[^\d.]/g, '')); setGoods({ max: n > 0 && n < 100000 ? Math.round(n * 10000) : 0 }); }
    else if (t.id === 'q-text') { renderQuick(); fillNumber(t.value); }
    else if (t.id === 'f-number') $('f-found').textContent = '';
    else if (t.id === 'own-text') {
      const found = C.detectSpec(t.value), names = Object.keys(found).map(s => slotOf(s).label);
      if (names.length) { S.own = { ...S.own, ...found }; renderOwn(); update(); toast(`채운 항목: ${names.join(', ')}`); }
    } else if (t.id === 'budget') {
      const n = Number(t.value.replace(/[^\d.]/g, ''));
      if (n > 0 && n < 10000) { S.budget = Math.round(n * 10000); save(); renderSky(); }
    }
  });
  $('budget').addEventListener('blur', () => { renderBuild(); renderDetail(); });
  document.addEventListener('submit', e => {
    if (e.target.id === 'h-form') {
      e.preventDefault();
      const q = $('h-text').value.trim(); if (!q) { $('h-text').focus(); return; }
      $('h-text').value = ''; $('h-models').hidden = true; $('h-text').blur(); jump({ q, cat: C.guessGoods(q), max: 0 }); return;
    }
    if (e.target.id !== 'd-manual') return;
    e.preventDefault();
    const f = new FormData(e.target), n = Number(String(f.get('price')).replace(/[^\d.]/g, ''));
    if (!(n > 0 && n < 10000)) { toast('가격을 만 원 단위로 적어 주세요. 예: 23.5'); return; }
    take(openSlot, { title: String(f.get('title')).trim() || partOf(openSlot).name, price: Math.round(n * 10000), url: String(f.get('url')) });
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !wide.matches && document.body.classList.contains('open')) closeDetail(); });
  addEventListener('hashchange', route);
  wide.addEventListener('change', route);

  buildNeeds(); renderOwn(); renderFraud(); renderMenu(); $('own-fill').open = wide.matches; route();
  ['ask-result', 'swap-result'].forEach(id => watch.observe($(id)));
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
