# FutureYou BaZi

BaZi-powered **future self** product. Branch **`report-prompt`**: DOB → chart → **manifest report** (tune one system prompt file).

## Manifest report (report-prompt)

```
DOB → generateBaZiChart() → LLM + src/report/prompts/manifest.md → 10 sections
```

| Doc | Purpose |
|-----|---------|
| [docs/REPORT_SECTIONS.md](docs/REPORT_SECTIONS.md) | Section titles + improvement loop |
| [docs/gold-reports/README.md](docs/gold-reports/README.md) | **ref-001** gold fixture + compare workflow |
| [src/report/prompts/manifest.md](src/report/prompts/manifest.md) | **Edit this** to match Ta's gold reports |

```bash
npm run verify                    # ref-001 pillars: 丁丑 壬子 丙午 丙申
npm run compare -- ref-001        # AI vs Ta gold → eval-runs/ref-001/latest/compare.md
npm run report -- --dob 1997-12-30 --time 15:29 --place Taipei --gender male
```

---

## v1 chat flow (still on this branch)

BaZi-powered **future self** chatbot foundation. Converts date/time of birth into a traditionally structured Four Pillars (八字) chart, then generates LLM-ready personas — including **best** and **worst** versions of your future self, plus aspect-specific paths (career, wealth, relationships, inner life, health).

## Why this approach

**Accurate chart first, persona second.** The chatbot doesn't guess your destiny — it reads a deterministic BaZi chart computed with:

- **True solar time** correction (longitude + timezone)
- **Solar-term precise** pillar boundaries via [`@4n6h4x0r/stem-branch`](https://github.com/h4x0r/stem-branch) (JPL-validated)
- Classical derivations: ten gods (十神), hidden stems (藏干), major luck (大运), useful/taboo gods (用神/忌神), almanac stars (神煞)

The LLM receives a structured chart summary + persona brief — not raw mysticism.

## Run the full app

```bash
cp .env.example .env
# Add at least one API key (OPENAI_API_KEY or ANTHROPIC_API_KEY)

npm run dev
# → http://localhost:3000
```

### Flow

1. **Birth** — enter DOB, time, location, target age
2. **Chart** — review Four Pillars, 用神/忌神, 大运
3. **Path** — pick future-self variant + swap LLM provider/model
4. **Chat** — talk to your future self (full system prompt on every request)

### API endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/providers` | List OpenAI/Anthropic models + config status |
| `POST` | `/api/chart` | Generate BaZi chart + variant list |
| `POST` | `/api/chat` | Send message, get LLM reply |

Provider swapping is built in — pick OpenAI or Anthropic in the UI to compare models side by side.

## Quick start (library only)

```bash
npm install
npm run example
```

## Usage

```typescript
import {
  BirthInputSchema,
  generateBaZiChart,
  buildFutureSelfBundle,
  prepareFutureSelfChat,
  createChatSession,
} from "./src/index.js";

const input = BirthInputSchema.parse({
  birthDate: "1990-05-15",
  birthTime: "14:30",
  timezone: "Asia/Taipei",
  longitude: 121.565, // degrees east — required for true solar time
  gender: "male",
  name: "Alex",
});

// Chart at current age + 40 years (default product behavior)
const chart = generateBaZiChart(input, { mode: "years_ahead", years: 40 });

// OR: chart specifically at age 40
const chartAt40 = generateBaZiChart(input, { mode: "absolute", age: 40 });

const bundle = buildFutureSelfBundle(chart);

// Primary paths
bundle.primaryVariants.best;   // 善途 · aligned with 用神
bundle.primaryVariants.worst;  // 偏途 · misaligned with 忌神

// LLM prompt is never truncated in production — see docs/LLM_ARCHITECTURE.md
const prompt = prepareFutureSelfChat(input, "aligned");
const session = createChatSession(prompt);

// Full system string (persona + chart appendix)
session.getFullSystemContent();

// Send to OpenAI
await openai.chat.completions.create(session.toOpenAIPayload("gpt-4o"));
```

## Required birth inputs

| Field | Purpose |
|-------|---------|
| `birthDate` | YYYY-MM-DD |
| `birthTime` | HH:mm (24h local wall clock) |
| `timezone` | IANA tz, e.g. `Asia/Taipei` |
| `longitude` | True solar time correction |
| `gender` | Major luck direction (大运顺逆) |

Without accurate birth time, the **hour pillar** and timing precision suffer. The UI should communicate this clearly.

## Persona variants

| ID | Path | Meaning |
|----|------|---------|
| `aligned` | Best | Lived with 用神 — cultivated chart strengths |
| `misaligned` | Worst | Amplified 忌神 — fear, ego, bad timing |
| `career_peak` / `career_struggle` | Aspect | Officer/output stars in career |
| `wealth_abundant` / `wealth_scarce` | Aspect | Wealth star patterns |
| `relationship_harmony` / `relationship_isolation` | Aspect | Partnership palace themes |
| `inner_wisdom` / `inner_restlessness` | Aspect | Resource/output inner life |
| `health_vital` / `health_depleted` | Aspect | Elemental balance & vitality |

**Yes — multiple future selves mapped to BaZi aspects makes sense.** In classical terms:

- **Best path (善途)** ≈ living with your useful god (用神), riding favorable 大运
- **Worst path (偏途)** ≈ taboo god (忌神) dominance, clashing luck, neglected cultivation
- **Aspect lenses** ≈ reading different ten-god domains (财官印食伤) at the target age

These are **reflective scenarios**, not fixed predictions.

## Architecture

```
Birth Input → True Solar Time → Four Pillars + 大运
           → Day Master Analysis (用神/忌神)
           → Target-Age Luck Reading
           → Persona Variants (best/worst/aspects)
           → LLM System Prompt + Chart Context
```

## Next steps (product)

1. Web UI: birth form + variant picker + chat
2. Persist charts per user (Postgres)
3. API route: `POST /chart`, `POST /chat`
4. Optional: refine 用神 selection with multiple BaZi schools (子平 default)

## LLM architecture

See **[docs/LLM_ARCHITECTURE.md](docs/LLM_ARCHITECTURE.md)** for the full design.

Summary:

1. `prepareFutureSelfChat()` → `ChatSystemPrompt` with `fullSystemContent` (complete, untruncated)
2. `createChatSession(prompt)` → manages multi-turn history
3. `session.toOpenAIPayload()` or `toAnthropicPayload()` → provider-ready request

Run `npm run example` to export the full prompt to `examples/output/full-system-prompt.txt`.

## Disclaimer

For reflective and entertainment purposes. Not medical, legal, or financial advice.
