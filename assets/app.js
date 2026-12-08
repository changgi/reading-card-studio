/*!
 * app.js — 판독 카드 화면. 검사·생성은 spec.js, 이 파일은 사양 편집과 그리기만 한다.
 */
import { lintSpec, renderCardHTML, toMarkdown, newMarker, renumber, markerStats } from "./spec.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const LANG = () => (document.documentElement.lang === "en" ? "en" : "ko");
const KO = LANG() === "ko";

const TX = {
  ko: {
    loaded: (n) => `표본 카드 — 표시 ${n}개를 읽었습니다.`,
    uploadHint: "이미지를 올렸습니다. 브라우저 안에서만 표시됩니다.",
    specimenHint: "표본 도해로 돌아왔습니다.",
    drawHint: "끌어서 상자를 그리면 표시가 추가됩니다.",
    metaKey: "항목",
    metaValue: "값",
    remove: "표시 삭제",
    addLabel: "새 표시",
    observe: "관찰 — 보이는 것",
    basis: "근거 — 왜 그렇게 읽는가",
    limit: "한계 — 무엇을 확정하지 않았는가",
    label: "라벨",
    status: "상태",
    box: "상자 좌표(%), 왼쪽·위·너비·높이",
    statusRead: "읽힘",
    statusPartial: "일부",
    statusUnread: "판독 불가",
    gateBlocked: (n) => `오류 ${n}건 — 카드를 만들 수 없습니다.`,
    gateOk: (n) => (n ? `생성 가능 · 경고 ${n}건 남음` : "검사 통과 — 생성할 수 있습니다."),
    gateNote: "오류가 하나라도 있으면 저장이 막힙니다.",
    saved: "내려받았습니다.",
    blocked: "검사에서 막혔습니다. 오류를 먼저 해결하세요.",
    printed: "인쇄 창을 열었습니다.",
    imported: "사양을 불러왔습니다.",
    importFail: "사양을 읽지 못했습니다. 이 도구가 저장한 JSON인지 확인하세요.",
    emptyList: "표시가 없습니다. 이미지 위를 끌어 첫 상자를 그리세요.",
    okList: "오류도 경고도 없습니다. 이 상태로 생성할 수 있습니다.",
    warnOnly: "오류는 없습니다. 경고는 남겨 둘 수 있습니다.",
  },
  en: {
    loaded: (n) => `Sample card — ${n} markers loaded.`,
    uploadHint: "Image loaded. It stays inside this browser.",
    specimenHint: "Back to the specimen drawing.",
    drawHint: "Drag on the image to add a marker.",
    metaKey: "Field",
    metaValue: "Value",
    remove: "Delete marker",
    addLabel: "New marker",
    observe: "Observe — what is visible",
    basis: "Basis — why it reads this way",
    limit: "Limit — what is not settled",
    label: "Label",
    status: "Status",
    box: "Box (%), left · top · width · height",
    statusRead: "read",
    statusPartial: "partial",
    statusUnread: "unread",
    gateBlocked: (n) => `${n} error(s) — the card cannot be generated.`,
    gateOk: (n) => (n ? `Can generate · ${n} warning(s) kept` : "Passed — ready to generate."),
    gateNote: "Any error blocks export.",
    saved: "Downloaded.",
    blocked: "Blocked by the check. Clear the errors first.",
    printed: "Print dialog opened.",
    imported: "Spec loaded.",
    importFail: "Could not read the spec. Is it JSON from this tool?",
    emptyList: "No markers. Drag on the image to draw the first box.",
    okList: "No errors and no warnings. Ready to generate.",
    warnOnly: "No errors. Warnings can stay.",
  },
};
const t = TX[KO ? "ko" : "en"];

const state = { spec: null, lint: null, drawing: null };

/* ── 불러오기 ────────────────────────────────────────────── */

