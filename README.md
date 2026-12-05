# ziwei-doushu — Zhanyan School Branch

A maintained branch of [Renhuai123/ziwei-doushu](https://github.com/Renhuai123/ziwei-doushu)
(MIT), adapting the chart-casting engine to the **Zhanyan (占验派) school**
conventions used by my analysis workflow, and adding tooling that connects
the engine to an LLM-based chart-reading pipeline.

## What this branch changes

Upstream is the casting *fact layer*; my analysis skill is the
*interpretation layer*. This branch is the seam between them — deliberately
small (3 files, +134/−2):

1. **Geng-stem Four Transformations, Zhanyan convention**
   (`lib/ziwei/constants.ts`). The Geng (庚) row of `SI_HUA_TABLE` follows
   the Zhanyan school — 天同 as the 科 transformation and 天相 as the 忌
   transformation ("庚阳武同相") — instead of the mainstream table
   (太阴/天同), matching the settings of the charting software and the
   analysis skill this engine feeds.
2. **Single source of truth for natal transformations**
   (`lib/ziwei/algorithm.ts`). The underlying iztro library hardcodes the
   mainstream mutagen table, which silently disagreed with the patched
   constants. A post-generation pass now recomputes the natal Four
   Transformations from `SI_HUA_TABLE`, so natal, decade and annual
   transformations all derive from one table.
3. **Skill transcription table CLI** (`tools/skill-table.ts`). Renders a
   generated chart into the twelve-palace transcription table (Markdown)
   consumed by the analysis skill, with a settings snapshot header and a
   verification-status declaration: engine output is a *draft* until it
   passes the skill's verification gate against a reference chart.

## Verification

Before adopting the engine as the fact layer, I validated it with a fully
independent reimplementation — a separate calendar library (Python
`lunardate`) plus hand-coded classical formulas, sharing zero code with
the repository. Across 310 charts (300 random, 1950–2026, plus 10 edge
cases), all eight layers matched 310/310: calendar conversion, life/body
palaces, five-element bureau, Ziwei placement, all fourteen major stars,
and natal Four Transformations. Star placements also matched the original
iztro library 4,340/4,340. The verification harness lives in `verify/`
(`dump_charts.ts`, `check_independent.py`, `compare_iztro.ts`).

Note: the 310-chart validation covers the upstream engine core with the
mainstream transformation table. The Zhanyan Geng-row change above is a
school-convention switch, applied on top of that verified core.

## License

MIT, as upstream. Original copyright: © 2026 紫微研究 (see `LICENSE`).
Datasets distributed via upstream Releases are under their own
`DATASET-LICENSE` and are not bundled here.
