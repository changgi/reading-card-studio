import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  lintSpec,
  renderCardHTML,
  toMarkdown,
  markerStats,
  overlap,
  newMarker,
  renumber,
} from "../assets/spec.js";

const ROOT = path.resolve(__dirname, "..");
const SAMPLE_KO = JSON.parse(fs.readFileSync(path.join(ROOT, "data/sample-spec.json"), "utf8"));
const SAMPLE_EN = JSON.parse(fs.readFileSync(path.join(ROOT, "data/sample-spec-en.json"), "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));

function baseSpec() {
  return {
    title: "시험 카드",
    subtitle: "",
    promise: "보이는 것만 적었습니다.",
    image: { kind: "builtin", path: "assets/specimen.svg" },
    meta: [
      ["제목", "시험"],
      ["식별번호", "T-1"],
      ["생산", "합성"],
      ["소재", "없음"],
      ["시기", "없음"],
      ["권리", "B · 합성"],
    ],
    markers: [
      { n: 1, label: "칸1", status: "read", box: [10, 10, 20, 10], chip: [7, 8], observe: "획이 있다.", basis: "인쇄선과 다르다.", limit: "글자는 판독 불가." },
      { n: 2, label: "칸2", status: "partial", box: [40, 10, 20, 10], chip: [37, 8], observe: "먹이 번졌다.", basis: "색이 다르다.", limit: "원인은 판정 불가." },
      { n: 3, label: "칸3", status: "unread", box: [70, 10, 20, 10], chip: [67, 8], observe: "흰 획이 겹쳤다.", basis: "밝기가 높다.", limit: "무슨 글자인지 판독 불가." },
    ],
    sources: ["도해 — 합성", "서식 — 참고"],
    notices: ["권리 — 합성", "윤리 — 실제 인물 아님"],
  };
}

const codes = (r) => r.items.map((i) => i.code);

describe("겹침 계산", () => {
  it("겹치는 넓이", () => {
    const o = overlap([0, 0, 10, 10], [5, 5, 10, 10]);
    expect(o.ox).toBe(5);
    expect(o.oy).toBe(5);
    expect(o.area).toBe(25);
  });
  it("닿기만 하면 0", () => {
    expect(overlap([0, 0, 10, 10], [10, 0, 10, 10]).ox).toBe(0);
  });
  it("떨어져 있으면 0", () => {
    expect(overlap([0, 0, 5, 5], [20, 20, 5, 5]).area).toBe(0);
  });
});

describe("표시 통계", () => {
  it("상태별로 센다", () => {
    const s = markerStats(baseSpec());
    expect(s.total).toBe(3);
    expect(s.read).toBe(1);
    expect(s.partial).toBe(1);
    expect(s.unread).toBe(1);
  });
  it("판독 불가 문장 수를 센다", () => {
    expect(markerStats(baseSpec()).unreadLimits).toBe(3);
  });
});

describe("표본 사양", () => {
  it("한국어 표본은 오류·경고가 없다", () => {
    const r = lintSpec(SAMPLE_KO, "ko");
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(r.publishable).toBe(true);
  });
  it("영문 표본도 통과한다", () => {
    const r = lintSpec(SAMPLE_EN, "en");
    expect(r.errors).toEqual([]);
    expect(r.publishable).toBe(true);
  });
  it("표본은 10개 표시 · 읽힘 4", () => {
    const r = lintSpec(SAMPLE_KO, "ko");
    expect(r.stats.total).toBe(10);
    expect(r.stats.read).toBe(4);
    expect(r.stats.unread).toBe(1);
  });
  it("기본 사양도 통과한다", () => {
    expect(lintSpec(baseSpec(), "ko").publishable).toBe(true);
  });
});

describe("규칙 — 추정·신원", () => {
  it("관찰의 추정 어휘를 막는다", () => {
    const s = baseSpec();
    s.markers[0].observe = "글자가 柳로 보인다.";
    const r = lintSpec(s, "ko");
    expect(r.publishable).toBe(false);
    expect(codes(r)).toContain("hedge");
  });
  it("근거의 추정 어휘도 막는다", () => {
    const s = baseSpec();
    s.markers[1].basis = "아마 1930년대일 것이다.";
    expect(codes(lintSpec(s, "ko"))).toContain("hedge");
  });
  it("영문 추정 어휘도 막는다", () => {
    const s = clone(SAMPLE_EN);
    s.markers[0].observe = "The text appears to be a name.";
    expect(codes(lintSpec(s, "en"))).toContain("hedge");
  });
  it("화면 밖 신원 표현을 막는다", () => {
    const s = baseSpec();
    s.markers[0].observe = "독립운동가의 카드다.";
    expect(codes(lintSpec(s, "ko"))).toContain("identity");
  });
  it("영문 신원 표현도 막는다", () => {
    const s = clone(SAMPLE_EN);
    s.markers[0].basis = "It is the card of an independence fighter.";
    expect(codes(lintSpec(s, "en"))).toContain("identity");
  });
  it("한계가 비면 오류", () => {
    const s = baseSpec();
    s.markers[2].limit = "";
    expect(codes(lintSpec(s, "ko"))).toContain("limit_empty");
  });
  it("관찰이 비면 오류", () => {
    const s = baseSpec();
    s.markers[0].observe = "  ";
    expect(codes(lintSpec(s, "ko"))).toContain("observe_empty");
  });
});

describe("규칙 — 상태", () => {
  it("상태 값이 아니면 오류", () => {
    const s = baseSpec();
    s.markers[0].status = "maybe";
    expect(codes(lintSpec(s, "ko"))).toContain("status_value");
  });
  it("unread 인데 한계에 판독 불가가 없으면 오류", () => {
    const s = baseSpec();
    s.markers[2].limit = "글자가 흐리다.";
    expect(codes(lintSpec(s, "ko"))).toContain("status_limit");
  });
  it("판독 불가 0건이면 치명 오류", () => {
    const s = baseSpec();
    s.markers[0].limit = "글자가 흐리다.";
    s.markers[1].limit = "원인을 모른다.";
    s.markers[2].limit = "무슨 글자인지 모른다.";
    s.markers[2].status = "partial";
    expect(codes(lintSpec(s, "ko"))).toContain("no_unread");
  });
  it("읽힘이 하나도 없으면 경고", () => {
    const s = baseSpec();
    s.markers.forEach((m) => (m.status = "partial"));
    expect(codes(lintSpec(s, "ko"))).toContain("read_none");
  });
});

describe("규칙 — 번호·경계", () => {
  it("번호가 비면 오류", () => {
    const s = baseSpec();
    s.markers[2].n = 4;
    expect(codes(lintSpec(s, "ko"))).toContain("numbering");
  });
  it("번호가 겹치면 오류", () => {
    const s = baseSpec();
    s.markers[2].n = 2;
    const c = codes(lintSpec(s, "ko"));
    expect(c).toContain("dup_number");
  });
  it("박스가 화면을 벗어나면 오류", () => {
    const s = baseSpec();
    s.markers[0].box = [95, 10, 20, 10];
    expect(codes(lintSpec(s, "ko"))).toContain("box_out");
  });
  it("칩이 화면을 벗어나면 오류", () => {
    const s = baseSpec();
    s.markers[0].chip = [120, 10];
    expect(codes(lintSpec(s, "ko"))).toContain("chip_out");
  });
  it("박스가 겹치면 경고", () => {
    const s = baseSpec();
    s.markers[1].box = [15, 12, 20, 10];
    const r = lintSpec(s, "ko");
    expect(codes(r)).toContain("box_overlap");
    expect(r.publishable).toBe(true);
  });
});

describe("규칙 — 메타·출처·안내", () => {
  it("필수 행이 없으면 오류", () => {
    const s = baseSpec();
    s.meta = s.meta.filter(([k]) => k !== "생산");
    expect(codes(lintSpec(s, "ko"))).toContain("meta_missing");
  });
  it("권리 행이 없으면 오류", () => {
    const s = baseSpec();
    s.meta = s.meta.filter(([k]) => k !== "권리");
    const c = codes(lintSpec(s, "ko"));
    expect(c).toContain("rights_missing");
  });
  it("권리 등급이 B·C 가 아니면 오류", () => {
    const s = baseSpec();
    s.meta = s.meta.map(([k, v]) => (k === "권리" ? [k, "확인 필요"] : [k, v]));
    expect(codes(lintSpec(s, "ko"))).toContain("rights_grade");
  });
  it("약속이 비면 경고", () => {
    const s = baseSpec();
    s.promise = "";
    const r = lintSpec(s, "ko");
    expect(codes(r)).toContain("promise_empty");
    expect(r.publishable).toBe(true);
  });
  it("출처가 하나면 경고", () => {
    const s = baseSpec();
    s.sources = ["하나"];
    expect(codes(lintSpec(s, "ko"))).toContain("sources_few");
  });
  it("권리·윤리 안내가 없으면 경고", () => {
    const s = baseSpec();
    s.notices = ["판독 한정 — 한 면이다."];
    expect(codes(lintSpec(s, "ko"))).toContain("notices_few");
  });
  it("영문 메타 이름도 인정한다", () => {
    const r = lintSpec(SAMPLE_EN, "en");
    expect(codes(r)).not.toContain("meta_missing");
  });
});

describe("규칙 — 단위·분량·라벨", () => {
  it("척관법을 환산하면 경고", () => {
    const s = baseSpec();
    s.markers[0].limit = "尺 5를 151cm로 환산했다.";
    expect(codes(lintSpec(s, "ko"))).toContain("unit");
  });
  it("환산하지 않았다고 적으면 경고 없음", () => {
    const s = baseSpec();
    s.markers[0].limit = "尺 수치는 환산하지 않았다.";
    expect(codes(lintSpec(s, "ko"))).not.toContain("unit");
  });
  it("표시가 3개 미만이면 경고", () => {
    const s = baseSpec();
    s.markers = s.markers.slice(0, 2).map((m, i) => ({ ...m, n: i + 1 }));
    expect(codes(lintSpec(s, "ko"))).toContain("markers_few");
  });
  it("표시가 12개를 넘으면 경고", () => {
    const s = baseSpec();
    for (let i = 4; i <= 14; i++) {
      s.markers.push({ ...baseSpec().markers[0], n: i, box: [10 + (i - 4) * 6, 60, 5, 5], chip: [10 + (i - 4) * 6, 58] });
    }
    expect(codes(lintSpec(s, "ko"))).toContain("markers_many");
  });
  it("긴 라벨은 경고", () => {
    const s = baseSpec();
    s.markers[0].label = "아주 길고 긴 라벨 이름이 스물네 자를 넘어갑니다";
    expect(codes(lintSpec(s, "ko"))).toContain("label_long");
  });
  it("같은 라벨은 경고", () => {
    const s = baseSpec();
    s.markers[1].label = s.markers[0].label;
    expect(codes(lintSpec(s, "ko"))).toContain("label_dup");
  });
});

describe("카드 생성", () => {
  it("표시 수만큼 번호가 나온다", () => {
    const html = renderCardHTML(SAMPLE_KO, { lang: "ko" });
    const chips = (html.match(/class="bd /g) || []).length;
    expect(chips).toBe(10);
  });
  it("완결 문서다", () => {
    const html = renderCardHTML(SAMPLE_KO, { lang: "ko" });
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain('lang="ko"');
    expect(html).toContain("</html>");
  });
  it("영문 카드는 lang=en", () => {
    const html = renderCardHTML(SAMPLE_EN, { lang: "en" });
    expect(html).toContain('lang="en"');
    expect(html).not.toMatch(/[\uac00-\ud7af]/);
  });
  it("미리보기 조각에는 doctype 이 없다", () => {
    const html = renderCardHTML(SAMPLE_KO, { lang: "ko", standalone: false });
    expect(html.startsWith("<style>")).toBe(true);
  });
  it("HTML 을 이스케이프한다", () => {
    const s = baseSpec();
    s.title = "<script>alert(1)</script>";
    const html = renderCardHTML(s, { lang: "ko" });
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });
  it("올린 이미지는 data URL 로 그대로 들어간다", () => {
    const s = baseSpec();
    s.image = { kind: "data", data: "data:image/png;base64,AAAA" };
    expect(renderCardHTML(s, { lang: "ko" })).toContain("data:image/png;base64,AAAA");
  });
  it("표본 도해 경로를 넣는다", () => {
    expect(renderCardHTML(SAMPLE_KO, { lang: "ko" })).toContain("assets/specimen.svg");
  });
  it("메타 행이 모두 들어간다", () => {
    const html = renderCardHTML(SAMPLE_KO, { lang: "ko" });
    for (const [k] of SAMPLE_KO.meta) expect(html).toContain(k);
  });
  it("안내문이 들어간다", () => {
    const html = renderCardHTML(SAMPLE_KO, { lang: "ko" });
    expect(html).toContain("판독 한정");
  });
});

describe("Markdown", () => {
  it("표시마다 관찰·한계가 들어간다", () => {
    const md = toMarkdown(SAMPLE_KO, "ko");
    expect(md).toContain("## 표시");
    expect((md.match(/^### /gm) || []).length).toBe(10);
    expect(md).toContain("한계");
  });
  it("출처·안내가 들어간다", () => {
    const md = toMarkdown(SAMPLE_KO, "ko");
    expect(md).toContain("## 출처");
    expect(md).toContain("## 안내");
  });
  it("영문 Markdown 은 한글이 없다", () => {
    expect(toMarkdown(SAMPLE_EN, "en")).not.toMatch(/[\uac00-\ud7af]/);
  });
});

describe("표시 만들기·번호", () => {
  it("새 표시는 기본 상자를 갖는다", () => {
    const m = newMarker(3);
    expect(m.n).toBe(3);
    expect(m.box.length).toBe(4);
    expect(m.status).toBe("partial");
  });
  it("번호를 다시 매긴다", () => {
    const ms = renumber([{ n: 5 }, { n: 9 }]);
    expect(ms.map((m) => m.n)).toEqual([1, 2]);
  });
});