async function loadSample() {
  const file = KO ? "data/sample-spec.json" : "data/sample-spec-en.json";
  try {
    const res = await fetch(file, { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    setSpec(await res.json(), false);
    $("#stage-status").textContent = t.loaded(state.spec.markers.length);
  } catch (err) {
    $("#stage-status").textContent = `sample: ${err.message}`;
  }
}

function setSpec(spec, focus = true) {
  state.spec = {
    title: spec.title || "",
    subtitle: spec.subtitle || "",
    promise: spec.promise || "",
    watermark: spec.watermark || "",
    image: spec.image || { kind: "builtin", path: "assets/specimen.svg" },
    meta: Array.isArray(spec.meta) ? spec.meta.map((r) => [String(r[0] ?? ""), String(r[1] ?? "")]) : [],
    markers: Array.isArray(spec.markers) ? spec.markers.map((m) => ({ ...newMarker(m.n), ...m })) : [],
    sources: Array.isArray(spec.sources) ? [...spec.sources] : [],
    notices: Array.isArray(spec.notices) ? [...spec.notices] : [],
  };
  renderAll();
  if (focus) $("#stage").scrollIntoView({ block: "center", behavior: "smooth" });
}

/* ── 렌더 ───────────────────────────────────────────────── */

function renderAll() {
  renderMetaFields();
  renderMetaTable();
  renderStage();
  renderMarkers();
  check();
  renderPreview();
}

function renderMetaFields() {
  $("#spec-title").value = state.spec.title;
  $("#spec-subtitle").value = state.spec.subtitle;
  $("#spec-promise").value = state.spec.promise;
}

function renderMetaTable() {
  const body = $("#meta-table tbody");
  body.innerHTML = "";
  state.spec.meta.forEach((row, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML =
      `<td><input type="text" value="${escAttr(row[0])}" data-meta="${i}" data-k="0" aria-label="${t.metaKey}"></td>` +
      `<td><input type="text" value="${escAttr(row[1])}" data-meta="${i}" data-k="1" aria-label="${t.metaValue}"></td>` +
      `<td><button class="icon-btn" type="button" data-delmeta="${i}" aria-label="${KO ? "행 삭제" : "Delete row"}">×</button></td>`;
    body.appendChild(tr);
  });
}

function renderStage() {
  const img = $("#stage-img");
  img.draggable = false;
  const source = state.spec.image.kind === "data" ? state.spec.image.data : state.spec.image.path || "assets/specimen.svg";
  if (img.getAttribute("src") !== source) img.setAttribute("src", source);
  const marks = $("#stage-marks");
  marks.innerHTML = "";
  for (const m of state.spec.markers) {
    const [l, tp, w, h] = m.box;
    const [cx, cy] = m.chip;
    const box = document.createElement("span");
    box.className = `mk s-${m.status}`;
    box.style.cssText = `left:${l}%;top:${tp}%;width:${w}%;height:${h}%`;
    const chip = document.createElement("span");
    chip.className = `bd s-${m.status}`;
    chip.style.cssText = `left:${cx}%;top:${cy}%`;
    chip.textContent = String(m.n);
    marks.append(box, chip);
  }
}

function renderMarkers() {
  const list = $("#marker-list");
  list.innerHTML = "";
  if (!state.spec.markers.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.emptyList;
    list.appendChild(p);
    return;
  }
  for (const m of state.spec.markers) {
    const card = document.createElement("article");
    card.className = `mk-card s-${m.status}`;
    card.dataset.n = String(m.n);
    card.innerHTML = `
      <div class="mk-card__head">
        <span class="mk-card__n" aria-hidden="true">${m.n}</span>
        <label class="visually-hidden" for="lbl-${m.n}">${t.label}</label>
        <input type="text" id="lbl-${m.n}" value="${escAttr(m.label)}" data-n="${m.n}" data-field="label" placeholder="${t.label}">
        <label class="visually-hidden" for="st-${m.n}">${t.status}</label>
        <select id="st-${m.n}" data-n="${m.n}" data-field="status">
          <option value="read"${m.status === "read" ? " selected" : ""}>${t.statusRead}</option>
          <option value="partial"${m.status === "partial" ? " selected" : ""}>${t.statusPartial}</option>
          <option value="unread"${m.status === "unread" ? " selected" : ""}>${t.statusUnread}</option>
        </select>
        <button class="icon-btn" type="button" data-delmarker="${m.n}" aria-label="${t.remove}">×</button>
      </div>
      <label class="field field--block"><span>${t.observe}</span><textarea data-n="${m.n}" data-field="observe" rows="2">${escHtml(m.observe)}</textarea></label>
      <label class="field field--block"><span>${t.basis}</span><textarea data-n="${m.n}" data-field="basis" rows="2">${escHtml(m.basis)}</textarea></label>
      <label class="field field--block"><span>${t.limit}</span><textarea data-n="${m.n}" data-field="limit" rows="2">${escHtml(m.limit)}</textarea></label>
      <div class="box-row" role="group" aria-label="${t.box}">
        <label>L <input type="number" min="0" max="100" step="0.5" value="${m.box[0]}" data-n="${m.n}" data-box="0"></label>
        <label>T <input type="number" min="0" max="100" step="0.5" value="${m.box[1]}" data-n="${m.n}" data-box="1"></label>
        <label>W <input type="number" min="0" max="100" step="0.5" value="${m.box[2]}" data-n="${m.n}" data-box="2"></label>
        <label>H <input type="number" min="0" max="100" step="0.5" value="${m.box[3]}" data-n="${m.n}" data-box="3"></label>
      </div>`;
    list.appendChild(card);
  }
}

function renderLint() {
  const r = state.lint;
  $("#lint-errors").textContent = String(r.errors.length);
  $("#lint-warnings").textContent = String(r.warnings.length);
  const gate = $("#lint-gate");
  gate.textContent = r.publishable ? t.gateOk(r.warnings.length) : t.gateBlocked(r.errors.length);
  gate.classList.toggle("ok", r.publishable);
  const list = $("#lint-list");
  list.innerHTML = "";
  const items = [...r.errors, ...r.warnings];
  if (!items.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = t.okList;
    list.appendChild(li);
  }
  for (const item of items) {
    const li = document.createElement("li");
    if (item.level === "warn") li.className = "warn";
    li.innerHTML =
      `<span class="tag">${item.level === "warn" ? (KO ? "경고" : "WARN") : KO ? "오류" : "ERROR"}</span>` +
      `<span>${escHtml(item.message)}${item.where ? `<span class="where">${escHtml(item.where)}</span>` : ""}</span>`;
    list.appendChild(li);
  }
  for (const id of ["#export-html", "#export-md", "#export-json", "#print-card"]) {
    $(id).disabled = !r.publishable;
  }
  $("#export-status").textContent = r.publishable ? t.gateOk(r.warnings.length) : t.gateNote;
}

function renderPreview() {
  const frame = $("#card-frame");
  frame.srcdoc = renderCardHTML(state.spec, { lang: KO ? "ko" : "en" });
}

let lintTimer = null;
function check() {
  state.lint = lintSpec(state.spec, KO ? "ko" : "en");
  renderLint();
}

function updateSoon() {
  renderStage();
  clearTimeout(lintTimer);
  lintTimer = setTimeout(() => {
    check();
    renderPreview();
  }, 120);
}

/* ── 입력 바인딩 ─────────────────────────────────────────── */

function bind() {
  $("#load-sample").addEventListener("click", loadSample);
  $("#use-specimen").addEventListener("click", () => {
    state.spec.image = { kind: "builtin", path: "assets/specimen.svg" };
    renderStage();
    $("#stage-status").textContent = t.specimenHint;
  });

  $("#spec-title").addEventListener("input", (e) => {
    state.spec.title = e.target.value;
    updateSoon();
  });
  $("#spec-subtitle").addEventListener("input", (e) => {
    state.spec.subtitle = e.target.value;
    updateSoon();
  });
  $("#spec-promise").addEventListener("input", (e) => {
    state.spec.promise = e.target.value;
    updateSoon();
  });

  $("#meta-table").addEventListener("input", (e) => {
    const input = e.target.closest("input[data-meta]");
    if (!input) return;
    state.spec.meta[Number(input.dataset.meta)][Number(input.dataset.k)] = input.value;
    updateSoon();
  });
  $("#meta-table").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-delmeta]");
    if (!btn) return;
    state.spec.meta.splice(Number(btn.dataset.delmeta), 1);
    renderMetaTable();
    updateSoon();
  });
  $("#add-meta").addEventListener("click", () => {
    state.spec.meta.push(["", ""]);
    renderMetaTable();
    const inputs = $$("#meta-table input");
    if (inputs.length) inputs[inputs.length - 2].focus();
  });

  $("#marker-list").addEventListener("input", (e) => {
    const el = e.target;
    const n = Number(el.dataset.n);
    if (!n) return;
    const m = state.spec.markers.find((x) => x.n === n);
    if (!m) return;
    if (el.dataset.field) {
      m[el.dataset.field] = el.value;
      if (el.dataset.field === "status") {
        el.closest(".mk-card").className = `mk-card s-${el.value}`;
      }
    }
    if (el.dataset.box != null) {
      const i = Number(el.dataset.box);
      m.box[i] = Number(el.value) || 0;
    }
    updateSoon();
  });
  $("#marker-list").addEventListener("change", (e) => {
    if (e.target.dataset.field === "status") updateSoon();
  });
  $("#marker-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-delmarker]");
    if (!btn) return;
    const n = Number(btn.dataset.delmarker);
    state.spec.markers = renumber(state.spec.markers.filter((m) => m.n !== n));
    renderMarkers();
    updateSoon();
  });

  $("#add-marker").addEventListener("click", () => {
    const n = state.spec.markers.length + 1;
    state.spec.markers.push(newMarker(n, [30, 30, 20, 12]));
    renderMarkers();
    const card = $(`#marker-list [data-n="${n}"]`);
    if (card) {
      card.scrollIntoView({ block: "center", behavior: "smooth" });
      const input = card.querySelector("input[type='text']");
      if (input) input.focus({ preventScroll: true });
    }
    updateSoon();
  });

  // 이미지 올리기 — 로컬에서만 data URL 로 읽는다.
  $("#image-input").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.spec.image = { kind: "data", data: String(reader.result) };
      renderStage();
      updateSoon();
      $("#stage-status").textContent = t.uploadHint;
    };
    reader.readAsDataURL(file);
  });

  // 끌어서 상자 그리기
  const stage = $("#stage");
  const pct = (ev) => {
    const r = stage.getBoundingClientRect();
    const x = Math.min(Math.max(((ev.clientX - r.left) / r.width) * 100, 0), 100);
    const y = Math.min(Math.max(((ev.clientY - r.top) / r.height) * 100, 0), 100);
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  };
  stage.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return;
    const [x, y] = pct(ev);
    state.drawing = { x0: x, y0: y, el: document.createElement("span") };
    state.drawing.el.className = "drawing";
    stage.appendChild(state.drawing.el);
    stage.setPointerCapture(ev.pointerId);
  });
  stage.addEventListener("pointermove", (ev) => {
    if (!state.drawing) return;
    const [x, y] = pct(ev);
    const d = state.drawing;
    const l = Math.min(d.x0, x);
    const tp = Math.min(d.y0, y);
    d.el.style.cssText = `left:${l}%;top:${tp}%;width:${Math.abs(x - d.x0)}%;height:${Math.abs(y - d.y0)}%`;
    d.last = [l, tp, Math.abs(x - d.x0), Math.abs(y - d.y0)];
  });
  const finish = () => {
    if (!state.drawing) return;
    const d = state.drawing;
    d.el.remove();
    state.drawing = null;
    const box = d.last || [d.x0, d.y0, 12, 8];
    const w = Math.max(box[2], 3);
    const h = Math.max(box[3], 3);
    const n = state.spec.markers.length + 1;
    const chip = [Math.max(1, box[0] - 3), Math.max(1, box[1] - 3)];
    state.spec.markers.push({ ...newMarker(n, [box[0], box[1], w, h]), chip });
    renderMarkers();
    const card = $(`#marker-list [data-n="${n}"]`);
    if (card) {
      card.scrollIntoView({ block: "center", behavior: "smooth" });
      const input = card.querySelector("input[type='text']");
      if (input) input.focus({ preventScroll: true });
    }
    $("#stage-status").textContent = t.drawHint;
    updateSoon();
  };
  stage.addEventListener("pointerup", finish);
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", finish);

  $("#export-html").addEventListener("click", async () => {
    if (!state.lint.publishable) return;
    const spec = await specForExport();
    download("reading-card.html", renderCardHTML(spec, { lang: KO ? "ko" : "en" }), "text/html;charset=utf-8");
    $("#export-status").textContent = t.saved;
  });
  $("#export-md").addEventListener("click", () => {
    if (!state.lint.publishable) return;
    download("reading-card.md", toMarkdown(state.spec, KO ? "ko" : "en"), "text/markdown;charset=utf-8");
    $("#export-status").textContent = t.saved;
  });
  $("#export-json").addEventListener("click", () => {
    if (!state.lint.publishable) return;
    download("reading-card-spec.json", JSON.stringify(state.spec, null, 2), "application/json;charset=utf-8");
    $("#export-status").textContent = t.saved;
  });
  $("#print-card").addEventListener("click", () => {
    if (!state.lint.publishable) return;
    const frame = $("#card-frame");
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
      $("#export-status").textContent = t.printed;
    } catch (e) {
      window.print();
    }
  });
  $("#import-json").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.markers)) throw new Error("shape");
      setSpec(data);
      $("#stage-status").textContent = t.imported;
    } catch (err) {
      $("#stage-status").textContent = t.importFail;
    }
  });
}

/** 내려받는 카드에는 표본 SVG 를 data URL 로 넣는다 — 파일 하나로 어디서나 열리게. */
async function specForExport() {
  if (state.spec.image.kind !== "builtin") return state.spec;
  try {
    const res = await fetch(state.spec.image.path || "assets/specimen.svg");
    const text = await res.text();
    return { ...state.spec, image: { kind: "data", data: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}` } };
  } catch (e) {
    return state.spec;
  }
}

function download(name, text, mime) {
  const blob = new Blob([text], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function escHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const escAttr = escHtml;

function boot() {
  const hero = $("#hero-specimen");
  if (hero && !KO) hero.setAttribute("src", "assets/specimen-en.svg");
  bind();
  loadSample();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
