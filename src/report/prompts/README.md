# Report prompts

One markdown file per report type. The API and CLI load these by `reportType`.

| File | Type | Purpose |
|------|------|---------|
| `manifest.md` | `manifest` | Default manifestation report (10 sections) |

To add a type (e.g. `decision` for PhD/crossroads):

1. Add section list in `../sections.ts` → `REPORT_TYPES`
2. Create `decision.md` with section-specific BaZi mapping
3. Tune independently against Ta's gold answers
