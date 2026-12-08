#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""화면 실조작 검증 (Playwright) — 26개 항목.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 표본 불러오기·상자 그리기·표시 편집·
검사 차단·내보내기·영문판까지 눌러 확인한다. 실패하면 종료코드 1.

사용법: python3 scripts/e2e_check.py [--headed] [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright  # noqa: E402


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), handler)
    httpd.allow_reuse_address = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not args.headed, args=["--disable-gpu", "--disable-dev-shm-usage"])
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        resp = page.goto(url, wait_until="load")
        page.wait_for_function("document.querySelectorAll('#marker-list .mk-card').length === 10", timeout=25000)

        check("응답 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("h1 하나", page.locator("h1").count() == 1)
        check("표본 10개 표시", page.locator("#marker-list .mk-card").count() == 10, str(page.locator("#marker-list .mk-card").count()))
        check("무대에 상자 10개", page.locator("#stage-marks .mk").count() == 10, str(page.locator("#stage-marks .mk").count()))
        check("무대에 번호 10개", page.locator("#stage-marks .bd").count() == 10)
        check("검사 오류 0", page.inner_text("#lint-errors") == "0", page.inner_text("#lint-errors"))
        check("검사 경고 0", page.inner_text("#lint-warnings") == "0", page.inner_text("#lint-warnings"))
        check("생성 가능 표시", "생성" in page.inner_text("#lint-gate"), page.inner_text("#lint-gate"))

        frame = page.frame_locator("#card-frame")
        check("미리보기 카드 — 표시 10개", frame.locator(".lg").count() == 10, str(frame.locator(".lg").count()))
        check("미리보기 카드 — 제목", "표본 카드" in frame.locator("h1").inner_text(), frame.locator("h1").inner_text()[:40])

        # 제목 편집 → 미리보기 갱신
        page.fill("#spec-title", "수정된 제목 — 검사용")
        page.wait_for_timeout(600)
        check("제목 편집 반영", "수정된 제목" in page.frame_locator("#card-frame").locator("h1").inner_text())

        # 추정 어휘 → 오류·내보내기 차단
        first_obs = page.locator("#marker-list textarea[data-field='observe']").first
        original = first_obs.input_value()
        first_obs.fill(original + " 글자가 柳로 보인다.")
        page.wait_for_timeout(500)
        n_err = int(page.inner_text("#lint-errors"))
        check("추정 어휘 — 오류 발생", n_err >= 1, f"errors={n_err}")
        check("오류 — 내보내기 잠김", page.locator("#export-html").is_disabled())
        first_obs.fill(original)
        page.wait_for_timeout(500)
        check("고치면 다시 열림", not page.locator("#export-html").is_disabled())

        # 표시 추가·삭제
        page.click("#add-marker")
        page.wait_for_timeout(400)
        check("표시 추가 — 11개", page.locator("#marker-list .mk-card").count() == 11, str(page.locator("#marker-list .mk-card").count()))
        page.locator("#marker-list [data-delmarker]").last.click()
        page.wait_for_timeout(400)
        check("표시 삭제 — 10개", page.locator("#marker-list .mk-card").count() == 10)

        # 무대에서 끌어 그리기
        stage = page.locator("#stage")
        stage.scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        box = stage.bounding_box()
        page.mouse.move(box["x"] + box["width"] * 0.62, box["y"] + box["height"] * 0.62)
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"] * 0.72, box["y"] + box["height"] * 0.72, steps=6)
        page.mouse.up()
        page.wait_for_timeout(500)
        check("끌어 그리기 — 11개", page.locator("#marker-list .mk-card").count() == 11, str(page.locator("#marker-list .mk-card").count()))
        check("그린 상자가 무대에 있음", page.locator("#stage-marks .mk").count() == 11)
        page.locator("#marker-list [data-delmarker]").last.click()
        page.wait_for_timeout(400)

        # 상태 변경 → 카드 클래스·검사
        select = page.locator("#marker-list select[data-field='status']").first
        select.select_option("unread")
        page.wait_for_timeout(500)
        check("unread + 한계 불일치 — 오류", int(page.inner_text("#lint-errors")) >= 1, page.inner_text("#lint-errors"))
        select.select_option("read")
        page.wait_for_timeout(500)

        # 권리 행 삭제 → 오류
        rows = page.locator("#meta-table tbody tr")
        idx = None
        for i in range(rows.count()):
            if "권리" in rows.nth(i).locator("input").first.input_value():
                idx = i
                break
        check("권리 행 찾음", idx is not None, str(idx))
        if idx is not None:
            rows.nth(idx).locator("[data-delmeta]").click()
            page.wait_for_timeout(500)
            check("권리 행 삭제 — 오류", "권리" in page.inner_text("#lint-list"), page.inner_text("#lint-list")[:60])
            page.click("#load-sample")
            page.wait_for_timeout(1200)
            check("표본 재로드 — 오류 0", page.inner_text("#lint-errors") == "0", page.inner_text("#lint-errors"))

        # 이미지 올리기
        page.set_input_files("#image-input", str(ROOT / "assets" / "favicon-32.png"))
        page.wait_for_timeout(1200)
        src = page.get_attribute("#stage-img", "src")
        check("이미지 올리기 — data URL", str(src).startswith("data:image/"), str(src)[:40])
        pv = page.frame_locator("#card-frame").locator(".stage img")
        pv_src = pv.get_attribute("src") or ""
        check("미리보기 — 올린 이미지", pv_src.startswith("data:image/"), pv_src[:40])
        page.click("#use-specimen")
        page.wait_for_timeout(400)
        check("표본 도해 복귀", "specimen.svg" in (page.get_attribute("#stage-img", "src") or ""))

        # 내보내기
        with page.expect_download() as dl:
            page.click("#export-html")
        d = dl.value
        check("HTML 내려받기", True, d.suggested_filename)
        with page.expect_download() as dl2:
            page.click("#export-md")
        check("Markdown 내려받기", True, dl2.value.suggested_filename)
        with page.expect_download() as dl3:
            page.click("#export-json")
        check("JSON 내려받기", True, dl3.value.suggested_filename)

        if shots:
            page.screenshot(path=str(shots / "e2e-01-card-1920.png"))
        check("넘침 0 (1920)", page.evaluate("document.documentElement.scrollWidth") <= 1920, f"{page.evaluate('document.documentElement.scrollWidth')}px")

        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(500)
        check("넘침 0 (390)", page.evaluate("document.documentElement.scrollWidth") <= 390, f"{page.evaluate('document.documentElement.scrollWidth')}px")
        if shots:
            page.screenshot(path=str(shots / "e2e-02-card-390.png"), full_page=True)

        # 영문판
        page.set_viewport_size({"width": 1920, "height": 1080})
        page.goto(url + "?lang=en", wait_until="load")
        page.wait_for_function("document.querySelectorAll('#marker-list .mk-card').length === 10", timeout=25000)
        check("영문판 lang=en", page.evaluate("document.documentElement.lang") == "en")
        check("영문판 제목", "specimen" in page.input_value("#spec-title").lower(), page.input_value("#spec-title")[:40])
        body_text = page.inner_text("body")
        check("영문판 — 한글 없음", not any("\uac00" <= ch <= "\ud7af" for ch in body_text), body_text[:60].replace("\n", " "))
        if shots:
            page.screenshot(path=str(shots / "e2e-03-en-1920.png"))

        check("콘솔 오류 0", not errors, "; ".join(errors[:2]))
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n  {passed}/{len(results)} 통과")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
