/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"0 전송": "0 sent",
"01 — 카드 정보": "01 — card details",
"02 — 표시": "02 — markers",
"03 — 검사": "03 — check",
"04 — 카드": "04 — card",
"05 — 규칙": "05 — rules",
"22종": "22 rules",
"3단계": "3 levels",
"GitHub 저장소": "GitHub repository",
"HTML 저장": "Save HTML",
"MIT 라이선스": "MIT licence",
"Markdown 저장": "Save Markdown",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data processed (no server)",
"· 외부 CDN 0 · 정적 페이지": "· zero external CDN · static page",
"「로 보인다」·「아마」·「추정」 같은 말이 관찰·근거에 들어가면 오류입니다. 카드 위에서 보이는 것과 생각한 것을 섞으면, 읽는 사람은 어디까지가 관찰인지 알 수 없습니다.": "Words such as “appears to”, “probably” or “presumably” in observe or basis are errors. Mixing what the card shows with what you think leaves the reader unable to see where observation ends.",
"「열사」·「독립운동가」·「수감」처럼 이미지에 적혀 있지 않은 신원·맥락을 관찰란에 쓰면 오류입니다. 그런 서술은 기록 바깥의 지식이며, 필요하면 출처와 함께 따로 적어야 합니다.": "Writing an identity or context the image does not carry — “activist”, “independence fighter”, “imprisoned” — is an error in the observe field. Such statements are knowledge from outside the record and belong elsewhere, with a source.",
"「판독 불가」 0건을 의심합니다": "Zero “unreadable” statements is suspect",
"값": "Value",
"검사": "Check",
"검사 규칙": "Check rules",
"검사 통과 · 경고 0": "passed · 0 warnings",
"검사를 통과해야 저장할 수 있습니다.": "Export unlocks once the check passes.",
"경고": "Warning",
"규칙": "Rules",
"그대로 인쇄되는 한 장": "One page that prints as it is",
"기록 정보": "Record details",
"기록물 한 면 위에 읽히는 곳과 읽히지 않는 곳을 나눠 표시하고, 그 옆에 근거와 한계를 적습니다. 추정 어휘·화면 밖 신원 단정·한계 누락을 검사해, 그대로 인쇄할 수 있는 판독 카드 한 장으로 만듭니다.": "On one face of a record, mark what can be read and what cannot, and write the basis and the limit beside each mark. Hedging words, identity claims that go beyond the image and missing limits are checked before a print-ready reading card is produced.",
"기록물 한 면에서 읽히는 것과 읽히지 않는 것을 나눠 표시하고, 추정·단정·한계 누락을 검사해 인쇄 가능한 카드 한 장으로 만듭니다. 카드는 결론이 아니라 판독의 경계입니다.": "It separates what can be read from what cannot on one face of a record, checks hedging, assertions and missing limits, and produces one print-ready card. The card is a boundary of reading, not a conclusion.",
"내 기록물 올리기": "Upload my own record",
"만든 사람": "Made by",
"모든 것이 읽혔다고 적은 카드는 대개 읽히지 않는 것을 지운 카드입니다. 판독 불가·확정 불가 표현이 하나도 없으면 생성되지 않습니다. 한계가 비어 있어도 마찬가지입니다.": "A card claiming everything was read usually had the unreadable parts erased. If no “unreadable” or “undetermined” statement appears, the card is not generated; an empty limit is treated the same way.",
"무엇을 막고, 무엇을 남기는가": "What it blocks, what it keeps",
"미리보기는 실제로 내려받는 카드와 같은 HTML입니다. 이미지를 올렸다면 그 이미지가 카드 안에 함께 들어갑니다(외부 링크 없음).": "The preview is the same HTML you download. If you uploaded an image, it is embedded inside the card (no external link).",
"바닥글 링크": "Footer links",
"버전": "Version",
"부제": "Subtitle",
"사양 JSON": "Spec JSON",
"사양 불러오기": "Load a spec",
"사용 안내": "How to use",
"삭제": "Delete",
"상자를 그리면 표시가 하나 생깁니다. 무엇이 보이는지(관찰), 왜 그렇게 읽는지(근거), 무엇을 확정하지 않았는지(한계)를 적습니다. 한계를 비우면 검사에서 막힙니다.": "Drawing a box adds a marker. Write what is visible (observe), why it reads that way (basis) and what is not settled (limit). An empty limit is blocked by the check.",
"생성 전 검사 규칙": "checked before generation",
"생성 전에, 규율부터": "Discipline before generation",
"소스": "Source",
"약속 — 이 카드가 하지 않는 일": "Promise — what this card does not do",
"오류": "Error",
"올린 이미지는 어디로도 전송되지 않습니다. 표시 좌표·문장·사양은 이 탭 안에서만 계산되고, 저장은 내려받기로만 됩니다. 기록물에는 비공개 정보가 들어갈 수 있으므로 이 기본값을 바꾸지 않았습니다.": "Uploaded images are sent nowhere. Coordinates, sentences and the spec are computed inside this tab, and saving happens only by download. Records may contain closed information, so this default has not been changed.",
"원본의 검사기는 경고가 하나도 없는 것이 오히려 경고라고 적었습니다. 여기서는 오류가 하나라도 있으면 카드 생성이 막히고, 경고는 남긴 채 생성할 수 있습니다.": "The original linter noted that no warnings at all is itself a warning. Here a single error blocks generation, while warnings may stay and the card can still be produced.",
"이 도구는 브라우저에서 카드를 만듭니다. JavaScript를 켜 주세요.": "This tool builds cards in your browser. Please enable JavaScript.",
"이 카드가 무엇을 다루는지 먼저 적습니다": "Say first what this card covers",
"이미지 올리기": "Upload an image",
"이미지 위를 끌어 상자를 그리세요": "Drag on the image to draw a box",
"이미지가 서버로 가지 않음": "the image never reaches a server",
"인쇄 · PDF": "Print · PDF",
"인쇄 가능": "print-ready",
"일부": "partial",
"읽히는 것만,": "Only what is legible,",
"읽힘": "read",
"읽힘 · 일부 · 판독 불가": "read · partial · unread",
"제목": "Title",
"제목·식별번호·생산·소재·시기·권리는 여섯 줄이 고정입니다. 권리는 등급(B·C)으로 시작해야 하고, 비어 있으면 생성되지 않습니다 — 공개 전 관문이기 때문입니다.": "Title, identifier, producer, holder, period and rights are six fixed rows. Rights must start with a grade (B or C); if it is missing the card is not generated, because that row is the gate before publication.",
"주요 섹션": "Main sections",
"추정 어휘를 막습니다": "Hedging words are blocked",
"카드": "Card",
"카드 정보": "Card details",
"판독 불가": "unread",
"판독 연습용 표본 카드 도해 — 표 위에 번호 표시가 놓일 자리": "Specimen card drawing for reading practice — where numbered marks would sit on the form",
"판독 카드": "Reading card",
"판독 카드 미리보기": "Reading card preview",
"판독 카드 홈": "Reading Card home",
"표본 도해가 열려 있습니다. 끌어서 상자를 그리면 표시가 추가됩니다.": "The specimen drawing is open. Drag to draw a box and a marker is added.",
"표본 도해로 되돌리기": "Back to the specimen drawing",
"표본 카드": "Specimen card",
"표본 카드 요약": "Specimen card summary",
"표본 카드로 시작": "Start with the specimen card",
"표시": "Markers",
"표시 추가": "Add marker",
"표시할 기록물 이미지": "Record image to mark",
"표시할 이미지 — 끌어서 상자 그리기": "Image to mark — drag to draw a box",
"표시할 이미지로 바로 가기": "Skip to the image",
"표시합니다": "gets marked",
"합성 도해 · 10개 표시": "synthetic drawing · 10 markers",
"항목": "Field",
"행 추가": "Add row",
"화면 밖 신원을 막습니다": "Identity beyond the image is blocked"
};
  var RULES = [];
  var TITLE_EN = "Reading Card — mark only what is legible";
  var META_EN = {"description": "Mark what is legible and what is not on a single face of a record, write the basis and the limit beside each mark, and have hedging words, identity claims and missing limits checked before a print-ready reading card is produced. Images never leave the browser.", "og:locale": "en_US", "og:title": "Only what is legible gets marked", "og:description": "Mark read · partial · unread on one face of a record, check hedging and missing limits, and produce a print-ready card. Images are never sent.", "og:image:alt": "Reading Card screen — numbered marks and reading limits on a specimen card", "twitter:title": "Reading Card — mark only what is legible", "twitter:description": "Mark read, partial and unread on a record image, check hedging and missing limits, and export a print-ready card."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
