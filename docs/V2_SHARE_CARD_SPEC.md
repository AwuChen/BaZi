# FutureYou v2 — Share Card Design Spec

> Branch: `v2` · May 2026 · Companion: [V2_PRODUCT_SPEC.md](./V2_PRODUCT_SPEC.md)

## Purpose

The share card is the **primary growth surface** for v2. Users pay ~¥9.9, receive a manifestation report, and screenshot one or more cards to post on Threads, IG Stories, 小紅書, LINE, or group chats. Design for **one-glance impact** — comparable to K-line fortune tools, TikTok aging filters, and “future kid” couple memes — not a dense PDF of private personality text.

**North star:** A friend sees the screenshot and thinks *“I want to try this on myself.”*

---

## Card variants

| Variant | Unlock tier | Primary use | Share intent |
|---------|-------------|-------------|--------------|
| **Peak Card** (default) | Base ¥9.9 | Main viral asset after pay | “Which year is my peak?” + brag/hope on score |
| **Home Hero Card** | Base ¥9.9 | Visual wow | “This is me in my future home” |
| **Keywords Card** | Base ¥9.9 | Caption-friendly | Meme tags, identity labels |
| **Partner Card** | Full unlock | Dating/social | “Too accurate” partner sketch |
| **Affirmation Card** | Full unlock | Downtime reassurance | Soft share, less boast, more relatable |
| **Combo Card** | Base (auto-generated) | Single screenshot zone | All base fields in one 9:16 frame — **default export** |

Full-unlock cards are **optional second screenshots**; base Combo Card must stand alone as complete and viral.

### Field matrix

| Field | Peak | Home Hero | Keywords | Partner | Affirmation | Combo (base) |
|-------|:----:|:---------:|:--------:|:-------:|:-----------:|:--------------:|
| Brand lockup (EN + ZH) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Peak age callout | ✓ | — | — | — | — | ✓ |
| Mini life K-line | ✓ | — | — | — | — | ✓ |
| Potential score % | ✓ | ✓ (badge) | — | — | — | ✓ |
| Hero image (user in future home) | — | ✓ | — | — | — | ✓ |
| City / scene label (manifest, not birth) | — | ✓ | — | — | — | ✓ |
| 3–5 keyword tags | — | — | ✓ | — | — | ✓ |
| Ideal partner one-liner + icon | — | — | — | ✓ | — | — (full only) |
| Affirmation headline (≤12 words) | — | — | — | — | ✓ | — (full only) |
| CTA watermark | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| QR / short link (optional) | ✓ | ✓ | — | ✓ | — | ✓ |

**Never on any card:** birth date/time, birth city, longitude, gender, four pillars, 八字 jargon, full legal name (unless explicit opt-in), wealth/charm numeric grades, long narrative paragraphs.

---

## Layout wireframes

### A. Primary — Mobile 9:16 (1080×1920 logical)

Single-screen screenshot zone. Safe areas: 48px top (status bar), 64px bottom (IG UI overlap).

```
┌─────────────────────────────┐
│  FutureYou · 未來你          │  ← brand strip, 8% height
├─────────────────────────────┤
│                             │
│   ┌─────────────────────┐   │
│   │                     │   │  ← hero: user in future home
│   │   HERO IMAGE        │   │     52% height, rounded 20px
│   │   (generated)       │   │     gradient overlay bottom
│   └─────────────────────┘   │
│   NYC countryside · 紐約鄉郊  │  ← manifest city label only
├─────────────────────────────┤
│  PEAK AT 35 · 巔峰 35 歲      │  ← display number, large serif
│  ┌─────────────────────┐   │
│  │ ▁▂▃▅▇█▅▃▂  mini K-line │   │  ← 18% height, peak marker at 35
│  └─────────────────────┘   │
│  62% unlocked · 已開啟 62%    │  ← ring or bar, not “charm score”
├─────────────────────────────┤
│ #late bloomer #water soul   │  ← 3 tags, pill chips, 12% height
│ #free spirit                │
├─────────────────────────────┤
│ futureyou.app · 測你的未來   │  ← watermark + soft CTA, 8% height
└─────────────────────────────┘
```

