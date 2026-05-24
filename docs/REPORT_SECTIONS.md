# Manifest Report — Section Titles (v3.2)

> Branch: `v3.2` · Flow: **DOB + survey → tri-system charts → AI report**  
> Tune output by editing **`src/report/prompts/manifest.md`** only.

## Pipeline

```
Birth input + survey
    → 八字 + 西方占星 + 吠陀占星 (structured appendix)
    → manifest.md system prompt
    → LLM fills 10 sections (Intro + A–I)
    → compare to Ta's gold · edit prompt · repeat
```

## Section titles (fixed order)

| # | ID | Title | What it answers |
|---|-----|-------|-----------------|
| 1 | `peak_era` | **全盛时期** | Tri-system peak window, % unlocked, gap-closers |
| 2 | `personality` | **性格与心态** | Core temperament, contradictions, emotional patterns |
| 3 | `temperament` | **气质与样貌** | First impression, aesthetic type, style/brands |
| 4 | `home_city` | **房屋与城市** | Peak-era city, home details, surroundings |
| 5 | `wealth` | **钱途与丰盛** | Income sources, ceiling, timing, challenges |
| 6 | `career` | **天命事业** | Mission, edge, work mode, workplace scene |
| 7 | `partner` | **伴侣与家庭** | Partner type, meeting context, family picture |
| 8 | `spirit` | **精神与享受** | Real joy, nourishment, leisure personality |
| 9 | `misunderstood` | **被误读的地方** | 3 misread traits → superpowers + strategies |
| 10 | `ideal_day` | **日常一天** | Timeline narrative (morning → night) |

## Prompt files

| Type | File | When to use |
|------|------|-------------|
| `manifest` | `src/report/prompts/manifest.md` | v3.2 tri-system 全盛时期 report |

## Commands

```bash
npm run verify
npm run compare -- ref-001
npm run compare -- ref-001 --suggest
npm run report -- --fixture ref-001
npm run report -- --dob 1997-12-30 --time 15:29 --place Taipei --gender male
```

## Improving accuracy

1. Ta writes gold for one DOB (all 10 sections) in `docs/gold-reports/fixtures/`.
2. Run `npm run compare -- ref-001`.
3. Diff section by section in `eval-runs/ref-001/latest/compare.md`.
4. Edit **`manifest.md`** — especially the "How to use the chart" table and Voice rules.
5. Optional: `--suggest` for AI-proposed instruction patches.
6. Re-run until pass gate (overall ≥ 4, no section ≤ 2).

No fine-tuning weights — the system prompt **is** the product config.
