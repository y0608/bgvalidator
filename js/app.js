import {
  BG_BANKS, EGN_REGIONS, detectAndValidate, formatIBAN, generateEGN, generateEIK,
  generateIBAN, generateLNCH, validateEGN, validateEIK, validateIBAN, validateLNCH,
} from "./validators.js";

const $ = (id) => document.getElementById(id);

const TYPE_LABELS = {
  EGN: "ЕГН",
  LNCH: "ЛНЧ",
  EIK: "ЕИК / БУЛСТАТ",
  IBAN: "Български IBAN",
  UNKNOWN: "Непознат формат",
};

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else if (key in el) el[key] = value;
    else el.setAttribute(key, value);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== false));
  return el;
}

// Tabs
for (const tab of document.querySelectorAll("[role=tab]")) {
  tab.addEventListener("click", () => {
    const active = tab.dataset.tab;
    for (const t of document.querySelectorAll("[role=tab]")) t.setAttribute("aria-selected", String(t === tab));
    for (const name of ["check", "gen", "algo"]) $(`panel-${name}`).hidden = name !== active;
  });
}

// Validator view
const input = $("input-id");
const resultsEl = $("check-results");

function factRows(result) {
  const d = result.details;
  if (!d) return [];
  if (result.type === "EGN") {
    return [
      ["Дата на раждане", d.birthDate],
      ["Възраст", d.age !== null ? `${d.age} г.` : "бъдеща дата"],
      ["Пол", d.gender],
      ["Област на раждане", `${d.region} (код ${d.regionCode})`],
      ["Контролна цифра", `${d.checkDigitActual} (очаквана ${d.checkDigitExpected})`],
    ];
  }
  if (result.type === "LNCH") {
    return [["Контролна цифра", `${d.checkDigitActual} (очаквана ${d.checkDigitExpected})`]];
  }
  if (result.type === "EIK") {
    const rows = [["Вид", d.length === 13 ? "Клон / поделение (13 цифри)" : "Основен (9 цифри)"]];
    if (d.baseEik) rows.push(["Основен ЕИК", d.baseEik], ["Номер на клон", d.branch]);
    rows.push(["Контролна цифра", `${d.checkDigitActual} (очаквана ${d.checkDigitExpected})`]);
    return rows;
  }
  if (result.type === "IBAN") {
    return [
      ["Форматиран", d.formatted],
      ["Банка", `${d.bankName} (${d.bankCode})`],
      ["Код на клон", d.branchCode],
      ["Тип сметка", d.accountType],
      ["MOD-97 остатък", `${d.mod97} (валиден = 1)`],
    ];
  }
  return [];
}

function renderCheck() {
  const raw = input.value.trim();
  if (!raw) {
    resultsEl.replaceChildren();
    return;
  }
  const results = detectAndValidate(raw);
  resultsEl.replaceChildren(
    ...results.map((result) =>
      h("article", { className: `card ${result.valid ? "ok" : "bad"}` },
        h("div", { className: "card-head" },
          h("strong", {}, TYPE_LABELS[result.type] ?? result.type),
          h("span", { className: "badge" }, result.valid ? "Валиден ✓" : "Невалиден ✕")),
        result.error ? h("p", { className: "err-msg" }, result.error) : null,
        factRows(result).length
          ? h("dl", { className: "facts" }, factRows(result).flatMap(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]))
          : null)),
  );
}

input.addEventListener("input", renderCheck);
$("btn-clear").addEventListener("click", () => {
  input.value = "";
  renderCheck();
  input.focus();
});

for (const chip of document.querySelectorAll("[data-sample-type]")) {
  chip.addEventListener("click", () => {
    const type = chip.dataset.sampleType;
    if (type === "egn") input.value = generateEGN();
    else if (type === "lnch") input.value = generateLNCH();
    else if (type === "eik9") input.value = generateEIK(9);
    else if (type === "eik13") input.value = generateEIK(13);
    else if (type === "iban") input.value = formatIBAN(generateIBAN());
    renderCheck();
  });
}

