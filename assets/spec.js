/*!
 * spec.js — 판독 카드 사양(spec) 검사기와 카드 생성기. 의존 0.
 *
 * 원본(2026-08-18 세션 be951d1a)의 annotation_lint.py 는 생성 전에 사양을 검사했다.
 * 규칙의 뼈대는 그대로 옮겼다:
 *   추정 어휘 금지 · 화면 밖 신원 표현 금지 · 번호 연속 · 박스 경계/겹침 · 권리 등급
 *   · 단위 환산 금지 · 「판독 불가」 0건이면 오히려 경고.
 * 더한 것은 셋이다: ① 한계(limit)를 비운 표시를 오류로, ② 상태(read/partial/unread)와
 * 한계 문장의 정합, ③ 영문 사양도 같은 규칙으로 검사(lang).
 */

/* ── 사전 ────────────────────────────────────────────────── */

const HEDGE = [
  "로 보인다", "으로 보인다", "인 듯", "인듯", "아마", "추정된다", "추정", "추측", "짐작",
  "것 같", "것같", "듯하다", "듯 하다", "보여진다", "틀림없", "명백히", "분명히",
];
const HEDGE_EN = [
  "appears to", "seems to", "probably", "likely", "presumably", "may be", "might be",
  "clearly", "obviously", "undoubtedly",
];
const IDENTITY = [
  "열사", "의사", "독립운동가", "만세운동", "수감", "고문", "순국", "옥사", "3·1운동",
  "서대문형무소", "애국지사", "선각자",
];
const IDENTITY_EN = [
  "activist", "martyr", "independence fighter", "imprisoned", "tortured", "executed",
  "patriot", "hero of",
];
const UNREAD = ["판독 불가", "판독되지 않", "확정 불가", "확정되지 않", "판정 불가", "갈리지 않", "읽히지 않", "식별 불가"];
const UNREAD_EN = ["unreadable", "cannot be read", "cannot be determined", "undetermined", "not legible", "indistinguishable"];
const UNIT = [/(척|尺)[^。.]{0,12}(m|미터|cm|센티)/, /(寸)[^。.]{0,12}(cm|센티)/, /convert(ed)? .{0,12}(to )?(metres?|meters?|cm)/i];

const RIGHTS_RE = /^[BC]\s*[·:：]/;
const REQUIRED_META_KO = ["제목", "식별번호", "생산", "소재", "시기", "권리"];
const REQUIRED_META_EN = ["title", "identifier", "producer", "holder", "period", "rights"];
const STATUSES = ["read", "partial", "unread"];

