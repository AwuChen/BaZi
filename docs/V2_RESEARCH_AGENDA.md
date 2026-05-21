# v2 Research Agenda

Three research tracks to run **before** scaling user acquisition. Goal: identify hooks, output format, and system choice.

---

## Track 1 — Manifestation reports

**Questions**
- Why is manifestation culture so popular? What do people *need to see* to manifest?
- What does a "manifestation report" look like? Has anyone productized this?
- Text prompt handoff vs fully generated visuals — what will people pay for?

**Methods**
- Scan: manifestation apps, Pinterest/小红书 "vision board" flows, TikTok manifestation content
- Academic: visualization + future self continuity (possible psych lit)
- Competitive: anything that combines fortune + future visualization

**Deliverable**
- Mood board + 2–3 reference report layouts
- Decision: hero image count, narrative length, affirmation tone

---

## Track 2 — Divination systems

**Questions**
- BaZi, Western astrology, Vedic (Jyotish), Japanese 六曜 — strengths, specificity, audience
- Should users pick a system? Does output flavor change (e.g. "Indian peak self")?
- Cross-cultural accuracy myths (e.g. "Westerners can't use BaZi")

**Compare on**

| Criterion | BaZi | Western | Vedic | Japanese |
|-----------|------|---------|-------|----------|
| Peak / luck timing | 大运 | Transits / profections | Dashas | 六曜 |
| Location / direction | Strong | Moderate | Moderate | Weak |
| Partner / compatibility | 合盘 | Synastry | Matching | ? |
| Visual branding potential | K-line, elements | Zodiac aesthetic | Nakshatra | Calendar |
| TW/Global audience fit | High (with EN) | High | Rising curiosity | Niche |

**Deliverable**
- Pick default system for v2 launch (likely BaZi + peak K-line)
- Backlog: optional system toggle for v2.1

---

## Track 3 — Shareability & pay points

**Questions**
- What do people screenshot and post from 占卜 / fortune products?
- What do 测测 reviews praise vs criticize?
- When do people pay — boredom, anxiety, curiosity, decision crossroads?

**Documented pay hooks (from discussion)**

| Hook | Trigger moment | Example |
|------|----------------|---------|
| Peak curiosity | "Which year is my best?" | K-line tool |
| Ideal partner | Single / new relationship | Specific partner sketch |
| Compatibility | Business or romance | 合盘 report |
| Affirmation | Downtime / anxiety | "Luck comes later — rest now" |
| Decision | PhD, move, breakup | Friend's story + tailored questions |
| Boredom + fun | 5 min bathroom scroll | Face aging, funny outcome |

**Share triggers**
- Absurd wealth claim ("you'll make 10B")
- Social boast ("people near you get lucky")
- Visual wow (you in dream house)
- "Too accurate" partner description
- Inspired: "I deserve better"

**Methods**
- 测测 App Store / 小红书 reviews scrape
- Collect 20 viral fortune posts (Threads, IG, 小红书)
- Map: post format → product feature

**Deliverable**
- Share card spec (dimensions, fields, privacy-safe defaults)
- Top 5 preset chat questions by expected conversion

---

## Research output checklist

- [x] Manifestation report reference deck → [TRACK_1_MANIFESTATION.md](./research/TRACK_1_MANIFESTATION.md)
- [x] System decision memo → [V2_SYSTEM_DECISION_MEMO.md](./research/V2_SYSTEM_DECISION_MEMO.md)
- [x] Shareability matrix → [SHAREABILITY_MATRIX.md](./research/SHAREABILITY_MATRIX.md)
- [x] Share card spec + mock → [V2_SHARE_CARD_SPEC.md](./V2_SHARE_CARD_SPEC.md) · [share-card-mock.html](../public/v2/share-card-mock.html)
- [x] Pricing A/B hypothesis → [PRICING_HYPOTHESIS.md](./research/PRICING_HYPOTHESIS.md)
- [x] Track 2 divination comparison → [TRACK_2_DIVINATION_SYSTEMS.md](./research/TRACK_2_DIVINATION_SYSTEMS.md)
- [x] Track 3 shareability research → [TRACK_3_SHAREABILITY.md](./research/TRACK_3_SHAREABILITY.md)
- [ ] Awu + Spark walkthrough scripts validated against spec
- [ ] Image gen provider cost/quality test
- [ ] My Era competitive mystery shop