// Generator options
EGN_REGIONS.slice(0, -1).forEach(([, , name], idx) => {
  $("gen-region").append(h("option", { value: String(idx) }, name));
});
for (const [code, name] of Object.entries(BG_BANKS)) {
  $("gen-bank").append(h("option", { value: code }, `${code} — ${name}`));
}

const genType = $("gen-type");
function syncGenOptions() {
  $("egn-options").hidden = genType.value !== "egn";
  $("iban-options").hidden = genType.value !== "iban";
}
genType.addEventListener("change", syncGenOptions);
syncGenOptions();

let generated = [];

function describeItem(type, value) {
  if (type === "egn") {
    const { details } = validateEGN(value);
    return { value, meta: `${details.birthDate} · ${details.gender} · ${details.region}` };
  }
  if (type === "lnch") {
    validateLNCH(value);
    return { value, meta: "ЛНЧ с валидна контролна цифра" };
  }
  if (type === "eik9" || type === "eik13") {
    const { details } = validateEIK(value);
    return { value, meta: details.length === 13 ? `ЕИК клон (основа ${details.baseEik})` : "ЕИК 9 цифри" };
  }
  const { details } = validateIBAN(value);
  return { value: details.formatted, raw: value, meta: details.bankName };
}

function generateBatch() {
  const type = genType.value;
  const count = Number($("gen-count").value);
  const yearMin = Math.max(1800, Math.min(2099, Number($("gen-ymin").value) || 1965));
  const yearMax = Math.max(yearMin, Math.min(2099, Number($("gen-ymax").value) || 2005));
  const gender = $("gen-gender").value;
  const regionIndex = Number($("gen-region").value);
  const bankCode = $("gen-bank").value;

  generated = Array.from({ length: count }, () => {
    if (type === "egn") return describeItem(type, generateEGN({ gender, yearMin, yearMax, regionIndex }));
    if (type === "lnch") return describeItem(type, generateLNCH());
    if (type === "eik9") return describeItem(type, generateEIK(9));
    if (type === "eik13") return describeItem(type, generateEIK(13));
    return describeItem(type, generateIBAN(bankCode));
  });

  $("gen-list").replaceChildren(
    ...generated.map((item) => {
      const btn = h("button", { type: "button", className: "copy-btn" }, "Копирай");
      btn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(item.value);
        btn.textContent = "Копирано ✓";
        setTimeout(() => (btn.textContent = "Копирай"), 1200);
      });
      return h("li", {},
        h("div", {},
          h("div", { className: "gen-code" }, item.value),
          h("div", { className: "gen-meta" }, item.meta)),
        btn);
    }),
  );
  $("btn-copy-all").disabled = false;
  $("btn-dl-json").disabled = false;
  $("btn-dl-csv").disabled = false;
}

$("gen-form").addEventListener("submit", (e) => {
  e.preventDefault();
  generateBatch();
});

$("btn-copy-all").addEventListener("click", async () => {
  await navigator.clipboard.writeText(generated.map((i) => i.value).join("\n"));
  const btn = $("btn-copy-all");
  btn.textContent = "Копирано ✓";
  setTimeout(() => (btn.textContent = "Копирай всички"), 1400);
});

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = h("a", { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

$("btn-dl-json").addEventListener("click", () => {
  download(`test-${genType.value}.json`, JSON.stringify(generated.map((i) => ({ value: i.value, info: i.meta })), null, 2), "application/json");
});

$("btn-dl-csv").addEventListener("click", () => {
  const rows = ["value,info", ...generated.map((i) => `"${i.value}","${i.meta.replace(/"/g, '""')}"`)];
  download(`test-${genType.value}.csv`, rows.join("\r\n"), "text/csv;charset=utf-8");
});
