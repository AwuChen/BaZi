# v2 Case Studies — Design Fixtures

Two personas from the research session. Build and test the full flow for each before external users.

---

## Persona A: Awu (primary target)

**Profile:** Heavy manifestation / divination user. Asks specific questions constantly. Influencer-curious. Wants hope, affirmation, and **extreme life visions**.

### Acquisition
- Sees friend's post with **screenshot of dream home + peak age**, or Threads viral K-line-style chart
- Hook: curiosity about **peak year** and **ideal partner**, not generic fun

### Needs (when she'd pay)
- Unsatisfied with current life or partner
- New offer / new relationship — timing uncertainty
- Downtime — wants reassurance that "it gets better"
- Wants to see **best self at peak**, not random age 60

### Question flow (manifestation intents)
- Influence, media, travel, flexible non-9–5 income
- Real jewelry, comfortable dress, not performing femininity
- Retirement ~45, farm/community with friends
- Investor path, charity, no corporate ladder
- Partner who understands her soul; appreciates her values

### Paid report expectations (~¥9.9–100)
- **Visual:** Her in her house (NYC countryside? cherry trees? pool?) — specific, not generic
- **Peak score:** "60% potential at 28 → full bloom ~35"
- **Partner:** Element/type, where they'd meet
- **Career:** Judgment/investment work, not labor
- **Affirmation:** "Okay to be lazy now"; luck window later
- **Bad luck → good:** 犯口舌 → media/influencer path
- **Who helps her:** e.g. seek 5060s with PhD, avoid 40–50s (example from session)

### Share behavior
- Instagram: "looking for a 木型人" if report says so
- Partner: "look what you'd like to do" — touchy/moved
- Social boast or inspired ("I deserve this life")

### Chatbot (upsell)
- Preset: marriage timing, kids/gender, conflict avoidance, business partner fit
- Would NOT use open-ended chat daily — but would burst-ask when anxious
- Referral: share → free chat trial

### Not target behavior
- Buying for deep mentorship connections to rich strangers
- Interpreting vague symbols herself — wants **specific narrative**

---

## Persona B: Spark (secondary — decision tool)

**Profile:** Does not seek divination. Would use product if **decision-framed** with clear utility. Self-reflection oriented.

### Acquisition
- Friend's post about **PhD decision** with personalized reasons, not "try this fun thing"
- Topic-specific link (decision tool), not viral meme

### Needs
- Structured questions she hasn't considered
- Logic behind recommendation, not just answer
- Reassurance: no wrong choice; multiple good paths
- May decide **during** the survey — report still wanted for personalization

### Paid report expectations (~$5–10)
- Personalized logic explained
- New paths she hadn't considered
- **Less likely to share screenshot** — shares link + "this helped me decide"
- Would use chat for **out-of-scope** questions (family) if preset buttons exist

### Design implications
- Separate landing / question set for **decision mode** vs **manifestation mode**
- Same engine, different framing and share cards
- Real-time lean indicator during survey (MBTI-style)

---

## Flow comparison

| Step | Awu | Spark |
|------|-----|-------|
| Hook | Visual peak / partner / K-line | Friend's decision story |
| Survey tone | Dream big, aesthetic | Structured, decision-specific |
| Pay driver | Want to see *my* house/face/score | Want *my* personalized logic |
| Share | Screenshot to IG/Threads | Link + testimonial to friend |
| Chat | Timing, compatibility presets | Family / scope extension |

---

## Test protocol

1. Run Awu fixture with real birth data + photo → generate report mock
2. Run Spark fixture with PhD decision question set → generate report mock
3. For each: ask "Would you pay?" "Would you share?" "What's missing?"
4. Iterate report layout before building payment/chat