**Visual hierarchy:** Hero → Peak age → K-line → Score → Tags → Brand/CTA.

### B. Square 1:1 (1080×1080) — IG feed / 小紅書

Crop-friendly; hero remains dominant.

```
┌─────────────────────────────┐
│ FutureYou · 未來你           │
│ ┌─────────────────────────┐ │
│ │      HERO (square crop)  │ │
│ └─────────────────────────┘ │
│ PEAK 35 │ K-line strip      │
│ 62% potential               │
│ tags · CTA                  │
└─────────────────────────────┘
```

Same fields as Combo Card; typography scales down ~8%; K-line becomes horizontal strip under hero.

### C. Peak-only vertical (Stories alternate)

Hero removed; K-line + peak age fill 70% for users who prefer not to show face. Same privacy rules; photo optional in product, not required on card.

### D. Full unlock — Partner Card (9:16)

```
┌─────────────────────────────┐
│ brand                       │
│ ┌─────────────────────────┐ │
│ │ silhouette / sketch slot │ │  ← illustrated partner, not real person
│ └─────────────────────────┘ │
│ "Meets at a conference"     │
│ 木型 · steady, curious      │
│ futureyou.app               │
└─────────────────────────────┘
```

### E. Full unlock — Affirmation Card (9:16)

Soft gradient background, no hero. One headline + one timing line (e.g. “Luck window opens ~35”). Max 2 lines of body copy.

---

## Typography, color, mood

### Mood

- **Taiwan product, global audience:** warm, cinematic, slightly luxe — not PRC red-fortune kitsch, not sterile Silicon Valley.
- **Manifestation energy:** hope + play; TikTok-filter spontaneity with editorial polish.
- **Bilingual by default:** English primary for EN users; Traditional Chinese (`zh-TW`) secondary line or subtitle. Same card renders both; locale picks which line is dominant.

### Type

| Role | EN | ZH | Notes |
|------|----|----|-------|
| Display / peak number | Cormorant Garamond or similar serif | Noto Serif TC | Large peak age (72–96px on 9:16) |
| UI / tags | DM Sans | Noto Sans TC | Chips, labels, CTA |
| Micro copy | DM Sans 11–12px | Noto Sans TC | Watermark, legal |

### Color (align with v1 tokens)

| Token | Hex | Use |
|-------|-----|-----|
| `--bg` | `#0f0e0c` | Card background |
| `--bg-card` | `#221f1a` | Elevated panels |
| `--text` | `#f2ebe0` | Primary copy |
| `--text-muted` | `#a89b88` | Subtitles |
| `--accent` | `#c9a227` | Peak marker, score ring, brand mark |
| `--accent-glow` | `rgba(201,162,39,0.35)` | K-line peak glow |
| `--success` | `#6b9e7a` | Upward K-line segments (optional) |
| `--water` | `#5b8fa8` | Element tag accent (“water soul”) |

**Gradients:** subtle radial gold top + warm brown bottom (see `public/styles.css` ambient). Hero image gets bottom scrim `linear-gradient(transparent, rgba(15,14,12,0.85))` for legible city label.

### K-line mini chart

- Stock-chart metaphor: horizontal age axis, vertical “life momentum” 0–1.
- **12–20 points** ages `currentAge − 5` … `peakAge + 15` (clamped 18–80).
- Current age: dim dot; **peak age: gold vertical marker + glow**.
- No axis labels except peak year; no BaZi term on card.
- Render: SVG preferred (export crisp); CSS fallback for mock.

### Keyword chips

- 3–5 tags, lowercase EN, Title Case acceptable.
- Pills: border `rgba(212,175,120,0.18)`, fill `rgba(201,162,39,0.12)`.
- Optional ZH gloss under tag in `zh-TW` mode (smaller, muted).

---

## Privacy rules (public-safe defaults)

### Safe to show

| Data | Example | Why |
|------|---------|-----|
| Peak age (integer) | 35 | Curiosity hook; not identifying |
| Potential % | 62% | Brag/hope; derived, not raw chart |
| Manifest city/region | “NYC countryside” | User chose visualization locale |
| Keywords | “late bloomer”, “water soul” | Generic archetypes |
| Generated hero image | User in scene | User consented via upload; no birth metadata burned in |
| Partner archetype | “steady, meets at conference” | Fiction sketch, not a real person |
| Affirmation timing | “window opens ~35” | Rounded, non-exact |
| Report ID (optional) | `FY-7X2K` | Support only; never show on default card |

