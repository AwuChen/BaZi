# Gold reports

Reference answers for prompt tuning. Start with **`ref-001`**.

## ref-001

| Field | Value |
|-------|--------|
| DOB | 1997-12-30 15:29 |
| Place | Taipei |
| Gender | male |
| Pillars | 丁丑 壬子 丙午 丙申 ✓ (see `npm run verify`) |
| Peak 大运 | 丙午 ages 58–67 (favorable) |
| Location | New York (primary) |

**Gold file:** [`fixtures/ref-001.json`](fixtures/ref-001.json)  
Variation **A** = chart-accurate draft for Ta to refine. B/C empty for alternate tones.

## Workflow

```bash
# 1. Verify chart matches reference
npm run verify

# 2. Ta edits gold in fixtures/ref-001.json (variation A)

# 3. Generate AI report + side-by-side compare
npm run compare -- ref-001

## `--suggest` output

**Current** = existing rule in `manifest.md` (Read from chart table) — pulled from the file, not from AI report.

**Suggested** = new **instruction** for that table cell. Report copy and Ta gold text are rejected automatically.
# 6. Re-run compare until Ta passes
```

## Scoring (optional)

Add to `ref-001.json` → `"scores"` array:

```json
{ "section": "future_home", "score": 2, "note": "wrong city" }
```

Pass gate: overall ≥ 4, no section ≤ 2.
