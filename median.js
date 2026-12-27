// 모아 둔 매물 가격(survey.json)의 중위값을 prices.js에 넣는다: node median.js (미리 보기만: node median.js --dry)
// 규칙(2026-12-27 대표님 지시): 당근만이 아니라 번개장터, 중고나라 등 여러 곳 매물의 중위값을 시세로 쓴다. 높은 값도 낮은 값도 아니다.
const fs = require('node:fs'), path = require('node:path');
const { load } = require('./check-prices.js');
const MIN = 5; // 매물이 이보다 적으면 값을 바꾸지 않는다

const median = a => { const s = a.slice().sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const step = n => n >= 100 ? 1 : n >= 10 ? 0.5 : 0.1;
const fit = (n, how) => Number((Math[how](n / step(n) + (how === 'floor' ? 1e-9 : 0)) * step(n)).toFixed(1));

// 중위값의 절반도 안 되거나 두 배가 넘는 값은 고장품이나 잘못 적은 글이라 한 번 빼고 다시 구한다.
// 보증이 붙은 업체 중고 판매가나 새 제품값(shop)보다 비싸면 그 값을 넘지 않게 한다. 개인 매물을 그보다 비싸게 살 까닭이 없다.
function pick(item) {
  const raw = [...(item.j || []), ...(item.b || []), ...(item.d || []), ...(item.etc || [])], first = raw.length ? median(raw) : 0;
  const list = raw.filter(n => n >= first / 2 && n <= first * 2);
  if (list.length < MIN) return { price: 0, count: list.length };
  const mid = median(list), capped = item.shop > 0 && mid > item.shop;
  return { price: capped ? fit(item.shop, 'floor') : fit(mid, 'round'), count: list.length, mid, capped };
}
module.exports = { pick, median };

if (require.main === module) {
  const file = path.join(__dirname, 'prices.js'), survey = JSON.parse(fs.readFileSync(path.join(__dirname, 'survey.json'), 'utf8'));
  let src = fs.readFileSync(file, 'utf8'); const { man } = load(src), few = [];
  for (const [id, item] of Object.entries(survey.items)) {
    if (!(id in man)) { console.error(`${id}: 시세표에 없는 부품입니다.`); process.exit(1); }
    const r = pick(item); if (!r.price) { few.push(`${id}(${r.count}개)`); continue; }
    console.log(`${id}: ${man[id]} → ${r.price} (매물 ${r.count}개${r.capped ? `, 중위값 ${r.mid}이 업체 판매가보다 비싸 낮춤` : ''})`);
    src = src.replace(new RegExp(`([\\s{,]'?${id}'?:\\s*)[\\d.]+`), `$1${r.price}`);
  }
  console.log(`\n매물이 ${MIN}개보다 적어 그대로 둔 부품: ${few.join(', ') || '없음'}`);
  if (!process.argv.includes('--dry')) fs.writeFileSync(file, src.replace(/date: '[\d-]+'/, `date: '${survey.date}'`));
}
