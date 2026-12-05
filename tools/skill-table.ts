/**
 * skill-table.ts — ray-zhanyan 分支工具
 * 把引擎排盘输出成 ziwei-chart-analysis skill 的十二宫抄录表（Markdown），含设置快照表头。
 *
 * 用法：
 *   npx tsx tools/skill-table.ts --year 1990 --month 6 --day 15 --hour 12 --gender male [--liunian 2026] [--name 测试盘] [--leap split]
 *   --hour 为钟表小时 0-23（自动换算时辰）；或用 --hour-branch 0-11 直接给时辰索引。
 *
 * 口径：四化=占验派（本分支已改 SI_HUA_TABLE 庚行）；亮度=斗数全书 QS 表（引擎默认）；
 * 截空/旬空=引擎双星安法，与文墨占验派排法不同（见输出注记），属已知分歧。
 */
import { generateChart, type LunarMonthPolicy } from '../lib/ziwei/algorithm';
import { getDaXianSiHua, getLiuNianSiHua } from '../lib/ziwei/sihua';
import type { Palace, Star } from '../lib/ziwei/types';

const BR = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ST = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const SIHUA_CN: Record<string, string> = { '禄': '化禄', '权': '化权', '科': '化科', '忌': '化忌' };

// type=minor 的杂曜里按煞/空论的集合；其余 minor 归辅吉列
const SHA_MINOR = new Set([
  '孤辰', '寡宿', '天哭', '天虚', '破碎', '蜚廉', '劫煞', '大耗', '天刑', '阴煞',
  '天空', '旬空', '截空', '副旬', '副截', '空亡', '截路', '天伤', '天使',
]);

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
function fmtStar(s: Star): string {
  return s.brightnessRaw ? `${s.name}${s.brightnessRaw}` : s.name;
}

const year = Number(arg('year'));
const month = Number(arg('month'));
const day = Number(arg('day'));
const gender = (arg('gender') ?? 'male') as 'male' | 'female';
const liunianYear = Number(arg('liunian') ?? new Date().getFullYear());
const leap = (arg('leap') ?? 'split') as LunarMonthPolicy;
const displayName = arg('name') ?? '未命名';
const hourBranch = arg('hour-branch') != null
  ? Number(arg('hour-branch'))
  : Math.floor(((Number(arg('hour') ?? 12) + 1) % 24) / 2);

const chart = generateChart({ year, month, day, hour: hourBranch, gender }, { leapMonth: leap });
const palaces: Palace[] = [...chart.palaces].sort((a, b) => a.branch - b.branch);
const palaceByBranch = new Map(palaces.map((p) => [p.branch, p]));
const starPalace = new Map<string, Palace>();
for (const p of palaces) for (const s of p.stars) starPalace.set(s.name, p);

// 流年
const ln = getLiuNianSiHua(liunianYear);
const lnBranch = ((liunianYear - 4) % 12 + 12) % 12; // 年支：2024=辰(4)，(year-4)%12 → branch index
const lnMingPalace = palaceByBranch.get(lnBranch);
// 当前大限（虚岁）
const virtualAge = liunianYear - year + 1;
const curDx = chart.daXians.find((d) => virtualAge >= d.startAge && virtualAge <= d.endAge);
const curDxPalace = curDx ? palaceByBranch.get(curDx.palaceBranch) : undefined;
const curDxSiHua = curDx ? getDaXianSiHua(chart, chart.daXians.indexOf(curDx)) : null;

const lines: string[] = [];
lines.push(`# 命盘抄录表 · ${displayName}`);
lines.push('');
lines.push(`- 出生（公历）：${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${BR[hourBranch]}时（时辰索引 ${hourBranch}），${gender === 'male' ? '男' : '女'}`);
lines.push(`- 农历：${chart.lunarInfo.lunarYear}年${chart.lunarInfo.lunarMonth}月${chart.lunarInfo.lunarDay}日；年干支 ${ST[chart.lunarInfo.yearStem]}${BR[chart.lunarInfo.yearBranch]}；${chart.yinYangGender ?? ''}`);
lines.push(`- 命宫 ${BR[chart.mingGongBranch]}，身宫 ${BR[chart.shenGongBranch]}，${chart.wuxingJuName}；命主 ${chart.mingZhu ?? '—'}，身主 ${chart.shenZhu ?? '—'}`);
lines.push('');
lines.push('## 设置快照');
lines.push('');
lines.push('- 排盘来源：ziwei-doushu 引擎 ray-zhanyan 分支（本地生成，非文墨盘面；文墨为最终事实源）');
lines.push('- 出盘来源与验证状态：引擎出盘·未验证（按 skill 出盘验证门，须与文墨天机核对关键项后方可作盘面事实；未验证前只作草稿，不得据以解释）');
lines.push('- 四化口径：占验派（庚阳武同相，本分支已改表，与文墨天机现行设置一致）');
lines.push('- 星曜亮度依据：斗数全书 QS 表（引擎默认，与文墨设置同源）');
lines.push('- 截空旬空排法：引擎双星安法 ⚠️ 与文墨占验派排法不同——截空/旬空落宫差一位，引擎另有副截/副旬；对照文墨时按已知分歧处理');
lines.push(`- 闰月处理：${leap}（引擎参数）；子时划分：引擎默认（未启用真太阳时联动）`);
lines.push('- 真太阳时：关（按钟表时辰排盘，未做经度修正）');
lines.push('');
lines.push('## 十二宫抄录表');
lines.push('');
lines.push('| 地支 | 绝对宫名 | 宫干 | 主星/亮度 | 辅吉 | 煞空 | 本命四化 | 大限信息 | 流年信息 | 叠宫/备注 |');
lines.push('|---|---|---|---|---|---|---|---|---|---|');

