import { astro } from 'iztro';
import { generateChart } from '../repo/lib/ziwei/algorithm';
import * as fs from 'fs';
const charts = JSON.parse(fs.readFileSync(new URL('./charts.json', import.meta.url), 'utf8'));
const BR = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
let tot=0, majorSame=0, brightTot=0, brightSame=0, starSetDiffCharts=0;
const diffStars: Record<string, number> = {};
for (const c of charts.slice(0, 310)) {
  const a: any = astro.bySolar(`${c.year}-${c.month}-${c.day}`, c.hour, c.gender === 'male' ? '男' : '女', true, 'zh-CN');
  const ch = generateChart({ year: c.year, month: c.month, day: c.day, hour: c.hour, gender: c.gender });
  // major star placement
  const izMaj: Record<string, string> = {};
  const izBright: Record<string, string> = {};
  const izAll = new Set<string>();
  for (const p of a.palaces) {
    for (const s of p.majorStars) { izMaj[s.name] = p.earthlyBranch; if (s.brightness) izBright[s.name] = s.brightness; }
    for (const s of [...p.majorStars, ...p.minorStars, ...p.adjectiveStars]) izAll.add(s.name + '@' + p.earthlyBranch);
  }
  const repoAll = new Set<string>();
  for (const p of ch.palaces) {
    tot++;
    for (const s of p.stars) repoAll.add(s.name + '@' + BR[p.branch]);
    for (const s of p.stars.filter(x => x.type === 'major')) {
      if (izMaj[s.name] === BR[p.branch]) majorSame++;
      if (s.name in izBright) { brightTot++; /* repo brightness is category-mapped; compare via raw */ }
    }
  }
  const diff = [...repoAll].filter(x => !izAll.has(x)).concat([...izAll].filter(x => !repoAll.has(x)));
  if (diff.length) { starSetDiffCharts++; for (const dstr of diff) { const n = dstr.split('@')[0]; diffStars[n] = (diffStars[n] ?? 0) + 1; } }
}
console.log(`宫位样本 ${tot}，主星落宫与原版 iztro 一致数 ${majorSame}（分母=310盘×14星=4340）`);
console.log(`全星集合与原版 iztro 有差异的命盘：${starSetDiffCharts}/310`);
console.log('差异星 TOP：', Object.entries(diffStars).sort((a,b)=>b[1]-a[1]).slice(0,15));
