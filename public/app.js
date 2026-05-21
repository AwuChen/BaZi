/** @typedef {{ role: 'user' | 'assistant', content: string }} ChatMessage */

const state = {
  step: 1,
  birthInput: null,
  targetAgeSpec: { mode: "years_ahead", years: 40 },
  chartData: null,
  selectedVariantId: null,
  providers: [],
  provider: "openai",
  model: "gpt-4o-mini",
  messages: [],
  chatStarted: false,
};

const $ = (sel) => document.querySelector(sel);

function showStep(n) {
  if (n > 1 && !state.chartData) return;
  if (n > 3 && !state.selectedVariantId) return;

  state.step = n;
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `step-${n}`);
  });
  document.querySelectorAll(".step").forEach((btn) => {
    const step = Number(btn.dataset.step);
    btn.classList.toggle("active", step === n);
    btn.disabled = step > 1 && !state.chartData;
  });
}

function getTargetAgeSpec(form) {
  const mode = form.targetMode.value;
  if (mode === "absolute") {
    return { mode: "absolute", age: Number(form.targetAge.value) };
  }
  if (mode === "years_custom") {
    return { mode: "years_ahead", years: Number(form.yearsAhead.value) };
  }
  return { mode: "years_ahead", years: 40 };
}

function readBirthInput(form) {
  const input = {
    name: form.name.value.trim() || undefined,
    birthDate: form.birthDate.value,
    birthTime: form.birthTime.value,
    gender: form.gender.value,
    birthPlace: { nameEn: form.birthPlaceSearch.value.trim() },
  };

  const hometown = form.hometownSearch.value.trim();
  if (hometown) {
    input.hometown = { nameEn: hometown };
  }

  return input;
}

async function api(path, body) {
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? data.message ?? `Request failed (${res.status})`);
  }
  return data;
}

function renderChart(data) {
  const { chart } = data;
  const meta = chart.meta;

  $("#chart-meta").textContent =
    `Born in ${meta.birthPlace ?? "—"} · age ${meta.currentAge} today → future self at ${meta.targetAge} (≈ ${meta.targetYear}) · true solar time applied`;

  const positions = ["year", "month", "day", "hour"];
  const labels = { year: "Year 年", month: "Month 月", day: "Day 日", hour: "Hour 時" };

  $("#pillars").innerHTML = chart.pillarReadings
    .map(
      (p) => `
    <div class="pillar">
      <div class="position">${labels[p.position]}</div>
      <div class="glyph">${p.stem}${p.branch}</div>
      <div class="detail">${p.stemElement} · ${p.stemTenGod === "日主" ? "Day Master" : p.stemTenGod}</div>
    </div>`,
    )
    .join("");

  const dm = chart.dayMasterAnalysis;
  $("#day-master-card").innerHTML = `
    <h4>Day Master 日主</h4>
    <p><strong>${dm.dayMaster}</strong> (${dm.dayMasterElement}) — ${dm.strength}</p>
    <p>用神: ${dm.usefulGod}</p>
    <p>忌神: ${dm.tabooGod}</p>
  `;

  const luck = chart.luckCycles.targetPeriod;
  $("#luck-card").innerHTML = `
    <h4>Major Luck 大运</h4>
    <p><strong>${luck.pillar.stemBranch}</strong> (ages ${luck.startAge}–${luck.endAge})</p>
    <p>${luck.favorability} · ${luck.stemTenGod} / ${luck.branchTenGod}</p>
  `;

  $("#elements-card").innerHTML = `
    <h4>Elements 五行</h4>
    ${chart.elementBalance
      .map((e) => `<p>${e.element}: ${e.percentage ?? 0}%</p>`)
      .join("")}
  `;

  const loc = chart.locationAnalysis;
  $("#location-card").innerHTML = `
    <h4>Where you live 居住地</h4>
    <p class="location-verdict">${loc.verdictSummary}</p>
    <p class="location-cities">
      <strong>${loc.primaryCity.nameEn}</strong> (${loc.primaryCity.regionLabel})
      · ${loc.confidence} confidence<br/>
      Hometown: ${loc.hometown.nameEn} ·
      Alternates: ${loc.alternateCities.map((c) => c.nameEn).join(", ")}
    </p>
  `;

  $("#chart-summary").textContent = chart.chartSummary;
}

