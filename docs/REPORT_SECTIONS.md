# Manifest Report — Section Titles

> Flow: **DOB + survey → tri-system charts → AI report → expert review → prompt coach**

## Pipeline

```
Birth input + survey
    → 八字 + 西方占星 + 吠陀占星 (structured appendix)
    → system.md (manifestation) or manifest.md (legacy)
    → LLM fills 10 sections (Intro + A–I)
    → expert annotates report · prompt-coach · /apply on system.md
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

| Pipeline | File |
|----------|------|
| **Manifestation (primary)** | `src/manifestation/prompts/system.md` |
| Legacy v3.2 | `src/report/prompts/manifest.md` |

## Commands

```bash
npm run verify
npm run manifestation -- --dob 1998-02-13 --time 16:25 --place Taipei --gender female --survey examples/survey.json --out report.md
npm run prompt-coach -- --report report.md
```

## Improving quality

1. Generate a report (`npm run manifestation`).
2. Annotate inline: `[EXPERT: section I needs more sensory detail]`.
3. Run `npm run prompt-coach -- --report report.md` — chat, then `/propose`.
4. Review validated patches, `/apply` to update `system.md`.
5. Regenerate and repeat.

No fine-tuning weights — the system prompt **is** the product config.
