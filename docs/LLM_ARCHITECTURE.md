# LLM Architecture

How FutureYou BaZi feeds an LLM — and why the prompt is never truncated in production code.

## Overview

```mermaid
flowchart TB
    subgraph input [User Input]
        DOB[DOB + time + location]
        Variant[Persona variant pick]
    end

    subgraph core [Core Pipeline — deterministic]
        Chart[BaZi Chart Generator]
        Persona[Persona Builder]
        Prompt[buildChatSystemPrompt]
    end

    subgraph llm [LLM Layer]
        Assemble[buildFullSystemContent]
        Session[FutureSelfChatSession]
        Adapter[OpenAI / Anthropic adapter]
    end

    subgraph api [External]
        LLM[LLM API]
    end

    DOB --> Chart
    Chart --> Persona
    Persona --> Prompt
    Prompt --> Assemble
    Assemble --> Session
    Session --> Adapter
    Adapter --> LLM
    Variant --> Persona
```

## Two-part system prompt

The LLM receives **one complete system string** made of two sections:

| Section | Source | Contents |
|---------|--------|----------|
| **Persona instructions** | `prompt.systemPrompt` | Identity, tone, BaZi basis, themes, guardrails |
| **Chart appendix** | `prompt.chartContext` | Four pillars, 用神/忌神, 大运, 神煞 |

These are joined by `buildFullSystemContent()` into `prompt.fullSystemContent`:

```
{persona instructions}

---

# Full BaZi Chart Reference

{chart summary}
```

**Rule:** The library never slices or truncates this string. The old `npm run example` truncated only for terminal display — it now writes the full prompt to `examples/output/full-system-prompt.txt`.

## Session model

`FutureSelfChatSession` owns a chat conversation:

```typescript
const prompt = prepareFutureSelfChat(birthInput, "aligned");
const session = createChatSession(prompt);

// Every LLM call gets the FULL system prompt
session.appendUserMessage("What did you learn by 76?");
const request = session.toLLMRequest();
// request.system  → complete persona + chart (unchanged across turns)
// request.messages → user/assistant history only

// Provider-specific payloads
session.toOpenAIPayload("gpt-4o");
session.toAnthropicPayload("claude-sonnet-4-20250514", 1024);
```

### What goes where

| Provider | System prompt | Conversation |
|----------|---------------|--------------|
| **OpenAI** | `{ role: "system", content: fullSystem }` | `{ role: "user" \| "assistant", content }[]` |
| **Anthropic** | `system` parameter (top-level) | `messages` array (user/assistant only) |

Both adapters use the same `FutureSelfChatSession` — no prompt logic duplicated per provider.

## Typical API route (product)

```typescript
// POST /api/chat
async function handleChat(req) {
  const { birthInput, variantId, messages } = req.body;

  // 1. Build or load cached prompt (chart is deterministic)
  const prompt = prepareFutureSelfChat(birthInput, variantId);
  const session = createChatSession(prompt);

  // 2. Replay history
  for (const msg of messages) {
    if (msg.role === "user") session.appendUserMessage(msg.content);
    if (msg.role === "assistant") session.appendAssistantMessage(msg.content);
  }

  // 3. Call LLM with full system
  const payload = session.toOpenAIPayload(process.env.MODEL!);
  const response = await openai.chat.completions.create(payload);

  return response.choices[0].message.content;
}
```

### Caching recommendation

The system prompt is **identical for every turn** in a session (same birth data + variant). Cache it:

- **OpenAI:** Prompt caching on the system message (automatic for supported models)
- **App-level:** Store `prompt.fullSystemContent` in DB keyed by `(userId, chartHash, variantId)` — don't regenerate unless birth data changes

## Token budget

Typical sizes (sample chart):

| Part | ~Chars | ~Tokens |
|------|--------|---------|
| Persona section | 2,500 | 625 |
| Chart appendix | 1,500 | 375 |
| **Full system** | **4,000** | **~1,000** |

Well within modern context windows. No need to truncate; if charts grow, summarize the appendix — don't cut the persona.

## Guardrails

Guardrails live **inside** the system prompt (not as a separate truncated message):

- Global rules in `buildChatSystemPrompt`
- Variant-specific warnings per persona path
- Chart grounding via the appendix

The LLM never receives chart data only in the first turn — it's always in `system`.

## Files

| File | Role |
|------|------|
| `src/personas/prompts.ts` | Builds persona + chart into `ChatSystemPrompt` |
| `src/llm/assemble.ts` | `buildFullSystemContent()` — single assembly point |
| `src/llm/session.ts` | `FutureSelfChatSession` — multi-turn state |
| `src/llm/types.ts` | Provider-agnostic request types |
| `examples/output/full-system-prompt.txt` | Full prompt export from example |