function renderVariants(data) {
  const primaryIds = new Set([
    data.primaryVariants.best,
    data.primaryVariants.worst,
  ]);

  const renderOption = (v) => `
    <label class="variant-option ${state.selectedVariantId === v.id ? "selected" : ""}">
      <input type="radio" name="variant" value="${v.id}" ${state.selectedVariantId === v.id ? "checked" : ""} />
      <div class="label-row">
        <strong>${v.label}</strong>
        <span class="cn">${v.labelChinese}</span>
      </div>
      <p>${v.description}</p>
    </label>`;

  $("#primary-variants").innerHTML = data.variants
    .filter((v) => primaryIds.has(v.id))
    .map(renderOption)
    .join("");

  $("#aspect-variants").innerHTML = data.variants
    .filter((v) => !primaryIds.has(v.id))
    .map(renderOption)
    .join("");

  document.querySelectorAll(".variant-option").forEach((el) => {
    el.addEventListener("click", () => {
      state.selectedVariantId = el.querySelector("input").value;
      document.querySelectorAll(".variant-option").forEach((o) =>
        o.classList.toggle("selected", o.querySelector("input").value === state.selectedVariantId),
      );
      $("#start-chat-btn").disabled = false;
    });
  });

  if (!state.selectedVariantId) {
    state.selectedVariantId = data.primaryVariants.best;
    $("#start-chat-btn").disabled = false;
    document.querySelector(`.variant-option input[value="${state.selectedVariantId}"]`)
      ?.closest(".variant-option")
      ?.classList.add("selected");
  }
}

async function loadProviders() {
  const data = await api("/api/providers");
  state.providers = data.providers;
  state.provider = data.defaults.provider;
  state.model = data.defaults.model;

  const providerSelect = $("#provider-select");
  providerSelect.innerHTML = data.providers
    .map(
      (p) =>
        `<option value="${p.id}" ${p.id === state.provider ? "selected" : ""}>${p.name}${p.configured ? "" : " (no API key)"}</option>`,
    )
    .join("");

  updateModelSelect();
  updateProviderStatus();
}

function updateModelSelect() {
  const provider = state.providers.find((p) => p.id === state.provider);
  const modelSelect = $("#model-select");
  if (!provider) return;

  modelSelect.innerHTML = provider.models
    .map((m) => `<option value="${m.id}" ${m.id === state.model ? "selected" : ""}>${m.label}</option>`)
    .join("");

  if (!provider.models.some((m) => m.id === state.model)) {
    state.model = provider.models[0]?.id ?? state.model;
    modelSelect.value = state.model;
  }
}

function updateProviderStatus() {
  const provider = state.providers.find((p) => p.id === state.provider);
  const el = $("#provider-status");
  if (!provider?.configured) {
    el.textContent = "⚠ API key not set — add to .env";
    el.className = "provider-status warn";
  } else {
    el.textContent = "✓ Ready";
    el.className = "provider-status ok";
  }
}

function renderChatHeader() {
  const variant = state.chartData?.variants.find((v) => v.id === state.selectedVariantId);
  $("#chat-title").textContent = variant?.label ?? "Future self";
  $("#chat-subtitle").textContent = variant?.description ?? "";
  $("#chat-meta").textContent = `${state.provider} · ${state.model}`;
}

