const state = {
  step: 1,
  birthInput: null,
  survey: null,
  providers: [],
  provider: "openai",
  model: "gpt-4o-mini",
  report: null,
  generating: false,
};

const $ = (sel) => document.querySelector(sel);

function showStep(n) {
  if (n > 1 && !state.birthInput) return;
  if (n === 3 && state.generating) {
    // allow step 3 while loading
  } else if (n === 3 && !state.report && !state.generating) {
    return;
  }

  state.step = n;
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `step-${n}`);
  });
  document.querySelectorAll(".step").forEach((btn) => {
    const step = Number(btn.dataset.step);
    btn.classList.toggle("active", step === n);
    btn.disabled =
      (step > 1 && !state.birthInput) ||
      (step === 3 && !state.report && !state.generating);
  });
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

function readBirthInput(form) {
  return {
    name: form.name.value.trim() || undefined,
    birthDate: form.birthDate.value,
    birthTime: form.birthTime.value,
    gender: form.gender.value,
    birthPlace: { nameEn: form.birthPlaceSearch.value.trim() },
  };
}

function readSurvey(form) {
  return {
    biggestConfusion: form.biggestConfusion.value,
    dreamLocation: form.dreamLocation.value,
    misunderstoodAbout: form.misunderstoodAbout.value.trim(),
    biggestFear: form.biggestFear.value.trim(),
    peakStillAhead: form.peakStillAhead.value,
  };
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function inlineMarkdown(text) {
  return escapeHtml(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

function paragraphize(text) {
  const blocks = text.trim().split(/\n{2,}/);
  return blocks
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      if (trimmed === "---") return "<hr />";
      if (/^[-*]\s/.test(trimmed)) {
        const items = trimmed
          .split("\n")
          .filter((line) => line.trim())
          .map((line) => `<li>${inlineMarkdown(line.replace(/^[-*]\s*/, ""))}</li>`)
          .join("");
        return `<ul class="report-list">${items}</ul>`;
      }
      return `<p>${inlineMarkdown(trimmed.replace(/\n/g, "<br />"))}</p>`;
    })
    .join("");
}

function renderReportMarkdown(markdown) {
  const chunks = markdown.split(/^### /m).filter(Boolean);
  return chunks
    .map((chunk) => {
      const newline = chunk.indexOf("\n");
      const title = newline === -1 ? chunk.trim() : chunk.slice(0, newline).trim();
      const body = newline === -1 ? "" : chunk.slice(newline + 1);
      return `
        <section class="report-section">
          <h3>${escapeHtml(title)}</h3>
          <div class="report-body">${paragraphize(body)}</div>
        </section>`;
    })
    .join("");
}

function formatUsage(usage) {
  if (!usage) return { line: "", detail: "" };
  const cost =
    usage.costUsd == null
      ? "费用未知（模型定价未配置）"
      : `$${usage.costUsd.toFixed(4)} USD`;
  const est = usage.estimated ? " · 估算 token" : "";
  return {
    line: `${usage.inputTokens.toLocaleString()} 输入 + ${usage.outputTokens.toLocaleString()} 输出 = ${usage.totalTokens.toLocaleString()} tokens · ${cost}${est}`,
    detail: `${usage.provider}/${usage.model}${usage.pricing ? ` · 费率 $${usage.pricing.inputPer1M}/1M 入 · $${usage.pricing.outputPer1M}/1M 出` : ""}`,
  };
}

function showLoading(show) {
  $("#loading-panel").hidden = !show;
  $("#report-document").hidden = show || !state.report;
  $("#usage-card").hidden = show || !state.report?.usage;
}

function renderReport(report) {
  state.report = report;
  const peak = report.peak;
  const metaParts = [
    report.meta?.name,
    `${report.meta?.currentAge ?? "?"} 岁`,
    peak
      ? `全盛 ${peak.ageStart}–${peak.ageEnd} 岁 · ${peak.percentComplete}% 已走过`
      : null,
    `${report.provider}/${report.model}`,
  ].filter(Boolean);

  $("#report-meta").textContent = metaParts.join(" · ");
  $("#report-document").innerHTML = renderReportMarkdown(report.rawMarkdown);

  const usage = formatUsage(report.usage);
  $("#usage-line").textContent = usage.line;
  $("#usage-detail").textContent = usage.detail;

  $("#download-btn").disabled = false;
  showLoading(false);
}

async function loadProviders() {
  const data = await api("/api/providers");
  state.providers = data.providers;
  state.provider = data.defaults.provider;
  state.model = data.defaults.model;

  $("#provider-select").innerHTML = data.providers
    .map(
      (p) =>
        `<option value="${p.id}" ${p.id === state.provider ? "selected" : ""}>${p.name}${p.configured ? "" : " (未配置)"}</option>`,
    )
    .join("");

  updateModelSelect();
  updateProviderStatus();
}

function updateModelSelect() {
  const provider = state.providers.find((p) => p.id === state.provider);
  if (!provider) return;
  $("#model-select").innerHTML = provider.models
    .map((m) => `<option value="${m.id}" ${m.id === state.model ? "selected" : ""}>${m.label}</option>`)
    .join("");
  if (!provider.models.some((m) => m.id === state.model)) {
    state.model = provider.models[0]?.id ?? state.model;
    $("#model-select").value = state.model;
  }
}

function updateProviderStatus() {
  const provider = state.providers.find((p) => p.id === state.provider);
  const el = $("#provider-status");
  if (!provider?.configured) {
    el.textContent = "⚠ 未配置 API Key";
    el.className = "provider-status warn";
  } else {
    el.textContent = "✓ 就绪";
    el.className = "provider-status ok";
  }
}

async function loadCitySuggestions() {
  const data = await api("/api/cities?q=");
  $("#city-list").innerHTML = data.cities
    .map((city) => `<option value="${city.nameEn}"></option>`)
    .join("");
}

$("#birth-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const errorEl = $("#step-1-error");
  errorEl.hidden = true;

  try {
    const form = e.target;
    if (!form.birthPlaceSearch.value.trim()) {
      throw new Error("请填写出生地点");
    }
    state.birthInput = readBirthInput(form);
    showStep(2);
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.hidden = false;
  }
});

$("#survey-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = $("#step-2-error");
  errorEl.hidden = true;

  state.provider = $("#provider-select").value;
  state.model = $("#model-select").value;
  state.survey = readSurvey(e.target);
  state.generating = true;
  state.report = null;

  const btn = $("#generate-btn");
  btn.disabled = true;
  btn.textContent = "生成中…";

  showStep(3);
  showLoading(true);
  $("#download-btn").disabled = true;

  try {
    const data = await api("/api/report", {
      birthInput: state.birthInput,
      survey: state.survey,
      provider: state.provider,
      model: state.model,
    });
    renderReport(data.report);
  } catch (err) {
    showLoading(false);
    showStep(2);
    errorEl.textContent = err.message;
    errorEl.hidden = false;
  } finally {
    state.generating = false;
    btn.disabled = false;
    btn.textContent = "生成全盛时期报告";
    showStep(state.step);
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

$("#model-select").addEventListener("change", (e) => {
  state.model = e.target.value;
});

$("#download-btn").addEventListener("click", () => {
  if (!state.report?.rawMarkdown) return;
  const blob = new Blob([state.report.rawMarkdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "futureyou-manifestation-report.md";
  a.click();
  URL.revokeObjectURL(url);
});

const birthPlaceInput = document.querySelector("[name=birthPlaceSearch]");
birthPlaceInput?.addEventListener("input", async () => {
  const q = birthPlaceInput.value.trim();
  if (q.length < 2) return;
  const data = await api(`/api/cities?q=${encodeURIComponent(q)}`);
  $("#city-list").innerHTML = data.cities
    .map((city) => `<option value="${city.nameEn}"></option>`)
    .join("");
});

// Prefill survey textareas with sensible defaults for quick testing
const surveyForm = $("#survey-form");
if (surveyForm && !surveyForm.misunderstoodAbout.value) {
  surveyForm.misunderstoodAbout.value = "以为我很冷，其实只是在想事情";
  surveyForm.biggestFear.value = "一辈子没有真正属于过自己的作品";
}

loadProviders().catch(console.error);
loadCitySuggestions().catch(console.error);
