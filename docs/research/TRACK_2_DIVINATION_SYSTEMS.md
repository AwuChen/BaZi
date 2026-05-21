# Track 2 — Divination Systems Comparison

> Research week · May 2026 · Status: **draft complete**

## Core questions

1. BaZi vs Western vs Vedic vs Japanese 六曜 — strengths and specificity?
2. Should users pick a system? Different visual flavor?
3. Is "foreigners can't use Asian astrology" valid?

---

## Comparison matrix

| Criterion | BaZi (八字) | Western | Vedic (Jyotish) | Japanese (六曜) |
|-----------|-------------|---------|-----------------|-----------------|
| **Peak / luck timing** | ★★★★★ 大运 (10-yr cycles) | ★★★ Transits, profections, solar return | ★★★★★ Dashas (planetary periods) | ★ Daily only — no life peak |
| **Location / direction** | ★★★★★ 用神方位, 驿马 | ★★ Relocation charts | ★★★ Bhava charts | ✗ Not applicable |
| **Partner / compatibility** | ★★★★ 合盘 | ★★★★ Synastry | ★★★★ Kuta matching | ✗ Not applicable |
| **Career / wealth timing** | ★★★★ 财官运 | ★★★ 10th house transits | ★★★★ 10th lord dasha | ✗ |
| **Visual branding** | ★★★★★ K-line, five elements | ★★★★ Zodiac wheel | ★★★ Nakshatra, dasha timeline | ★★ Calendar luck days |
| **TW / global EN fit** | ★★★★ (needs localization) | ★★★★★ | ★★★ Rising curiosity | ★★ Niche / daily planner |
| **Specificity of output** | Very high (year-level) | Medium-high (psychological) | Very high (event timing) | Low (day-level) |
| **Existing v1 code** | ★★★★★ Built | ✗ | ✗ | ✗ |

Sources: [Nova Masters BaZi vs Western](https://novamastersconsulting.com/how-accurate-is-bazi-compared-to-western-astrology/), [Whisper Oracle Stack](https://blog.whisper.day/divination/bazi/oracle-stack-layering-systems/), [Era Zine cultural comparison](https://www.era-zine.com/post/cultural-astrology-western-vs-vedic-vs-chinese-systems)

---

## System profiles

### BaZi (八字) — **recommended default**

**Strengths for FutureYou v2:**
- **大运** maps directly to life K-line / peak age — already in our engine
- **Location analysis** built (`locationAnalysis.primaryCity`) — powers "future home city"
- **Element + ten-god** vocabulary → keyword tags ("water soul", "late bloomer")
- **合盘** for chatbot preset "business partner / partner fit"
- Taiwan/HK/SEA cultural familiarity; EN localization feasible
- **人生K线** proved BaZi visualization goes viral globally (X 3.2M views)

**Weaknesses:**
- Requires birth **time** for hour pillar — friction for users who don't know
- "Foreigners can't use BaZi" myth may deter Western users (see below)
- Jargon risk — must hide 十神/用神 from share card

### Western astrology

**Strengths:**
- Highest global EN recognition; zodiac = instant visual language
- Strong at **psychology / personality** — good for Spark (decision-tool) persona
- Co-Star proved **text screenshot virality** (snarky notifications)

**Weaknesses:**
- No built engine in repo; weaker on **location-specific** manifestation (where you'll live)
- Peak timing less standardized than 大运 or dashas
- Saturated market (Co-Star, Sanctuary, Pattern)

**Best as:** v2.1 optional "Western flavor" toggle for EN users who reject BaZi

### Vedic (Jyotish)

**Strengths:**
- **Dasha system** = precise life-period timing (rivals 大运)
- Rising curiosity among Western wellness/spiritual audience
- Strong marriage/career event timing

**Weaknesses:**
- No engine; complex (27 nakshatras, divisional charts)
- Visual branding less meme-friendly than K-line
- "Indian peak self" aesthetic may feel gimmicky if not authentic

**Best as:** v2.2 expansion for "try your chart in Vedic" curiosity hook

### Japanese 六曜 (Rokuyō)

**Strengths:**
- Simple 6-day cycle (大安 = very lucky, 仏滅 = avoid)
- Taiwan/Japan cultural overlap

**Weaknesses:**
- **Day-level only** — no life peak, no partner, no home
- Low credibility even in Japan ([MyNavi](https://news.mynavi.jp/article/20220404-2305914/))
- Cannot power manifestation report

**Best as:** Easter egg / daily luck widget, not core engine

---

## Cross-cultural accuracy myth

**Claim:** "Foreigners can't use Asian astrology" / "BaZi doesn't work on Westerners"

**Research verdict:** **Marketing myth, not technical limitation.**

- BaZi uses **birth datetime + location**, not ethnicity
- Accuracy depends on **birth time precision** and interpreter skill, not race
- Same myth exists in reverse ("Western astrology doesn't work on Asians")
- [Whisper Oracle Stack](https://blog.whisper.day/divination/bazi/oracle-stack-layering-systems/): multiple systems can **layer** — divergence is information, not error

**Product implication:**
- Don't lead with "BaZi" in EN marketing — lead with "life K-line" / "peak year"
- Taiwan branding (FutureYou · 未來你) sidesteps PRC association without hiding system
- Optional system toggle in v2.1 satisfies curiosity ("see your Vedic peak") without blocking launch

---

## Should users pick a system?

| Option | Pros | Cons |
|--------|------|------|
| **BaZi only (launch)** | Ship fast; K-line proven; engine ready | EN users may want zodiac |
| **User picks at start** | Curiosity, replay value | 4× content/engine work; confusing UX |
| **BaZi default + "also try Western" badge** | Best of both | Needs Western engine eventually |

**Launch recommendation:** **BaZi only**, framed as "life chart" not "八字". Add Western as v2.1 **skin** (same peak age, zodiac aesthetic wrapper) before full Western engine.

---

## How each system maps to v2 report fields

| Report field | BaZi source | Western (future) | Vedic (future) |
|--------------|-------------|------------------|----------------|
| Peak age | 大运 peak period | Saturn return / profection year | Mahadasha transition |
| Potential % | Current 大运 vs peak 大运 strength | Progressed chart emphasis | Dasha lord dignity |
| Future city | 用神方位 + 驿马 + locationAnalysis | 4th house / IC line | 4th bhava |
| Keywords | Day master element, 十神 pattern | Sun/moon/rising combo | Nakshatra qualities |
| Partner sketch | 正财/正官 pattern + 合盘 | Venus/7th house | 7th lord + darakaraka |
| Bad luck → flip | 忌神 pattern | Challenging aspect | Afflicted dasha lord |

---

## Decisions (Track 2)

| Decision | Choice |
|----------|--------|
| **Launch system** | BaZi (hidden behind "life K-line" branding) |
| **User system picker** | No — v2.0 |
| **v2.1 backlog** | Western aesthetic skin; Vedic curiosity mode |
| **六曜** | Not in scope |
| **Cross-cultural messaging** | "Works from your birth data, not your background" |

See [V2_SYSTEM_DECISION_MEMO.md](./V2_SYSTEM_DECISION_MEMO.md) for one-page summary.

---

## Sources

- Nova Masters, Era Zine, Whisper Oracle Stack, Astronidan Vedic vs Western
- Rokuyō: [SNG](https://www.sng.ac.jp/sng-news/the-rokuyo-%E5%85%AD%E6%9B%9C-traditional-calendar-of-fortune/), [rokuyo.org](https://rokuyo.org/)
- Internal: `src/bazi/*`, `src/v2/report-builder.ts`
- 人生K线 as BaZi visualization proof point
