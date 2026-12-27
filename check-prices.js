// 시세를 갱신한 뒤 올리기 전에 돌린다: node check-prices.js
// 마지막으로 저장한 시세표와 비교해 바뀐 값을 보여 주고, 이상하면 실패로 끝난다.
const { execFileSync } = require('node:child_process');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const LIMIT = 0.3; // 일주일에 30% 넘게 바뀐 값은 조사 실수일 수 있어 저절로 올리지 않는다. 1만 원 이하 변화는 괜찮다.

const load = src => { const box = {}; vm.runInNewContext(src, { window: box }); return box.PRICES; };
function compare(old, now, today) {
  const bad = [], rows = [];
  if (now.date !== today) bad.push(`date가 오늘(${today})이 아니라 ${now.date}입니다.`);
  for (const id of new Set([...Object.keys(old.man), ...Object.keys(now.man)])) {
    const a = old.man[id], b = now.man[id];
    if (!(b > 0)) { bad.push(`${id}: 값이 없거나 숫자가 아닙니다.`); continue; }
    if (a === undefined || a === b) continue;
    const r = b / a - 1; rows.push(`${id}: ${a} → ${b} (${r > 0 ? '+' : ''}${Math.round(r * 100)}%)`);
    if (Math.abs(r) > LIMIT + 1e-9 && Math.abs(b - a) > 1) bad.push(`${id}: ${a} → ${b}, 30% 넘게 바뀌었습니다. 이전 값으로 되돌리고 HANDOFF.md에 적으세요.`);
  }
  for (const id of now.guess) if (!(id in now.man)) bad.push(`guess의 ${id}가 시세표에 없습니다.`);
  return { bad, rows };
}
module.exports = { compare, load };

if (require.main === module) {
  const old = load(execFileSync('git', ['show', 'HEAD:prices.js'], { cwd: __dirname, encoding: 'utf8' }));
  const now = load(fs.readFileSync(path.join(__dirname, 'prices.js'), 'utf8'));
  const { bad, rows } = compare(old, now, new Date().toLocaleDateString('sv'));
  console.log(rows.length ? `바뀐 값 ${rows.length}개\n${rows.join('\n')}` : '바뀐 값이 없습니다.');
  if (bad.length) { console.error(`\n올리면 안 됩니다.\n${bad.join('\n')}`); process.exit(1); }
  console.log('\n이상 없습니다.');
}