### Never show on share surfaces

- Birth date, time, timezone, coordinates
- Birth city / hospital / “true solar time”
- Four pillars, 日主, 十神, element percentages from engine
- Full name (unless **Share with name** toggle, off by default)
- Gender, age in years (optional: show decade only if needed)
- Wealth/charm/health numeric grades
- Full report narrative or chat transcript
- Other people’s photos or partner’s real name

### Image generation

- EXIF stripped on CDN; no GPS in hero assets.
- Prompts for gen must not embed DOB strings in visible overlay text.

### User controls (v2.1+)

- **Share without photo** → Peak Card or Keywords Card only.
- **Blur face** (optional) for cautious users.
- **Download vs Share** — same asset; no extra private fields on download.

---

## OG / social preview spec

For link unfurl when users share `futureyou.app/r/{token}` (not the image itself).

| Property | Spec |
|----------|------|
| **Dimensions** | 1200×630 (OG standard); also generate 1200×1200 for platforms that square-crop |
| **Safe zone** | Keep logo + headline inside center 1000×520 |
| **Visual** | Cropped hero OR branded template with peak age + score only (no user face if token is preview-mode) |
| **Title** | `Peak at {peakAge} · {percent}% potential — FutureYou` |
| **Description** | `See your future home, life K-line, and manifestation report. 測測你的巔峰人生。` (≤155 chars) |
| **Locale** | `og:locale` `en_US` + `zh_TW` alternate |
| **Image URL** | `https://cdn.../og/{reportId}.jpg` — server-rendered from same design tokens |
| **Privacy** | OG image for logged-out preview uses **generic silhouette** or blurred hero unless user enables public link |

### Twitter / LINE

- `twitter:card` = `summary_large_image`
- Same 1200×630 asset

### App deep link caption (copy-paste helper)

After screenshot, optional in-app copy:

> My peak life hits at **35** — I'm at **62%** potential. Try yours → futureyou.app

ZH:

> 我的巔峰在 **35** 歲，潛能已開 **62%**。測測你的 → futureyou.app

---

## Export & implementation notes

| Output | Size | Format |
|--------|------|--------|
| Screenshot zone | 1080×1920 | HTML → `html-to-image` or native WebView capture |
| IG square | 1080×1080 | Center crop from combo template |
| OG | 1200×630 | Server-side render (Satori/Playwright) |

**Reference mock:** [public/v2/share-card-mock.html](../public/v2/share-card-mock.html) — static Combo Card (9:16) with placeholder data.

### API mapping (`ManifestReport` → card)

| Report field | Card field |
|--------------|------------|
| `lifePeak.peakAge` | Peak callout |
| `lifePeak.points` | Mini K-line |
| `potential.percentAchieved` | Score ring |
| `home.city` + `home.region` | Scene label |
| `home.imageUrl` | Hero |
| `keywords.tags` | Chips |
| `partner.summary` | Partner Card only |
| `affirmation.headline` | Affirmation Card only |
| `share.title` / `share.subtitle` | OG title/description |

### Share triggers (design QA)

Before shipping, card must pass at least one:

1. **Funny / absurd** — unexpected keyword combo or scene detail.
2. **Too accurate** — partner or home detail feels specific (full tier).
3. **Socially boastable** — high score or impressive peak timing.
4. **Visual wow** — hero image quality carries the card alone.

Fail if the card reads like a private personality report or astrology homework.

---

## Checklist

- [x] Card variants defined (base vs full)
- [x] 9:16 and 1:1 wireframes
- [x] Field matrix per variant
- [x] Typography / color / mood
- [x] Privacy allow/deny list
- [x] OG/social preview spec
- [x] Static HTML mock (`public/v2/share-card-mock.html`)
- [ ] Render pipeline in app (WebView capture)
- [ ] OG server template
- [ ] A/B: Combo vs Peak-only default share
