import { generateChart } from '../repo/lib/ziwei/algorithm';

// deterministic pseudo-random (LCG) so the run is reproducible
let seed = 20261104;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

type Case = { year:number; month:number; day:number; hour:number; gender:'male'|'female' };
const cases: Case[] = [];
// 300 random cases 1950-2026, day 1-28 to always exist
for (let i=0;i<300;i++){
  cases.push({ year: 1950+Math.floor(rnd()*77), month: 1+Math.floor(rnd()*12), day: 1+Math.floor(rnd()*28), hour: Math.floor(rnd()*12), gender: rnd()<0.5?'male':'female' });
}
// edge cases: leap-month years, lichun boundary, zi hours, month ends
const edge: Case[] = [
  {year:2023,month:3,day:22,hour:0,gender:'female'}, // day after leap-2nd-month start (2023 leap Feb lunar)
  {year:2023,month:4,day:5,hour:11,gender:'male'},   // inside lunar leap Feb
  {year:2025,month:7,day:25,hour:6,gender:'female'}, // 2025 leap Jun start approx
  {year:2020,month:5,day:23,hour:3,gender:'male'},   // 2020 leap Apr
  {year:2004,month:2,day:4,hour:11,gender:'male'},   // lichun day hai hour
  {year:2004,month:2,day:4,hour:1,gender:'female'},  // lichun day chou hour
  {year:1990,month:1,day:1,hour:0,gender:'male'},
  {year:2000,month:2,day:29,hour:5,gender:'female'}, // leap year Feb 29 exists
  {year:1986,month:5,day:10,hour:7,gender:'male'},   // DST year (chart layer ignores clock; solar date only)
  {year:1966,month:6,day:6,hour:6,gender:'female'},
];
cases.push(...edge);

const BR = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
const out = cases.map(c=>{
  const ch = generateChart(c);
  const mains: Record<string,string[]> = {};
  const sihua: Record<string,string> = {};
  const bright: Record<string,string> = {};
  const stems: Record<string,number> = {};
  for (const p of ch.palaces){
    stems[BR[p.branch]] = p.stem;
    const ms = p.stars.filter(s=>s.type==='major');
    if (ms.length) mains[BR[p.branch]] = ms.map(s=>s.name);
    for (const s of p.stars){ if (s.siHua) sihua[s.name]=s.siHua; }
    for (const s of ms){ if (s.brightness) bright[s.name]=s.brightness; }
  }
  return { ...c, lunarYear: ch.lunarInfo.lunarYear, lunarMonth: ch.lunarInfo.lunarMonth, lunarDay: ch.lunarInfo.lunarDay,
    isLeapMonth: (ch.lunarInfo as any).isLeapMonth ?? null,
    yearStem: ch.lunarInfo.yearStem, yearBranch: ch.lunarInfo.yearBranch,
    ming: BR[ch.mingGongBranch], mingIdx: ch.mingGongBranch, shen: BR[ch.shenGongBranch], shenIdx: ch.shenGongBranch,
    ju: ch.wuxingJu, juName: ch.wuxingJuName, ziwei: BR[ch.ziweiPos], ziweiIdx: ch.ziweiPos,
    mingStem: ch.palaces.find(p=>p.branch===ch.mingGongBranch)?.stem,
    stems, mains, sihua, bright };
});
console.log(JSON.stringify(out,null,1));