const MSG = {
  ko: {
    hedge: (n, field, word) => `[${n}] 추정 어휘 「${word}」 — ${field}에 있습니다. 관찰은 보이는 것만 적습니다.`,
    identity: (n, word) => `[${n}] 화면 밖 신원·맥락 표현 「${word}」 — 기록에 적혀 있지 않은 것을 적었습니다.`,
    numbering: () => "표시 번호가 1부터 연속되지 않습니다.",
    dupNumber: () => "같은 번호가 두 번 있습니다.",
    boxOut: (n) => `[${n}] 박스가 화면(0~100%) 밖으로 나갑니다.`,
    chipOut: (n) => `[${n}] 번호 칩이 화면 밖으로 나갑니다.`,
    boxOverlap: (a, b, ox, oy) => `[${a}]×[${b}] 박스가 겹칩니다 (${ox}%×${oy}%). 겹치면 뒤의 표시를 가립니다.`,
    chipOverBox: (a, b) => `[${a}] 번호 칩이 [${b}] 박스 위에 놓입니다.`,
    metaMissing: (key) => `메타 표에 「${key}」 행이 없습니다.`,
    rightsMissing: () => "메타 표에 「권리」 행이 없습니다 — 공개 전 관문입니다.",
    rightsGrade: () => "권리 등급이 B·C 로 시작하지 않습니다 (예: `B · PD 추정`).",
    unit: (n) => `[${n}] 단위 환산 흔적 — 적용 척도가 확정되지 않았으면 환산하지 않습니다.`,
    noUnread: () => "치명: 「판독 불가」류 표현이 0건입니다. 모든 것이 읽혔다는 주장은 의심 대상입니다.",
    limitEmpty: (n) => `[${n}] 한계(limit)가 비어 있습니다. 무엇을 확정하지 않았는지 적어야 합니다.`,
    observeEmpty: (n) => `[${n}] 관찰(observe)이 비어 있습니다.`,
    statusValue: (n, s) => `[${n}] 상태 값 「${s}」 — read·partial·unread 중 하나여야 합니다.`,
    statusLimit: (n) => `[${n}] 상태가 unread 인데 한계 문장에 판독 불가 표현이 없습니다.`,
    promiseEmpty: () => "약속(promise) 문장이 없습니다. 이 카드가 하지 않는 일을 한 줄로 적습니다.",
    sourcesFew: (n) => `출처가 ${n}건입니다. 이미지 출처와 기술 출처를 나눠 2건 이상 적습니다.`,
    noticesFew: () => "안내문에 권리·윤리 항목이 모두 있지는 않습니다.",
    labelLong: (n) => `[${n}] 라벨이 깁니다(24자 초과). 카드에서는 짧은 이름이 읽힙니다.`,
    labelDup: (n, label) => `[${n}] 라벨 「${label}」 이 다른 표시와 같습니다.`,
    markersFew: (n) => `표시가 ${n}개입니다. 한 면을 읽었다면 보통 3개 이상입니다.`,
    markersMany: (n) => `표시가 ${n}개입니다. 12개를 넘으면 카드에서 번호를 따라가기 어렵습니다.`,
    readNone: () => "상태가 read 인 표시가 없습니다. 읽힌 것과 읽히지 않은 것의 대비가 카드의 목적입니다.",
    ok: () => "검사를 통과했습니다. 생성할 수 있습니다.",
  },
  en: {
    hedge: (n, field, word) => `[${n}] hedge “${word}” in ${field}. Record only what is visible.`,
    identity: (n, word) => `[${n}] identity or context beyond the image: “${word}”.`,
    numbering: () => "Marker numbers are not consecutive from 1.",
    dupNumber: () => "A number is used twice.",
    boxOut: (n) => `[${n}] Box leaves the 0–100% frame.`,
    chipOut: (n) => `[${n}] Number chip leaves the frame.`,
    boxOverlap: (a, b, ox, oy) => `[${a}]×[${b}] boxes overlap (${ox}%×${oy}%). The later marker hides the earlier one.`,
    chipOverBox: (a, b) => `[${a}] chip sits on top of box [${b}].`,
    metaMissing: (key) => `Meta table has no “${key}” row.`,
    rightsMissing: () => "Meta table has no “rights” row — the gate before publication.",
    rightsGrade: () => "Rights grade does not start with B or C (e.g. `B · presumed PD`).",
    unit: (n) => `[${n}] Unit conversion found — do not convert before the scale is settled.`,
    noUnread: () => "Fatal: no “unreadable” statement at all. Claiming everything was read is suspect.",
    limitEmpty: (n) => `[${n}] limit is empty. Say what was not settled.`,
    observeEmpty: (n) => `[${n}] observe is empty.`,
    statusValue: (n, s) => `[${n}] status “${s}” — use read, partial or unread.`,
    statusLimit: (n) => `[${n}] status is unread but the limit sentence has no unreadable statement.`,
    promiseEmpty: () => "No promise line. One sentence on what this card does not do.",
    sourcesFew: (n) => `${n} source(s). Separate the image source from the description source.`,
    noticesFew: () => "Notices lack a rights or an ethics line.",
    labelLong: (n) => `[${n}] Label is long (over 24 characters); cards read short names.`,
    labelDup: (n, label) => `[${n}] Label “${label}” repeats another marker.`,
    markersFew: (n) => `${n} marker(s). One face usually needs at least three.`,
    markersMany: (n) => `${n} markers. Beyond twelve, numbers are hard to follow on a card.`,
    readNone: () => "No marker has status read. The point of the card is the contrast.",
    ok: () => "Passed. The card can be generated.",
  },
};

/* ── 유틸 ─────────────────────────────────────────────────── */

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(Number(v).toFixed(d)) : 0);

export function overlap(a, b) {
  const ox = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
  const oy = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
  return { ox: Math.max(0, ox), oy: Math.max(0, oy), area: Math.max(0, ox) * Math.max(0, oy) };
}

export function markerStats(spec) {
  const ms = spec.markers || [];
  return {
    total: ms.length,
    read: ms.filter((m) => m.status === "read").length,
    partial: ms.filter((m) => m.status === "partial").length,
    unread: ms.filter((m) => m.status === "unread").length,
    unreadLimits: ms.filter((m) => (UNREAD.some((p) => (m.limit || "").includes(p)) || UNREAD_EN.some((p) => (m.limit || "").toLowerCase().includes(p)))).length,
  };
}

