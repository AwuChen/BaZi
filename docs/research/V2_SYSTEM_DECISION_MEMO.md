# v2 System Decision Memo

> One page · May 2026 · Research week output

## Decision

**Launch FutureYou v2 on BaZi (八字), branded as "life K-line" / peak-year manifestation — not as a BaZi education product.**

## Why BaZi

1. **Engine exists** — chart builder, 大运, location analysis, ten-gods already in `src/bazi/`
2. **K-line virality proven** — 人生K线 hit 10M+ impressions using BaZi under the hood
3. **Peak timing** — 大运 gives year-level peak age for share card (core hook)
4. **Location specificity** — powers "future home city" (differentiator vs My Era / face filters)
5. **Taiwan market fit** — strong with EN localization; avoids PRC-only positioning

## Why not others (for launch)

| System | Verdict |
|--------|---------|
| Western | No engine; saturated; add as v2.1 aesthetic skin |
| Vedic | No engine; high build cost; backlog for curiosity mode |
| 六曜 | Day-level only; cannot power manifestation report |

## Branding rules

- **User-facing:** "Peak year", "life chart", "potential score", "future home"
- **Hidden:** 八字, 十神, 用神, four pillars on share card
- **Geek mode:** Optional chart expand in app for enthusiasts (v1 flow preserved)
- **Cross-cultural:** "From your birth data" — never imply ethnicity affects accuracy

## Multi-system roadmap

| Version | Feature |
|---------|---------|
| v2.0 | BaZi only |
| v2.1 | Western zodiac **skin** (same peak age, different visual) |
| v2.2 | Vedic dasha **curiosity toggle** (requires engine build) |

## Success criteria for this decision

- [ ] Awu case study: peak age feels specific, not generic +40
- [ ] Share card passes "K-line test" — friend wants to try without knowing it's BaZi
- [ ] EN copy A/B: "life chart" vs "BaZi" — track click-through

## Sign-off

Research week recommendation: **proceed with BaZi engine, manifestation report wrapper, K-line share format.**
