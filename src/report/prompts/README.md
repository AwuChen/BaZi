# Report prompts

One markdown file per report type. The API and CLI load these by `reportType`.

| File | Type | Purpose |
|------|------|---------|
| `manifest.md` | `manifest` | v3.2 tri-system 全盛时期 report (10 sections) |

Input appendix: **八字 + 西方占星 + 吠陀占星 + 问卷**.

To add a type:

1. Add section list in `../sections.ts` → `REPORT_TYPES`
2. Create prompt file with section-specific tri-system mapping
3. Regenerate and compare output in prompt-coach