/* ── 검사 ─────────────────────────────────────────────────── */

/**
 * 사양 → { items, errors, warnings, publishable, stats }
 * level: 'error' 는 생성을 막고, 'warn' 은 남기되 생성할 수 있다.
 */
export function lintSpec(spec, lang = "ko") {
  const t = MSG[lang === "en" ? "en" : "ko"];
  const items = [];
  const err = (code, message, where = "") => items.push({ level: "error", code, message, where });
  const warn = (code, message, where = "") => items.push({ level: "warn", code, message, where });
  const ko = lang !== "en";
  const H = ko ? HEDGE : HEDGE_EN;
  const I = ko ? IDENTITY : IDENTITY_EN;
  const U = ko ? UNREAD : UNREAD_EN;
  const ms = Array.isArray(spec.markers) ? spec.markers : [];

  for (const m of ms) {
    const n = m.n;
    const obs = String(m.observe || "");
    const bas = String(m.basis || "");
    const lim = String(m.limit || "");
    if (!obs.trim()) err("observe_empty", t.observeEmpty(n), `marker ${n}`);
    for (const w of H) {
      if (obs.includes(w)) err("hedge", t.hedge(n, "observe", w), `marker ${n}`);
      if (bas.includes(w)) err("hedge", t.hedge(n, "basis", w), `marker ${n}`);
    }
    for (const w of I) {
      if (obs.includes(w) || bas.includes(w)) err("identity", t.identity(n, w), `marker ${n}`);
    }
    if (!lim.trim()) err("limit_empty", t.limitEmpty(n), `marker ${n}`);
    if (!STATUSES.includes(m.status)) err("status_value", t.statusValue(n, m.status), `marker ${n}`);
    if (m.status === "unread" && lim.trim() && !U.some((p) => lim.toLowerCase().includes(String(p).toLowerCase()))) {
      err("status_limit", t.statusLimit(n), `marker ${n}`);
    }
    const box = m.box || [0, 0, 0, 0];
    if (box[0] < 0 || box[1] < 0 || box[0] + box[2] > 100 || box[1] + box[3] > 100) {
      err("box_out", t.boxOut(n), `marker ${n}`);
    }
    const chip = m.chip || [0, 0];
    if (chip[0] < 0 || chip[1] < 0 || chip[0] > 100 || chip[1] > 100) {
      err("chip_out", t.chipOut(n), `marker ${n}`);
    }
    const blob = `${obs} ${bas} ${lim}`;
    const exempt = /환산하지 않|not converted|no conversion/.test(blob);
    if (!exempt && UNIT.some((re) => re.test(blob))) {
      warn("unit", t.unit(n), `marker ${n}`);
    }
    if (String(m.label || "").length > 24) warn("label_long", t.labelLong(n), `marker ${n}`);
  }

  // 번호 연속·중복
  const nums = ms.map((m) => Number(m.n));
  const sorted = [...nums].sort((a, b) => a - b);
  if (sorted.some((v, i) => v !== i + 1)) err("numbering", t.numbering());
  if (new Set(nums).size !== nums.length) err("dup_number", t.dupNumber());

  // 박스 겹침 · 칩 침범
  for (let i = 0; i < ms.length; i++) {
    for (let j = i + 1; j < ms.length; j++) {
      const { ox, oy } = overlap(ms[i].box || [0, 0, 0, 0], ms[j].box || [0, 0, 0, 0]);
      if (ox > 0.5 && oy > 0.5) {
        warn("box_overlap", t.boxOverlap(ms[i].n, ms[j].n, num(ox, 1), num(oy, 1)), `marker ${ms[i].n}/${ms[j].n}`);
      }
    }
    if (!ms[i].chip) continue;
    const [cx, cy] = ms[i].chip;
    for (let j = 0; j < ms.length; j++) {
      if (i === j) continue;
      const b = ms[j].box || [0, 0, 0, 0];
      if (cx > b[0] && cx < b[0] + b[2] && cy > b[1] && cy < b[1] + b[3]) {
        warn("chip_over_box", t.chipOverBox(ms[i].n, ms[j].n), `marker ${ms[i].n}`);
        break;
      }
    }
  }

  // 메타
  const meta = Array.isArray(spec.meta) ? spec.meta : [];
  const keys = meta.map((r) => String(r[0] || "").toLowerCase());
  const need = ko ? REQUIRED_META_KO : REQUIRED_META_EN;
  for (const k of need) {
    if (!keys.some((v) => v.includes(k.toLowerCase()))) {
      err("meta_missing", t.metaMissing(k), "meta");
    }
  }
  const rightsRow = meta.find((r) => String(r[0] || "").toLowerCase().includes(ko ? "권리" : "rights"));
  if (!rightsRow) {
    err("rights_missing", t.rightsMissing(), "meta");
  } else if (!RIGHTS_RE.test(String(rightsRow[1] || "").trim())) {
    err("rights_grade", t.rightsGrade(), "meta");
  }

  // 약속·출처·안내
  if (!String(spec.promise || "").trim()) warn("promise_empty", t.promiseEmpty(), "promise");
  const sources = (spec.sources || []).filter((s) => String(s).trim());
  if (sources.length < 2) warn("sources_few", t.sourcesFew(sources.length), "sources");
  const notices = (spec.notices || []).filter((s) => String(s).trim());
  const hasRights = notices.some((s) => /권리|rights/i.test(s));
  const hasEthics = notices.some((s) => /윤리|ethic/i.test(s));
  if (!hasRights || !hasEthics) warn("notices_few", t.noticesFew(), "notices");

  // 분포
  const stats = markerStats(spec);
  if (stats.unreadLimits === 0) err("no_unread", t.noUnread(), "markers");
  if (stats.total < 3) warn("markers_few", t.markersFew(stats.total), "markers");
  if (stats.total > 12) warn("markers_many", t.markersMany(stats.total), "markers");
  if (stats.total && stats.read === 0) warn("read_none", t.readNone(), "markers");

  // 라벨 중복
  const seen = new Map();
  for (const m of ms) {
    const label = String(m.label || "").trim();
    if (!label) continue;
    if (seen.has(label)) warn("label_dup", t.labelDup(m.n, label), `marker ${m.n}`);
    seen.set(label, true);
  }

  const errors = items.filter((i) => i.level === "error");
  const warnings = items.filter((i) => i.level === "warn");
  return { items, errors, warnings, publishable: errors.length === 0, stats, lang: ko ? "ko" : "en" };
}

