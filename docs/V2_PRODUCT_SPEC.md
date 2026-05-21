# FutureYou v2 — Product Spec

> Branch: `v2` · Synthesized from research discussion · May 2026

## One-line pitch

**A shareable manifestation report** — see your peak-life self (home, face, partner, score) in 5 minutes, pay ~$9.9, screenshot and send to friends. Chatbot is the upsell, not the hook.

## Positioning

| We are | We are not |
|--------|------------|
| Cheap, fun, viral (TikTok-filter energy) | Serious life coaching or mentorship |
| Report-first, chat-second | Chat-first product |
| Manifestation + divination as **visual imagination fuel** | Accurate prediction or therapy replacement |
| Taiwan-branded, EN + ZH | China-only BaZi tool |

**Core insight:** People share things that are **funny**, **"too accurate"**, or **socially boastable** — not dense personality text they consider private.

---

## User cycle (growth loop)

```
Read post / friend share
    → Answer reflective questions (already valuable)
    → Pay gate (~$9.9)
    → Visual manifestation report (screenshot-worthy)
    → Share → friend enters cycle
    → Optional: subscribe to preset chatbot for follow-up questions
```

---

## Step 1 — Research (before heavy build)

See [V2_RESEARCH_AGENDA.md](./V2_RESEARCH_AGENDA.md) for full tracks.

1. **Manifestation reports** — What do they look like? Why hasn't anyone done a "manifestation report" yet?
2. **Divination systems** — BaZi vs Western vs Vedic vs Japanese (六曜); specificity, cross-cultural accuracy claims, pick default system(s)
3. **Shareability** — What do people post from 占卜? Review 测测 and similar apps for likes/dislikes

---

## Step 2 — Output (design from the end)

**What does the user see after paying?** This is the highest priority.

### Must-have report elements

| Element | Why | Share trigger |
|---------|-----|---------------|
| **Peak age / life K-line** | "Which year is my best?" — curiosity hook like K-line fortune tool | Chart screenshot, peak year callout |
| **Potential score** | e.g. "At 28 you've reached 60% of your potential; full bloom ~age 35" | Brag if high; hope if low |
| **You in your future home** | Not a stock house — *you* in the scene, with specific details (city, garden, pool, family photos on walls) | Primary viral asset |
| **Aged / peak self portrait** | Upload photo → generate peak-age face (not always +40; use chart peak) | Face filter energy |
| **Keywords / tags** | 3–5 memorable labels ("free spirit", "water element", "late bloomer") | Caption-friendly |
| **Ideal partner sketch** | Specific enough to intrigue ("meets at a conference", element/type) | Dating/social posts |
| **Affirmation block** | "It's okay to rest now — your luck window opens in…" | Downtime reassurance |
| **Disadvantage → advantage** | One "bad luck" pattern + how to flip it (e.g. 犯口舌 → influencer career) | Feels personalized, not generic praise |

### Tiered unlock (pricing sketch)

| Tier | Price (target) | Unlocks |
|------|----------------|---------|
| Base report | ¥9.9 / $1.99 | Home scene + peak age + score + keywords |
| Full manifest | ¥19.9–99 | Partner, career narrative, all scenes (office, studio, retirement) |
| Chat credits | ¥9.9 per pack | Preset questions only |

### What NOT to lead with

- Long text personality overview (privacy, not shareable)
- Wealth/ charm numeric grades (unless absurdly high)
- Open-ended chat as the paid product

### Narrative > data dump

Report must **tell a story** that makes the user feel:
- "I deserve a better life / partner"
- "There's no wrong path — every choice leads somewhere good"
- "This phase is temporary"

Structured chart data feeds the narrative; it is not the deliverable.

---

## Step 3 — Input (manifestation survey)

### Principles

- **Reflective process is part of the product** — filling the form should already help (like good MBTI questions)
- **Sunk cost → conversion** — enough effort that paying to see the report feels natural
- **Not too simple, not too heavy** — photo upload + birth data + themed questions
- **Real-time feedback** — slider/lean indicator as they answer ("leaning toward creative path…")

### Input categories

1. **Birth data** — DOB, time, location (existing BaZi pipeline)
2. **Photo** — for peak-age / in-scene generation
3. **Manifestation intents** — home, partner, career, retirement, travel, community
4. **Current state hooks** — unsatisfied with life/partner? big decision pending? (drives reassurance tone)
5. **Optional free-text** — but prefer taps/sliders over blank boxes

### Pre-set manifestation prompts (examples from case study)

- Communication, networking, influence, media, travel, flexible income, charity, jewelry/aesthetics, retirement at ~45, farm/community with friends, investor path, no rigid 9–5

---

## Step 4 — Report → Chatbot conversion

Chatbot is **not** the initial sell. It solves:

- Unanswered scope from the report (family, timing, compatibility)
- **Preset question buttons** — user lying in bed tapping, not typing good questions
- Anxiety moments (Harvard admission, relationship timing, business partner fit)

### Preset chat categories

| Category | Example prompts |
|----------|-----------------|
| Compatibility | Business partner fit, romantic partner fit |
| Timing | When to marry, when shop opens, when peak hits |
| Relationship | Conflict avoidance, ideal partner traits, who you attract |
| Career / decision | PhD or not, stay or leave, right industry |
| Affirmation | "Will I get it?" / downtime reassurance |
| Bad luck | What causes it, how to avoid, flip disadvantage |

### Referral hook for chat

Share report → unlock free chat trial (referral mechanic TBD).

---

## Step 5 — Case studies

See [V2_CASE_STUDIES.md](./V2_CASE_STUDIES.md) — **Awu** (manifestor, primary persona) and **Spark** (decision-tool persona, secondary).

Run both flows end-to-end as design fixtures before onboarding external users.

---

## Divination backend (v2 decision pending research)

- BaZi remains the **default engine** (already built, location + peak timing)
- Evaluate: user-selectable system (BaZi / Western / Vedic / 六曜) → different visual flavor?
- Research claim: "foreigners can't use Asian astrology accurately" — validate before multi-system launch
- Chart powers **peak age**, **luck windows**, **elemental aesthetics** for image gen prompts — not shown as jargon to user

---

## Visual / tech notes

- **Generated images** strongly preferred over "here's a prompt, go use Gemini"
- If gen is expensive: one hero image (you in your home) + rich text for rest
- Report layout: **mobile-first, single-screen screenshot zones**
- OG/social preview must look good without login

---

## Success metrics (v1 of v2)

- **>100 paid reports** (benchmark: ¥9.9 × 100 ≈ ¥990 / ~$140)
- Share rate per completed report
- Report → chat conversion
- Qualitative: "funny enough to share" OR "so accurate I sent it to my partner"

---

## v1 → v2 migration

| v1 (main) | v2 (this branch) |
|-----------|------------------|
| Birth → Chart → Path → Chat | Questions → Preview → Pay → **Report** → Share → Chat upsell |
| Chart review step for enthusiasts | Chart as hidden engine; optional "geek mode" expand |
| Fixed "40 years ahead" | **Peak age from 大运** (人生K线) |
| Text personas | Visual manifestation + narrative |
| Open chat | Preset question chat |

Existing `src/bazi/*`, chart builder, and LLM assembly remain the **engine layer** under `src/v2/`.
