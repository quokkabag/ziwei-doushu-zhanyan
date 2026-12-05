#!/usr/bin/env python3
"""
独立复核脚本（与仓库代码无共享实现）：
- 农历换算：Python `lunardate`（独立历表实现），仓库用 lunar-javascript，两套代码互校。
- 命宫/身宫：古法「寅起正月，顺数生月，逆数生时为命宫 / 顺数生时为身宫」。
- 宫干：五虎遁。五行局：命宫干支纳音取局（水二/木三/金四/土五/火六）。
- 紫微定位：补数法——局数除日数取商，余数补足局数倍数，补数奇则逆行补数、
  偶则顺行补数（整除不补）。
- 十四主星：紫微星系逆行固定偏移 + 天府星系顺行固定偏移，天府由紫府寅申轴对称得。
- 生年四化：通行四化表（甲廉破武阳 … 癸破巨阴贪）逐项对。
输入：charts.json（仓库 generateChart 的输出转储）。输出：各层通过率与全部不一致明细。
"""
import json, sys
from lunardate import LunarDate

BR = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']

# 纳音五行（60甲子按对分组，共30组）
NAYIN = ['金','金','火','火','木','木','土','土','金','金',
         '火','火','水','水','土','土','火','火','木','木',
         '水','水','土','土','火','火','木','木','土','土',
         '金','金','水','水','土','土','木','木','金','金',
         '火','火','水','水','土','土','木','木','金','金',
         '水','水','木','木','土','土','火','火','木','木']
# 上表按 (甲子乙丑=金, 丙寅丁卯=火, ...) 每对同值；展开为逐年核对在下方用 pair 法重算
NAYIN_PAIR = ['金','火','木','土','金','火','水','土','金','木',
              '水','土','火','木','水','金','火','木','土','金',
              '火','水','土','金','木','水','土','火','木','水']
JU = {'水':2,'木':3,'金':4,'土':5,'火':6}

SIHUA = {  # 年干 -> [禄,权,科,忌]（通行表）
 '甲':['廉贞','破军','武曲','太阳'], '乙':['天机','天梁','紫微','太阴'],
 '丙':['天同','天机','文昌','廉贞'], '丁':['太阴','天同','天机','巨门'],
 '戊':['贪狼','太阴','右弼','天机'], '己':['武曲','贪狼','天梁','文曲'],
 '庚':['太阳','武曲','太阴','天同'], '辛':['巨门','太阳','文曲','文昌'],
 '壬':['天梁','紫微','左辅','武曲'], '癸':['破军','巨门','太阴','贪狼'],
}
STEMS = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸']