/* ── 카드 생성 ─────────────────────────────────────────────── */

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const STATUS_LABEL = { ko: { read: "읽힘", partial: "일부", unread: "판독 불가" }, en: { read: "read", partial: "partial", unread: "unread" } };
const CARD_TEXT = {
  ko: { legend: "표시한 곳", sources: "출처", notices: "안내", unreadable: "판독 불가", meta: "기록 정보", promise: "이 카드가 하는 일" },
  en: { legend: "Marked places", sources: "Sources", notices: "Notices", unreadable: "unreadable", meta: "Record", promise: "What this card does" },
};

/**
 * 사양 → 카드 HTML 한 장.
 * standalone=false 이면 iframe 미리보기용 조각(<!doctype> 없이 <style>+본문).
 */
export function renderCardHTML(spec, opts = {}) {
  const lang = opts.lang === "en" ? "en" : "ko";
  const T = CARD_TEXT[lang];
  const SL = STATUS_LABEL[lang];
  const ms = [...(spec.markers || [])].sort((a, b) => a.n - b.n);
  const meta = spec.meta || [];
  const sources = (spec.sources || []).filter(Boolean);
  const notices = (spec.notices || []).filter(Boolean);
  const img = spec.image || {};
  const stageInner =
    img.kind === "data" && img.data
      ? `<img src="${esc(img.data)}" alt="${esc(spec.title || "")}">`
      : img.kind === "builtin"
        ? `<img src="${esc(img.path || "assets/specimen.svg")}" alt="${esc(spec.title || "")}">`
        : `<div class="blank">${lang === "ko" ? "이미지를 올리면 여기에 놓입니다." : "Your image will sit here."}</div>`;

  const marks = ms
    .map((m) => {
      const [l, t, w, h] = (m.box || [0, 0, 0, 0]).map((v) => num(v, 2));
      const [cx, cy] = (m.chip || [l, t]).map((v) => num(v, 2));
      return `<span class="mk s-${esc(m.status)}" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%"></span>` +
        `<span class="bd s-${esc(m.status)}" style="left:${cx}%;top:${cy}%">${esc(m.n)}</span>`;
    })
    .join("");

  const metaRows = meta
    .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`)
    .join("");

  const legend = ms
    .map(
      (m) => `<li class="lg s-${esc(m.status)}">
        <span class="n">${esc(m.n)}</span>
        <div>
          <p class="lb"><b>${esc(m.label)}</b> <span class="st">${esc(SL[m.status] || m.status)}</span></p>
          <p class="ob">${esc(m.observe)}</p>
          ${m.basis ? `<p class="ba"><span class="k">${lang === "ko" ? "근거" : "basis"}</span> ${esc(m.basis)}</p>` : ""}
          ${m.limit ? `<p class="li"><span class="k">${lang === "ko" ? "한계" : "limit"}</span> ${esc(m.limit)}</p>` : ""}
        </div>
      </li>`
    )
    .join("");

  const CSS = `
:root{--bg:#f4efe3;--cell:#fffdf6;--label:#ece3cf;--line:#d6cbb4;--ink:#1d1b17;--dim:#5c5546;--faint:#7a7161;--acc:#8a3033;--indigo:#2b3f5c;--stage:#c9bda6}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:"Noto Serif KR","Nanum Myeongjo","Apple SD Gothic Neo",Georgia,serif;font-size:16px;line-height:1.72}
.wrap{max-width:980px;margin:0 auto;padding:clamp(22px,4vw,46px) clamp(14px,3.5vw,36px) 56px}
.kick{font:700 11px/1.4 ui-monospace,monospace;letter-spacing:.14em;color:var(--acc);margin:0 0 8px}
h1{font-size:clamp(23px,3.8vw,32px);line-height:1.3;margin:0 0 8px;letter-spacing:-.02em}
.sub{color:var(--dim);font-size:clamp(14px,1.7vw,15.5px);margin:0 0 6px}
.promise{color:var(--acc);font-size:13.5px;font-weight:700;margin:0 0 22px}
table.meta{width:100%;border-collapse:collapse;border:1px solid var(--line);margin:0 0 24px;font-size:14px}
table.meta th{background:var(--label);color:#4b4335;text-align:left;white-space:nowrap;width:104px;padding:9px 12px;border:1px solid var(--line);vertical-align:top;font-weight:700}
table.meta td{background:var(--cell);padding:9px 13px;border:1px solid var(--line);line-height:1.6}
.stage{position:relative;border:1px solid var(--stage);background:var(--cell);line-height:0;margin:0 0 8px}
.stage img{width:100%;height:auto;display:block}
.stage .blank{aspect-ratio:10/7;display:grid;place-items:center;color:var(--faint);font-size:14px;line-height:1.6}
.mk{position:absolute;border:2px dashed #b0762a;pointer-events:none}
.mk.s-unread{border-color:#8a3033}
.mk.s-read{border-color:#2b5c45}
.bd{position:absolute;width:28px;height:28px;border-radius:50%;background:var(--acc);color:#fff;font:700 13px/1 ui-sans-serif,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;transform:translate(-50%,-50%);box-shadow:0 1px 3px rgba(29,27,23,.3)}
.bd.s-read{background:#2b5c45}
.bd.s-partial{background:#8a5a10}
.cap{font-size:12px;color:var(--faint);margin:0 0 22px}
.legend{list-style:none;margin:0 0 26px;padding:0;display:grid;gap:14px}
.lg{display:grid;grid-template-columns:34px minmax(0,1fr);gap:10px;padding-bottom:14px;border-bottom:1px solid var(--line)}
.lg:last-child{border-bottom:0;padding-bottom:0}
.lg .n{width:26px;height:26px;border-radius:50%;background:var(--acc);color:#fff;font:700 12px/1 ui-sans-serif,system-ui,sans-serif;display:flex;align-items:center;justify-content:center}
.lg.s-read .n{background:#2b5c45}.lg.s-partial .n{background:#8a5a10}
.lg p{margin:0}
.lb b{font-size:15.5px}
.st{font:700 11px/1.6 ui-monospace,monospace;color:var(--acc);margin-left:6px}
.lg.s-read .st{color:#2b5c45}.lg.s-partial .st{color:#8a5a10}
.ob{font-size:14.8px;line-height:1.72}
.ba,.li{font-size:13.8px;line-height:1.7;color:var(--dim);margin-top:3px!important}
.k{font:700 10.5px/1.4 ui-monospace,monospace;letter-spacing:.08em;color:var(--faint);margin-right:4px}
.foot{border-top:1px solid var(--line);padding-top:16px;margin-top:6px}
.foot h2{font:700 12px/1.4 ui-monospace,monospace;letter-spacing:.1em;color:var(--faint);margin:0 0 8px}
.foot p{color:var(--faint);font-size:12.8px;line-height:1.75;margin:0 0 10px}
.foot b{color:var(--ink)}
.wm{position:absolute;right:12px;bottom:12px;pointer-events:none}
.wm span{display:inline-block;font:700 11px/1.4 ui-monospace,monospace;letter-spacing:.22em;color:rgba(138,48,51,.62);border:1px solid rgba(138,48,51,.42);border-radius:3px;padding:3px 7px;background:rgba(255,253,246,.55)}
@media print{
  @page{size:A4;margin:14mm}
  body{background:#fff;font-size:10.5pt}
  .wrap{padding:0;max-width:none}
  .stage{break-inside:avoid}
  .lg{break-inside:avoid}
}
`;

  const body = `
<div class="wrap">
  <p class="kick">${lang === "ko" ? "기록물 판독 카드" : "Reading card"}</p>
  <h1>${esc(spec.title || "")}</h1>
  ${spec.subtitle ? `<p class="sub">${esc(spec.subtitle)}</p>` : ""}
  ${spec.promise ? `<p class="promise">${esc(spec.promise)}</p>` : ""}
  ${metaRows ? `<table class="meta"><tbody>${metaRows}</tbody></table>` : ""}
  <div class="stage">
    ${stageInner}
    ${marks}
    ${spec.watermark ? `<div class="wm"><span>${esc(spec.watermark)}</span></div>` : ""}
  </div>
  <p class="cap">${lang === "ko" ? "표시는 화면에서 읽히는 위치를 가리킵니다. 점선은 판독의 경계이지 기록의 경계가 아닙니다." : "Markers point at what is legible on this face. A dashed line marks a reading boundary, not a record boundary."}</p>
  <ol class="legend">${legend}</ol>
  <div class="foot">
    ${sources.length ? `<h2>${esc(T.sources)}</h2>${sources.map((s) => `<p>${esc(s)}</p>`).join("")}` : ""}
    ${notices.length ? `<h2>${esc(T.notices)}</h2>${notices.map((s) => `<p>${esc(s)}</p>`).join("")}` : ""}
  </div>
</div>`;

  if (opts.standalone === false) return `<style>${CSS}</style>${body}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(spec.title || (lang === "ko" ? "판독 카드" : "Reading card"))}</title>
<style>${CSS}</style>
</head>
<body>
${body}
</body>
</html>`;
}

/* ── 내보내기 ─────────────────────────────────────────────── */

export function toMarkdown(spec, lang = "ko") {
  const ko = lang !== "en";
  const lines = [];
  lines.push(`# ${spec.title || ""}`);
  if (spec.subtitle) lines.push(`> ${spec.subtitle}`);
  if (spec.promise) lines.push(`\n**${ko ? "약속" : "Promise"}** — ${spec.promise}`);
  if ((spec.meta || []).length) {
    lines.push(`\n## ${ko ? "기록 정보" : "Record"}\n`);
    for (const [k, v] of spec.meta) lines.push(`- **${k}** — ${v}`);
  }
  lines.push(`\n## ${ko ? "표시" : "Markers"}\n`);
  for (const m of [...spec.markers].sort((a, b) => a.n - b.n)) {
    const st = STATUS_LABEL[ko ? "ko" : "en"][m.status] || m.status;
    lines.push(`### ${m.n}. ${m.label} (${st})`);
    lines.push(`- ${ko ? "관찰" : "Observe"}: ${m.observe}`);
    if (m.basis) lines.push(`- ${ko ? "근거" : "Basis"}: ${m.basis}`);
    if (m.limit) lines.push(`- ${ko ? "한계" : "Limit"}: ${m.limit}`);
    lines.push("");
  }
  if ((spec.sources || []).length) {
    lines.push(`## ${ko ? "출처" : "Sources"}\n`);
    for (const s of spec.sources) lines.push(`- ${s}`);
  }
  if ((spec.notices || []).length) {
    lines.push(`## ${ko ? "안내" : "Notices"}\n`);
    for (const s of spec.notices) lines.push(`- ${s}`);
  }
  return lines.join("\n");
}

export function newMarker(n, box = [10, 10, 24, 14]) {
  const [l, t, w, h] = box;
  return {
    n,
    label: "",
    status: "partial",
    box,
    chip: [Math.max(1, l - 3), Math.max(1, t - 3)],
    observe: "",
    basis: "",
    limit: "",
  };
}

export function renumber(markers) {
  return markers.map((m, i) => ({ ...m, n: i + 1 }));
}
