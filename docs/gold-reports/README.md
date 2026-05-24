# Gold reports (v3.2)

Reference answers for **tri-system** prompt tuning. Start with **`ref-001`**.

## ref-001

| Field | Value |
|-------|--------|
| DOB | 1997-12-30 15:29 |
| Place | Taipei |
| Gender | male |
| Pillars | 丁丑 壬子 丙午 丙申 ✓ (`npm run verify`) |
| Peak 大运 | 丙午 ages 58–67 (favorable) |
| Location | New York (primary) |
| Input | 八字 + 西方 + 吠陀 + 问卷 |

**Gold file:** [`fixtures/ref-001.json`](fixtures/ref-001.json)  
Variation **A** = chart-accurate draft for Ta to refine. B/C empty for alternate tones.

**10 sections:** 全盛时期 · 性格与心态 · 气质与样貌 · 房屋与城市 · 钱途与丰盛 · 天命事业 · 伴侣与家庭 · 精神与享受 · 被误读的地方 · 日常一天

## Workflow

```bash
# 1. Verify chart matches reference
npm run verify

# 2. Ta edits gold in fixtures/ref-001.json (variation A)

# 3. Generate AI report + side-by-side compare
npm run compare -- ref-001

# 4. Optional: AI-suggested manifest.md patches
npm run compare -- ref-001 --suggest

# 5. Edit src/report/prompts/manifest.md → re-run until Ta passes
```

## `--suggest` output

**Current** = existing rule in `manifest.md` (How to use the chart table) — pulled from the file, not from AI report.

**Suggested** = new **instruction** for that table cell. Report copy and Ta gold text are rejected automatically.

## Output

`eval-runs/ref-001/latest/`:

| File | Purpose |
|------|---------|
| `compare.md` | Ta gold vs AI, section by section |
| `prompt-suggestions.md` | Suggested manifest.md edits (with `--suggest`) |
| `ai-report.md` | Raw LLM markdown |
| `ai-sections.json` / `gold-sections.json` | Structured section JSON |

## Scoring (optional)

Add to `ref-001.json` → `"scores"` array:

```json
{ "section": "home_city", "score": 2, "note": "wrong city" }
```

Pass gate: overall ≥ 4, no section ≤ 2.
