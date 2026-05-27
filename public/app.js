const state = {
  step: 1,
  birthInput: null,
  provider: null,
  model: null,
  report: null,
  generating: false,
};

const $ = (sel) => document.querySelector(sel);

function showStep(n) {
  if (n > 1 && !state.birthInput) return;
  if (n === 3 && !state.report && !state.generating) return;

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
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      text?.slice(0, 120) || `Request failed (${res.status})`,
    );
  }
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
  return text
    .trim()
    .split(/\n{2,}/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      if (trimmed === "---") return "<hr />";
      return `<p>${inlineMarkdown(trimmed.replace(/\n/g, "<br />"))}</p>`;
    })
    .join("");
}

function renderReportMarkdown(markdown) {
  return markdown
    .split(/^### /m)
    .filter(Boolean)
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
  if (!usage) return "";
  const cost =
    usage.costUsd == null ? "" : ` · $${usage.costUsd.toFixed(4)}`;
  return `${usage.totalTokens.toLocaleString()} tokens${cost}`;
}

function showLoading(show) {
  $("#loading-panel").hidden = !show;
  $("#report-document").hidden = show || !state.report;
  $("#usage-card").hidden = show || !state.report?.usage;
}

function renderReport(report) {
  state.report = report;
  const peak = report.peak;
  const parts = [
    report.meta?.name,
    `${report.meta?.currentAge ?? "?"} 岁`,
    peak ? `全盛 ${peak.ageStart}–${peak.ageEnd} 岁` : null,
  ].filter(Boolean);

  $("#report-meta").textContent = parts.join(" · ");
  $("#report-document").innerHTML = renderReportMarkdown(report.rawMarkdown);
  $("#usage-line").textContent = formatUsage(report.usage);
  $("#download-btn").disabled = false;
  showLoading(false);
}

async function loadDefaults() {
  const data = await api("/api/providers");
  state.provider = data.defaults.provider;
  state.model = data.defaults.model;
  const configured = data.providers.find((p) => p.id === state.provider)?.configured;
  if (!configured) {
    throw new Error("服务未配置 AI API Key，请联系管理员。");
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
    if (!form.birthPlaceSearch.value.trim()) throw new Error("请填写出生地点");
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

  const btn = $("#generate-btn");
  btn.disabled = true;
  btn.textContent = "生成中…";
  state.generating = true;
  state.report = null;

  showStep(3);
  showLoading(true);
  $("#download-btn").disabled = true;

  try {
    const data = await api("/api/report", {
      birthInput: state.birthInput,
      survey: readSurvey(e.target),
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
    btn.textContent = "生成报告";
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

$("#download-btn").addEventListener("click", () => {
  if (!state.report?.rawMarkdown) return;
  const blob = new Blob([state.report.rawMarkdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "futureyou-report.md";
  a.click();
  URL.revokeObjectURL(url);
});

document.querySelector("[name=birthPlaceSearch]")?.addEventListener("input", async (e) => {
  const q = e.target.value.trim();
  if (q.length < 2) return;
  const data = await api(`/api/cities?q=${encodeURIComponent(q)}`);
  $("#city-list").innerHTML = data.cities
    .map((city) => `<option value="${city.nameEn}"></option>`)
    .join("");
});

loadDefaults().catch((err) => {
  $("#step-1-error").textContent = err.message;
  $("#step-1-error").hidden = false;
});
loadCitySuggestions().catch(console.error);