def nayin_element(stem, branch):
    # CRT 求 60 甲子序号
    for n in range(60):
        if n % 10 == stem and n % 12 == branch:
            return NAYIN_PAIR[n // 2]
    raise ValueError

def ziwei_pos(day, ju):
    if day % ju == 0:
        return (2 + day // ju - 1) % 12
    q = -(-day // ju)          # 向上取商
    b = q * ju - day           # 补数
    base = (2 + q - 1) % 12
    return (base - b) % 12 if b % 2 == 1 else (base + b) % 12

def main_stars(z):
    """由紫微地支推十四主星落宫：{星名: 地支idx}"""
    out = {}
    for name, off in [('紫微',0),('天机',-1),('太阳',-3),('武曲',-4),('天同',-5),('廉贞',-8)]:
        out[name] = (z + off) % 12
    f = (4 - z) % 12  # 天府：紫府关于寅申轴对称 (z+f)%12==4
    for name, off in [('天府',0),('太阴',1),('贪狼',2),('巨门',3),('天相',4),('天梁',5),('七杀',6),('破军',10)]:
        out[name] = (f + off) % 12
    return out

def main():
    charts = json.load(open(sys.argv[1] if len(sys.argv)>1 else 'charts.json'))
    stats = {k:[0,0] for k in ['lunar','yearGZ','mingShen','palaceStems','ju','ziwei','mains','sihua']}
    problems = []
    def chk(layer, cond, msg):
        stats[layer][1] += 1
        if cond: stats[layer][0] += 1
        elif len(problems) < 40: problems.append(f"[{layer}] {msg}")
    for c in charts:
        tag = f"{c['year']}-{c['month']}-{c['day']} h{c['hour']} {c['gender']}"
        ld = LunarDate.from_solar_date(c['year'], c['month'], c['day'])
        raw_m, raw_d, leap = ld.month, ld.day, bool(ld.is_leap_month)
        # 仓库默认 split 闰月口径：闰月前半归本月、后半归下月
        eff_y, eff_m = ld.year, raw_m
        if leap and raw_d > 15:
            eff_m = raw_m + 1
            if eff_m > 12: eff_m, eff_y = 1, eff_y + 1
        chk('lunar', (eff_y, eff_m, raw_d) == (c['lunarYear'], c['lunarMonth'], c['lunarDay']),
            f"{tag}: 独立历表 {eff_y}/{eff_m}/{raw_d}(闰={leap}) vs 仓库 {c['lunarYear']}/{c['lunarMonth']}/{c['lunarDay']}")
        ys, yb = (eff_y - 4) % 10, (eff_y - 4) % 12
        chk('yearGZ', (ys, yb) == (c['yearStem'], c['yearBranch']), f"{tag}: 年干支独立推 {ys},{yb} vs 仓库 {c['yearStem']},{c['yearBranch']}")
        month_palace = (2 + eff_m - 1) % 12
        ming = (month_palace - c['hour']) % 12
        shen = (month_palace + c['hour']) % 12
        chk('mingShen', (ming, shen) == (c['mingIdx'], c['shenIdx']), f"{tag}: 命/身独立推 {BR[ming]}/{BR[shen]} vs 仓库 {c['ming']}/{c['shen']}")
        yin_stem = {0:2,5:2, 1:4,6:4, 2:6,7:6, 3:8,8:8, 4:0,9:0}[ys]  # 五虎遁
        stems_ok = all(c['stems'][BR[b]] == (yin_stem + (b - 2) % 12) % 10 for b in range(12))
        chk('palaceStems', stems_ok, f"{tag}: 十二宫干与五虎遁不符")
        ming_stem = (yin_stem + (ming - 2) % 12) % 10
        ju = JU[nayin_element(ming_stem, ming)]
        chk('ju', ju == c['ju'], f"{tag}: 局独立推 {ju} vs 仓库 {c['ju']}({c['juName']})")
        z = ziwei_pos(raw_d, ju)
        chk('ziwei', z == c['ziweiIdx'], f"{tag}: 紫微独立推 {BR[z]} vs 仓库 {c['ziwei']} (农历{eff_m}月{raw_d}日 {ju}局)")
        expect = main_stars(z)
        got = {}
        for bname, stars in c['mains'].items():
            for s in stars: got[s] = BR.index(bname)
        chk('mains', expect == got, f"{tag}: 十四主星落宫不符 独立={ {k:BR[v] for k,v in expect.items()} } 仓库={ {k:BR[v] for k,v in got.items()} }")
        exp_sh = {}
        for i, name in enumerate(SIHUA[STEMS[ys]]): exp_sh[name] = '禄权科忌'[i]
        chk('sihua', exp_sh == c['sihua'], f"{tag}: 四化独立表 {exp_sh} vs 仓库 {c['sihua']}")
    print(f"样本命盘：{len(charts)} 张（随机 300 + 边缘 10）\n")
    for k,(ok,tot) in stats.items():
        print(f"{k:12s} {ok}/{tot}  {'✅' if ok==tot else '❌'}")
    if problems:
        print("\n不一致明细（最多40条）："); [print(" ", p) for p in problems]
    else:
        print("\n全部层面零不一致。")

if __name__ == '__main__':
    main()
