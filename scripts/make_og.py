#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""공유 카드(og.png 1200×630)와 아이콘 — 판독 카드.

화면과 같은 팔레트(종이·주홍)를 쓰고, 외부 이미지 없이 Pillow 로만 그린다.
실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
ASSETS.mkdir(exist_ok=True)

FONT_SANS = [
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf",
    "/usr/share/fonts/truetype/nanum/NanumGothic.ttf",
]
FONT_SANS_B = [
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf",
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf",
    "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf",
]
FONT_SERIF_B = [
    "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf",
    "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf",
    "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf",
]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (244, 239, 227)
CARD = (255, 253, 246)
INK = (29, 27, 23)
INK2 = (51, 47, 39)
MUT = (87, 80, 63)
FAINT = (111, 103, 84)
RULE = (214, 203, 180)
VERM = (138, 48, 51)
INDIGO = (43, 63, 92)
OK = (43, 92, 69)
OCHRE = (138, 90, 16)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size): return _font(FONT_SANS, size)
def sans_b(size): return _font(FONT_SANS_B, size)
def serif_b(size): return _font(FONT_SERIF_B, size)
def mono(size): return _font(FONT_MONO, size)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    d.rectangle([0, 0, W, 10], fill=VERM)
    d.ellipse([-180, -240, 420, 260], fill=(240, 231, 213))
    d.ellipse([980, 470, 1360, 800], fill=(233, 224, 206))

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=VERM)
    d.text((73, 70), "RC", font=mono(26), fill=(255, 246, 239))
    d.text((132, 62), "Reading Card", font=sans_b(30), fill=INK)
    d.text((132, 96), "판독 카드", font=sans(20), fill=MUT)

    d.text((64, 160), "읽히는 것만,", font=serif_b(58), fill=INK)
    d.text((64, 230), "표시합니다", font=serif_b(54), fill=VERM)
    d.line([64, 308, 210, 308], fill=INDIGO, width=5)
    d.text((64, 328), "읽힘 · 일부 · 판독 불가 — 표시마다 근거와 한계", font=sans(22), fill=INK2)
    d.text((64, 366), "추정 어휘 · 화면 밖 신원 · 한계 누락을 검사해 카드 한 장으로", font=sans(20), fill=MUT)

    # 표본 카드 조각
    x, y, w, h = 664, 140, 472, 356
    d.rounded_rectangle([x, y, x + w, y + h], radius=14, fill=CARD, outline=RULE, width=2)
    d.line([x, y + 54, x + w, y + 54], fill=RULE, width=1)
    d.text((x + 20, y + 16), "표본 카드", font=sans_b(20), fill=INK)
    d.text((x + w - 214, y + 20), "합성 도해 · 10개 표시", font=mono(14), fill=FAINT)
    fx, fy, fw, fh = x + 20, y + 72, 280, 196
    d.rectangle([fx, fy, fx + fw, fy + fh], fill=(246, 238, 220), outline=(196, 184, 160), width=2)
    for i in range(4):
        yy = fy + 40 + i * 38
        d.line([fx + 12, yy, fx + fw - 12, yy], fill=(186, 174, 150), width=1)
    d.line([fx + 74, fy + 10, fx + 74, fy + fh - 10], fill=(186, 174, 150), width=1)
    d.rectangle([fx + 176, fy + 14, fx + 268, fy + 104], fill=(214, 203, 180), outline=(150, 140, 120), width=1)

    # 표시 상자 + 번호
    marks = [
        (fx + 14, fy + 14, 120, 30, "1", OK),
        (fx + 84, fy + 56, 176, 28, "2", OCHRE),
        (fx + 14, fy + 96, 150, 26, "3", OCHRE),
        (fx + 190, fy + 18, 74, 82, "7", OK),
        (fx + 210, fy + 60, 40, 30, "8", VERM),
    ]
    for (l, t, bw, bh, num, col) in marks:
        for gx in range(l, l + bw, 7):
            d.line([gx, t, min(gx + 4, l + bw), t], fill=col, width=1)
            d.line([gx, t + bh, min(gx + 4, l + bw), t + bh], fill=col, width=1)
        for gy in range(t, t + bh, 7):
            d.line([l, gy, l, min(gy + 4, t + bh)], fill=col, width=1)
            d.line([l + bw, gy, l + bw, min(gy + 4, t + bh)], fill=col, width=1)
        cx, cy = l - 8, t - 8
        d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill=col)
        d.text((cx - (4 if len(num) == 1 else 7), cy - 8), num, font=mono(14), fill=(255, 255, 255))

    # 오른쪽 요약
    sx = x + 316
    d.text((sx, y + 78), "10", font=serif_b(44), fill=VERM)
    d.text((sx + 58, y + 96), "표시", font=sans(16), fill=MUT)
    rows = [("읽힘", "4", OK), ("일부", "5", OCHRE), ("판독 불가", "1", VERM)]
    yy = y + 146
    for label, val, col in rows:
        d.ellipse([sx, yy + 4, sx + 16, yy + 20], fill=col)
        d.text((sx + 26, yy), label, font=sans(17), fill=INK2)
        d.text((sx + 130, yy), val, font=mono(17), fill=col)
        yy += 34
    d.text((sx, y + 268), "검사 통과", font=sans_b(17), fill=OK)
    d.text((sx, y + 292), "오류 0 · 경고 0", font=mono(14), fill=FAINT)

    d.text((x + 20, y + h - 34), "끌어서 상자를 그리고, 관찰·근거·한계를 적습니다.", font=sans(15), fill=MUT)

    img.save(ROOT / "og.png", optimize=True)
    print("og.png", img.size)


def icons() -> None:
    im = Image.new("RGB", (180, 180), VERM)
    d = ImageDraw.Draw(im)
    d.rectangle([40, 40, 140, 56], fill=(246, 233, 220))
    d.rectangle([40, 74, 140, 88], fill=(238, 216, 204))
    d.rectangle([40, 106, 112, 120], fill=(238, 216, 204))
    d.line([104, 130, 122, 130], fill=(238, 216, 204), width=6)
    d.ellipse([100, 120, 132, 152], fill=(255, 246, 239))
    d.text((110, 128), "1", font=mono(16), fill=VERM)
    im.save(ASSETS / "apple-touch-icon.png", optimize=True)
    im.resize((32, 32), Image.LANCZOS).save(ASSETS / "favicon-32.png", optimize=True)
    im.resize((192, 192), Image.LANCZOS).save(ASSETS / "icon-192.png", optimize=True)
    print("icons ok")


def favicon_svg() -> None:
    (ASSETS / "favicon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Reading Card">'
        '<rect width="64" height="64" rx="12" fill="#8a3033"/>'
        '<rect x="13" y="14" width="38" height="7" rx="2" fill="#f6e9dc"/>'
        '<rect x="13" y="27" width="38" height="6" rx="2" fill="#eed8cc"/>'
        '<rect x="13" y="39" width="26" height="6" rx="2" fill="#eed8cc"/>'
        '<circle cx="45" cy="46" r="9" fill="#fff6ef"/>'
        '<path d="M45 41v10M41 46h8" stroke="#8a3033" stroke-width="2.4" stroke-linecap="round"/>'
        "</svg>\n",
        encoding="utf-8",
    )
    print("favicon.svg ok")


if __name__ == "__main__":
    og_card()
    icons()
    favicon_svg()
