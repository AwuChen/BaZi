# Manifest Report — Section Titles

> Branch: `report-prompt` · Flow: **DOB → BaZi chart → AI report**  
> Tune output by editing **`src/report/prompts/manifest.md`** only.

## Pipeline

```
Birth input (DOB, time, place, gender)
    → generateBaZiChart()     [existing v1 engine]
    → manifest.md system prompt + chart appendix
    → LLM fills 10 sections
    → compare to Ta's gold · edit prompt · repeat
```

## Section titles (fixed order)

| # | ID | Title | What it answers |
|---|-----|-------|-----------------|
| 1 | `peak_hook` | **Peak hook** | Which age/year is my life peak? (from 大运) |
| 2 | `potential_score` | **Potential score** | How much of my peak have I unlocked? Years to go? |
| 3 | `future_home` | **Future home** | Where do I live? What does the home feel like? |
| 4 | `keywords` | **Keywords** | 3–5 shareable tags |
| 5 | `partner_sketch` | **Partner sketch** | Who fits? Where might we meet? |
| 6 | `career_lifestyle` | **Career / lifestyle** | How do I work and earn? |
| 7 | `affirmation` | **Affirmation** | Permission / this phase is temporary |
| 8 | `disadvantage_flip` | **Disadvantage → flip** | One chart weakness → strength |
| 9 | `narrative` | **Narrative** | 2–3 paragraph story |
| 10 | `share_line` | **Share line** | One sentence to post |

## Prompt files (one per report type)

| Type | File | When to use |
|------|------|-------------|
| `manifest` | `src/report/prompts/manifest.md` | Default — Ta's manifestation voice |

Future types (same pattern, separate file):

- `decision.md` — PhD / crossroads framing (Awu persona)
- Add to `REPORT_TYPES` in `src/report/sections.ts`

## Commands

```bash
# CLI — generate report to terminal + optional file
npm run report -- --dob 1997-12-30 --time 15:29 --place Taipei --gender male

# API (with dev server)
POST /api/report
{ "birthInput": { "birthDate", "birthTime", "birthPlace", "gender" }, "reportType": "manifest" }
```

## Improving accuracy

1. Ta writes gold answers for one DOB (all 10 sections).
2. Run `npm run report` for same DOB.
3. Diff section by section.
4. Edit **`manifest.md`** — especially the "How to use the chart" table and Voice rules.
5. Re-run until match.

No fine-tuning weights required for v1 of this loop — the system prompt **is** the product config.
