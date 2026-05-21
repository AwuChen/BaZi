# Track 1 — Manifestation Reports

> Research week · May 2026 · Status: **draft complete**

## Core questions

1. Why is manifestation so popular — what do people need to *see*?
2. What does a "manifestation report" look like? Has anyone productized it?
3. Prompt handoff vs fully generated visuals — what will people pay for?

---

## Findings: Why manifestation works

### Psychological mechanisms (evidence-backed)

| Mechanism | What it means for product |
|-----------|---------------------------|
| **Future self-continuity** | Vivid, specific future images increase connection to future self → better decisions, less anxiety ([Frontiers 2021 VR study](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.664687/full)) |
| **Connected but dissimilar** | Users don't need to look exactly like future self — they need to feel *linked* to a plausible version ([PLOS One 2024](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0305815)) |
| **Perspective-taking** | Answering questions *as if* already living the future (role-play) is as effective as passive visualization |
| **AI future-self chat** | Age-progressed imagery + personalized backstory reduces anxiety and increases continuity ([arXiv 2405.12514](https://arxiv.org/html/2405.12514v4)) |

**Product implication:** The survey is not filler — reflective Q&A *is* the manifestation act. The report is the **reward visualization** that crystallizes what they already started imagining.

### What people need to see (not read)

From manifestation app landscape + session insights:

| Need | Visual format | Text alone? |
|------|---------------|-------------|
| "This future is real" | Photo of *you* in the scene | ❌ Weak |
| "I can remember this" | 3–5 keyword tags | ✓ Supplement |
| "There's a timeline" | Peak age + mini chart | ✓ Strong |
| "I deserve this" | Affirmation + specific home/partner | ✓ If narrative |
| "I can share this" | Single-screen card, no private data | ❌ Needs design |

**Key insight from session:** Manifestation apps (Manifestly, Myla, Vision Board++) sell **daily rituals** — affirmations, widgets, 369 method. None sell a **one-shot "here's your manifested life" report** combining divination timing + visual scene. **Gap confirmed.**

---

## Competitive landscape

### Category A: Manifestation tools (no divination)

| Product | Model | Gap vs FutureYou |
|---------|-------|------------------|
| [Manifestly](https://manifestly.site/) | Vision boards, affirmations, widgets | User builds board themselves — no personalized report |
| [Myla](https://manifestyourlifeapp.com/) | 369 method, daily intentions, $4.99/mo | Subscription ritual, no peak-life visualization |
| Vision Board ++ / Vizzy | DIY boards, AI affirmations, lock screen widgets | Creation tool, not generated destiny report |

**Pattern:** These apps assume user already knows what to manifest. FutureYou **generates the vision** from chart + survey.

### Category B: Divination tools (no manifestation visuals)

| Product | Model | Gap vs FutureYou |
|---------|-------|------------------|
| 测测 | Star chart screenshot + text reports ¥9.9–399 | Shares chart, not *you in your future life* |
| 人生K线 (Life K-Line) | BaZi → stock-style 100-year chart | Viral format, no home/partner/face scene |
| Co-Star | Snarky push notification screenshots | Text memes, no visual life scene |

**Pattern:** Divination products share **charts or text**. None combine **K-line timing + manifestation scene + your face**.

### Category C: Future-self visuals (no divination depth)

| Product | Model | Gap vs FutureYou |
|---------|-------|------------------|
| AI Face Aging / Future You | Age filter at 20/40/60/80 | Fun but random age, no peak-from-chart |
| [My Era - Fortune Teller AI](https://apps.apple.com/ca/app/fortune-teller-ai-my-era/id6756020714) | Selfie → future luxury photos + "prophecy" | **Closest competitor** — Manifest mode + Roast mode for TikTok |
| CartoonDream | SD aging to 70–80 | Filter only |

**My Era is the benchmark to beat:** They already do selfie → future scenario + reading. Our edge: **chart-derived peak age**, BaZi/location specificity, K-line share format, and preset chat upsell.

---

## The "manifestation report" gap

**Has anyone done it?** Not as defined in our spec:

> Survey → pay → **visual report** showing peak timing + you in manifested home + partner sketch + share card

Closest partial products:
1. **人生K线** — timing visualization only
2. **My Era** — face + luxury scene, no chart peak or home specificity
3. **测测 paid reports** — text + star chart, not manifestation imagery

**Why the gap exists:**
- Image gen cost + quality was hard until 2024–25
- Divination apps think in **text reports**; manifestation apps think in **DIY boards**
- Nobody bridged "fortune timing" with "vision board output"

**Our opportunity:** First **manifestation report** powered by divination engine, optimized for screenshot share.

---

## Prompt handoff vs full generation

| Approach | Pros | Cons | Will users pay? |
|----------|------|------|---------------|
| **Give prompt, user runs in Gemini** | Cheap, no infra | Feels like homework; breaks flow | ❌ Low — "why am I paying?" |
| **One hero image generated** | Strong wow, shareable | Cost ~$0.02–0.10/image | ✓ Yes at ¥9.9 |
| **Full scene pack (home, office, partner)** | Premium tier | 3–5× cost | ✓ At ¥19.9–99 tier |
| **Text narrative only** | Cheap | Not shareable, privacy concerns | ❌ Weak conversion |

**Decision:** Generate **one hero image** (user in future home) at base tier. Include copy-paste prompt as *bonus* for power users, not the deliverable.

---

## Reference report layouts (mood board)

### Layout 1: "K-Line Hero" (primary — matches 人生K线 virality)

```
[Brand strip]
[LARGE: Peak age "35" + mini K-line with gold marker]
[Hero image: you in future home — 50% of screen]
[Score ring: 62% potential]
[3 keyword chips]
[CTA watermark]
```

**Reference:** 人生K线 X post 3.2M views; 小红书 70万 topic reads. Stock-chart metaphor is proven.

### Layout 2: "Scene First" (My Era / TikTok filter energy)

```
[Full-bleed hero image]
[Gradient overlay]
[Peak age + city label bottom-left]
[Keywords as caption strip]
```

**Reference:** Aging filters, My Era Manifest mode. Face/scene carries share if chart is secondary.

### Layout 3: "Affirmation Card" (full tier / downtime hook)

```
[Soft gradient, no face]
["It's okay to rest now"]
["Luck window opens ~age 35"]
[Minimal K-line strip]
```

**Reference:** Co-Star reassurance posts; 测测 "治愈" AI responses. For anxious users, not braggers.

---

## Decisions (Track 1)

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Hero image count (base) | **1** (home scene) | Cost vs wow balance |
| Narrative length | **≤150 words** on card; full story in app scroll | Card = screenshot; app = depth |
| Affirmation tone | Warm, permissive ("okay to rest") | Session insight: downtime reassurance converts |
| Survey role | **Product**, not gate | Reflective fill = sunk cost + real value |
| Position vs My Era | Chart peak + K-line + home specificity | Differentiate from random luxury photos |

---

## Open questions (week 2)

- [ ] My Era pricing and conversion — mystery shop the app
- [ ] Image gen provider: Gemini Imagen vs OpenAI vs Replicate — cost/quality test
- [ ] zh-TW vs zh-CN copy tone for Taiwan branding
- [ ] "Roast mode" parody variant? (My Era has it — high viral, brand risk)

---

## Sources

- Manifestly, Myla, Vision Board ++ — App Store listings (May 2026)
- 人生K线 viral analysis — [Sohu](https://m.sohu.com/a/967196027_108964), [Sina Finance](https://finance.sina.com.cn/jjxw/2026-01-03/doc-inhezczp2712381.shtml)
- Future self continuity — Frontiers, PLOS One, arXiv 2405.12514
- My Era — App Store (Manifest + Roast modes)
- Internal: V2_PRODUCT_SPEC.md, research session transcript