for (const p of palaces) {
  const majors = p.stars.filter((s) => s.type === 'major').map(fmtStar);
  const lucky = p.stars.filter((s) => s.type === 'lucky' || (s.type === 'minor' && !SHA_MINOR.has(s.name))).map(fmtStar);
  const sha = p.stars.filter((s) => s.type === 'sha' || (s.type === 'minor' && SHA_MINOR.has(s.name))).map(fmtStar);
  const natal = p.stars.filter((s) => s.siHua).map((s) => `${s.name}${SIHUA_CN[s.siHua!] ?? ''}`);
  const dx = chart.daXians.find((d) => d.palaceBranch === p.branch);
  const dxInfo = dx ? `${dx.startAge}~${dx.endAge}岁 ${ST[p.stem]}${BR[p.branch]}` : '';
  const lnTransformsHere: string[] = [];
  for (const [k, starName] of Object.entries(ln.transforms)) {
    if (p.stars.some((s) => s.name === starName)) lnTransformsHere.push(`${starName}${SIHUA_CN[k]}`);
  }
  const lnInfo = lnTransformsHere.length ? lnTransformsHere.join('、') : '';
  const notes: string[] = [];
  if (p.branch === chart.shenGongBranch) notes.push('身宫');
  if (curDxPalace && p.branch === curDxPalace.branch) notes.push(`当前大限命宫，叠本命${p.name}`);
  if (lnMingPalace && p.branch === lnMingPalace.branch) notes.push(`${liunianYear}流年命宫，叠本命${p.name}`);
  lines.push(`| ${BR[p.branch]} | ${p.name} | ${ST[p.stem]} | ${majors.join('、') || '（空宫）'} | ${lucky.join('、')} | ${sha.join('、')} | ${natal.join('、')} | ${dxInfo} | ${lnInfo} | ${notes.join('；')} |`);
}

lines.push('');
lines.push('## 行运层摘要');
lines.push('');
if (curDx && curDxPalace && curDxSiHua) {
  const t = curDxSiHua.transforms;
  const loc = (star: string) => { const pp = starPalace.get(star); return pp ? `${pp.name}(${BR[pp.branch]})` : '—'; };
  lines.push(`- 当前大限（${liunianYear} 年虚岁 ${virtualAge}）：${curDx.startAge}~${curDx.endAge} 岁，大限命宫在${curDxPalace.name}（${BR[curDxPalace.branch]}），宫干 ${curDxSiHua.stemName} → 大限四化：${t['禄']}化禄@${loc(t['禄'])}、${t['权']}化权@${loc(t['权'])}、${t['科']}化科@${loc(t['科'])}、${t['忌']}化忌@${loc(t['忌'])}`);
} else {
  lines.push(`- 当前大限：${liunianYear} 年虚岁 ${virtualAge}，未落在大限表范围内（童限或超限）`);
}
{
  const t = ln.transforms;
  const loc = (star: string) => { const pp = starPalace.get(star); return pp ? `${pp.name}(${BR[pp.branch]})` : '—'; };
  lines.push(`- ${liunianYear} 流年（${ln.stemName}${BR[lnBranch]}）：流年命宫在${lnMingPalace ? lnMingPalace.name : '—'}（${BR[lnBranch]}）→ 流年四化：${t['禄']}化禄@${loc(t['禄'])}、${t['权']}化权@${loc(t['权'])}、${t['科']}化科@${loc(t['科'])}、${t['忌']}化忌@${loc(t['忌'])}`);
}
lines.push('');
lines.push('> 注：本表由引擎生成，供与文墨盘面双源对照；已知分歧仅截空/旬空一组（见设置快照）。其余若与文墨不一致，按抄录错误停盘查因。');
console.log(lines.join('\n'));