function appendMessage(role, content, extraClass = "") {
  const window = $("#chat-window");
  const div = document.createElement("div");
  div.className = `message ${role} ${extraClass}`.trim();
  div.innerHTML = `<div class="role">${role === "user" ? "You" : "Future you"}</div>${escapeHtml(content)}`;
  window.appendChild(div);
  window.scrollTop = window.scrollHeight;
  return div;
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");
}

async function sendChat(content) {
  const errorEl = $("#chat-error");
  errorEl.hidden = true;

  state.messages.push({ role: "user", content });
  appendMessage("user", content);

  const loading = appendMessage("assistant", "Thinking…", "loading");
  $("#send-btn").disabled = true;

  try {
    const data = await api("/api/chat", {
      birthInput: state.birthInput,
      variantId: state.selectedVariantId,
      targetAgeSpec: state.targetAgeSpec,
      provider: state.provider,
      model: state.model,
      messages: state.messages,
    });

    loading.remove();
    state.messages.push({ role: "assistant", content: data.reply });
    appendMessage("assistant", data.reply);

    if (data.usage) {
      $("#chat-meta").textContent =
        `${data.provider} · ${data.model} · ${data.usage.inputTokens ?? "?"} in / ${data.usage.outputTokens ?? "?"} out`;
    }
  } catch (err) {
    loading.remove();
    errorEl.textContent = err.message;
    errorEl.hidden = false;
    state.messages.pop();
  } finally {
    $("#send-btn").disabled = false;
  }
}

async function startChat() {
  state.provider = $("#provider-select").value;
  state.model = $("#model-select").value;
  state.messages = [];
  state.chatStarted = false;
  $("#chat-window").innerHTML = "";
  renderChatHeader();
  showStep(4);

  await sendChat("Introduce yourself as my future self on this path. Who did you become?");
  state.chatStarted = true;
}

// Event listeners
$("#birth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const errorEl = $("#step-1-error");
  errorEl.hidden = true;
  $("#generate-btn").disabled = true;
  $("#generate-btn").textContent = "Calculating…";

  try {
    state.birthInput = readBirthInput(form);
    state.targetAgeSpec = getTargetAgeSpec(form);

    state.chartData = await api("/api/chart", {
      birthInput: state.birthInput,
      targetAgeSpec: state.targetAgeSpec,
    });

    renderChart(state.chartData);
    renderVariants(state.chartData);
    showStep(2);
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.hidden = false;
  } finally {
    $("#generate-btn").disabled = false;
    $("#generate-btn").textContent = "Generate BaZi chart";
  }
});

document.querySelectorAll("[data-goto]").forEach((btn) => {
  btn.addEventListener("click", () => showStep(Number(btn.dataset.goto)));
});

$("#step-nav").addEventListener("click", (e) => {
  const btn = e.target.closest(".step");
  if (btn && !btn.disabled) showStep(Number(btn.dataset.step));
});

$("#provider-select").addEventListener("change", (e) => {
  state.provider = e.target.value;
  updateModelSelect();
  updateProviderStatus();
});

$("#start-chat-btn").addEventListener("click", startChat);

$("#chat-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = $("#chat-input");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  await sendChat(text);
});

loadProviders().catch(console.error);

async function loadCitySuggestions() {
  const data = await api("/api/cities?q=");
  const list = $("#city-list");
  list.innerHTML = data.cities
    .map((city) => `<option value="${city.nameEn}"></option>`)
    .join("");
}

const hometownInput = document.querySelector("[name=hometownSearch]");
const birthPlaceInput = document.querySelector("[name=birthPlaceSearch]");
for (const input of [birthPlaceInput, hometownInput].filter(Boolean)) {
  input.addEventListener("input", async () => {
    const q = input.value.trim();
    if (q.length < 2) return;
    const data = await api(`/api/cities?q=${encodeURIComponent(q)}`);
    $("#city-list").innerHTML = data.cities
      .map((city) => `<option value="${city.nameEn}"></option>`)
      .join("");
  });
}

loadCitySuggestions().catch(console.error);
