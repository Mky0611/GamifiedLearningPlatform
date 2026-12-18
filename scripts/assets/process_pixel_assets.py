"""
LexRaid Pixel Asset Pipeline (Pillow, nearest-neighbor crisp pixel art):
1. Stitches Unity-style 3x3 / 3x1 Tiny Swords 9-slice PNG grids (removing transparent gaps)
   into seamless web-ready CSS border-image PNGs under:
   src/main/resources/FrontEnd/assets/ui/slices/tiny-stitched/
   plus emits exact CSS border-image-slice metadata.
2. Pre-renders crisp exact-size Tiny Swords 9-slice panels/buttons and extracts full-body
   single idle frames for all 4 hero classes + Boss Captain into an optional scratch dir
   (for uploading into Figma with zero blurry scaling or 9-slice distortion).
3. Builds smooth, palette-faithful, original-sprite-based animation sheets:
   - units/lancer/normalized/attack_smooth.png (6 frames: windup -> coil -> lunge -> thrust smear -> recoil -> settle)
   - units/lancer/normalized/cast.png (6 frames: guard/channel with frost-gold rim pulse)
   - units/warrior/cast.png (6 frames: shield/sword guard-channel with golden rim pulse)
   - units/archer/cast.png (6 frames: drawn enchanted arrow charge/hold from attack frames)
   - units/arcane_mage/cast.png (6 frames: pulsing staff crystal channel from attack1 frames)
Originals are NEVER overwritten or deleted.
"""

import argparse
import json
import os
from PIL import Image, ImageChops, ImageEnhance

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ASSETS = os.path.join(ROOT, "src", "main", "resources", "FrontEnd", "assets")
TINY_DIR = os.path.join(ASSETS, "ui", "tiny")
STITCH_DIR = os.path.join(ASSETS, "ui", "slices", "tiny-stitched")
UNITS_DIR = os.path.join(ASSETS, "units")


def find_spans(flags):
    spans, start = [], None
    for i, v in enumerate(flags):
        if v and start is None:
            start = i
        elif not v and start is not None:
            spans.append((start, i))
            start = None
    if start is not None:
        spans.append((start, len(flags)))
    return spans


def stitch_unity_grid(src_path, dst_path):
    """Remove transparent gaps between separated Unity 9-slice (3x3) or 3-slice (3x1) tiles."""
    im = Image.open(src_path).convert("RGBA")
    w, h = im.size
    px = im.load()
    col_has = [any(px[x, y][3] > 8 for y in range(h)) for x in range(w)]
    row_has = [any(px[x, y][3] > 8 for x in range(w)) for y in range(h)]
    cols = find_spans(col_has)
    rows = find_spans(row_has)

    out_w = sum(b - a for a, b in cols)
    out_h = sum(b - a for a, b in rows)
    out = Image.new("RGBA", (out_w, out_h), (0, 0, 0, 0))

    cy = 0
    for r0, r1 in rows:
        cx = 0
        rh = r1 - r0
        for c0, c1 in cols:
            cw = c1 - c0
            tile = im.crop((c0, r0, c1, r1))
            out.paste(tile, (cx, cy))
            cx += cw
        cy += rh

    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    out.save(dst_path)

    # Compute exact CSS border-image-slice (top right bottom left)
    top = (rows[0][1] - rows[0][0]) if len(rows) >= 3 else 0
    bottom = (rows[-1][1] - rows[-1][0]) if len(rows) >= 3 else 0
    left = (cols[0][1] - cols[0][0]) if len(cols) >= 3 else 0
    right = (cols[-1][1] - cols[-1][0]) if len(cols) >= 3 else 0
    return {
        "src": os.path.relpath(src_path, ASSETS).replace("\\", "/"),
        "dst": os.path.relpath(dst_path, ASSETS).replace("\\", "/"),
        "size": [out_w, out_h],
        "grid": [len(cols), len(rows)],
        "sliceTRBL": [top, right, bottom, left],
        "colWidths": [b - a for a, b in cols],
        "rowHeights": [b - a for a, b in rows],
    }


def render_nine_slice(stitched_path, trbl, target_w, target_h, out_path, corner_scale=1):
    """Render an exact pixel-crisp 9-slice panel/button at (target_w, target_h) for Figma preview."""
    im = Image.open(stitched_path).convert("RGBA")
    sw, sh = im.size
    t, r, b, l = trbl
    mw, mh = sw - l - r, sh - t - b

    dt = max(1, int(round(t * corner_scale)))
    dr = max(1, int(round(r * corner_scale)))
    db = max(1, int(round(b * corner_scale)))
    dl = max(1, int(round(l * corner_scale)))
    dmw = max(1, target_w - dl - dr)
    dmh = max(1, target_h - dt - db)

    out = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))

    def blit(box, dw, dh, dx, dy, tile=False):
        if box[2] <= box[0] or box[3] <= box[1] or dw <= 0 or dh <= 0:
            return
        patch = im.crop(box)
        if tile:
            pw = max(1, int(round(patch.size[0] * corner_scale)))
            ph = max(1, int(round(patch.size[1] * corner_scale)))
            scaled = patch.resize((pw, ph), Image.NEAREST)
            for yy in range(0, dh, ph):
                for xx in range(0, dw, pw):
                    crop_w = min(pw, dw - xx)
                    crop_h = min(ph, dh - yy)
                    out.paste(scaled.crop((0, 0, crop_w, crop_h)), (dx + xx, dy + yy), scaled.crop((0, 0, crop_w, crop_h)))
        else:
            scaled = patch.resize((dw, dh), Image.NEAREST)
            out.paste(scaled, (dx, dy), scaled)

    if t > 0 and b > 0:
        blit((0, 0, l, t), dl, dt, 0, 0)
        blit((l, 0, l + mw, t), dmw, dt, dl, 0, tile=True)
        blit((l + mw, 0, sw, t), dr, dt, dl + dmw, 0)

        blit((0, t, l, t + mh), dl, dmh, 0, dt, tile=True)
        blit((l, t, l + mw, t + mh), dmw, dmh, dl, dt, tile=True)
        blit((l + mw, t, sw, t + mh), dr, dmh, dl + dmw, dt, tile=True)

        blit((0, t + mh, l, sh), dl, db, 0, dt + dmh)
        blit((l, t + mh, l + mw, sh), dmw, db, dl, dt + dmh, tile=True)
        blit((l + mw, t + mh, sw, sh), dr, db, dl + dmw, dt + dmh)
    else:
        # 3-slice horizontal bar
        blit((0, 0, l, sh), dl, target_h, 0, 0)
        blit((l, 0, l + mw, sh), dmw, target_h, dl, 0, tile=True)
        blit((l + mw, 0, sw, sh), dr, target_h, dl + dmw, 0)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    out.save(out_path)


def add_rim_glow(frame, color_rgb, strength=0.65, radius=1):
    """Add crisp nearest-neighbor pixel rim-light outline & subtle tint to a sprite frame."""
    im = frame.convert("RGBA")
    w, h = im.size
    px = im.load()
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gpx = glow.load()
    cr, cg, cb = color_rgb
    alpha_val = int(255 * strength)

    for y in range(radius, h - radius):
        for x in range(radius, w - radius):
            # Ignore semi-transparent ground shadows (only glow opaque sprite body/weapon pixels)
            if px[x, y][3] < 200:
                continue
            is_edge = (
                px[x - radius, y][3] < 200
                or px[x + radius, y][3] < 200
                or px[x, y - radius][3] < 200
                or px[x, y + radius][3] < 200
            )
            if is_edge:
                for dy in range(-radius, radius + 1):
                    for dx in range(-radius, radius + 1):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] < 140:
                            gpx[nx, ny] = (cr, cg, cb, alpha_val)

    # Slight brightness lift on sprite itself
    r, g, b, a = im.split()
    rgb = Image.merge("RGB", (r, g, b))
    rgb = ImageEnhance.Brightness(rgb).enhance(1.0 + strength * 0.24)
    lifted = Image.merge("RGBA", (*rgb.split(), a))
    return Image.alpha_composite(glow, lifted)


def shift_frame(frame, dx=0, dy=0, scale_x=1.0, scale_y=1.0, anchor_y_ratio=0.78):
    """Shift and squash/stretch a pixel frame around its foot anchor with crisp NEAREST filtering."""
    w, h = frame.size
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    nw = max(1, int(round(w * scale_x)))
    nh = max(1, int(round(h * scale_y)))
    scaled = frame.resize((nw, nh), Image.NEAREST) if (nw != w or nh != h) else frame
    ax = w // 2
    ay = int(round(h * anchor_y_ratio))
    px = int(round(ax - (nw * 0.5) + dx))
    py = int(round(ay - (nh * anchor_y_ratio) + dy))
    out.paste(scaled, (px, py), scaled)
    return out


def add_afterimage(base_frame, ghost_frame, dx, tint_rgb, alpha=0.38):
    """Composite a tinted pixel smear/afterimage behind the main sprite frame."""
    shifted = shift_frame(ghost_frame, dx=dx, dy=0)
    r, g, b, a = shifted.split()
    tr, tg, tb = tint_rgb
    tinted = Image.new("RGBA", shifted.size, (tr, tg, tb, 255))
    new_a = a.point(lambda v: int(v * alpha))
    tinted.putalpha(new_a)
    return Image.alpha_composite(tinted, base_frame)


def build_strip(frames, dst_path):
    fw, fh = frames[0].size
    strip = Image.new("RGBA", (fw * len(frames), fh), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        strip.paste(fr, (i * fw, 0), fr)
    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    strip.save(dst_path)
    return [fw * len(frames), fh, len(frames)]


def slice_strip(path, fw, fh):
    im = Image.open(path).convert("RGBA")
    n = im.size[0] // fw
    return [im.crop((i * fw, 0, (i + 1) * fw, fh)) for i in range(n)]


def build_hero_animations():
    report = {}

    # 1. LANCER smooth 6-frame attack (from original 3-frame normalized attack)
    l_atk = slice_strip(os.path.join(UNITS_DIR, "lancer", "normalized", "attack.png"), 192, 192)
    l_idle = slice_strip(os.path.join(UNITS_DIR, "lancer", "normalized", "idle.png"), 192, 192)
    l_guard = slice_strip(os.path.join(UNITS_DIR, "lancer", "normalized", "guard.png"), 192, 192)

    l_f0 = shift_frame(l_atk[0], dx=-3, dy=0, scale_x=0.97, scale_y=1.02, anchor_y_ratio=0.927)
    l_f1 = add_rim_glow(shift_frame(l_atk[0], dx=-7, dy=0, scale_x=0.94, scale_y=1.04, anchor_y_ratio=0.927), (125, 211, 252), 0.55)
    l_f2 = add_afterimage(
        add_rim_glow(shift_frame(l_atk[1], dx=6, dy=0, scale_x=1.06, scale_y=0.96, anchor_y_ratio=0.927), (186, 230, 253), 0.7),
        l_atk[0], dx=-6, tint_rgb=(56, 189, 248), alpha=0.4
    )
    l_f3 = add_afterimage(
        add_rim_glow(shift_frame(l_atk[2], dx=11, dy=0, scale_x=1.08, scale_y=0.95, anchor_y_ratio=0.927), (224, 242, 254), 0.85),
        l_atk[1], dx=-4, tint_rgb=(125, 211, 252), alpha=0.45
    )
    l_f4 = shift_frame(l_atk[2], dx=6, dy=0, scale_x=1.02, scale_y=0.99, anchor_y_ratio=0.927)
    l_f5 = shift_frame(l_atk[0], dx=1, dy=0, scale_x=1.0, scale_y=1.0, anchor_y_ratio=0.927)
    report["lancer/attack_smooth"] = build_strip(
        [l_f0, l_f1, l_f2, l_f3, l_f4, l_f5],
        os.path.join(UNITS_DIR, "lancer", "normalized", "attack_smooth.png"),
    )

    # 2. LANCER 6-frame cast (guard stance + frost-gold rim pulse)
    l_cast = [
        shift_frame(l_guard[0], scale_x=0.98, scale_y=1.02, anchor_y_ratio=0.927),
        add_rim_glow(l_guard[1], (125, 211, 252), 0.4),
        add_rim_glow(shift_frame(l_guard[2], dy=-2, anchor_y_ratio=0.927), (250, 204, 21), 0.7),
        add_rim_glow(shift_frame(l_guard[3], dy=-3, anchor_y_ratio=0.927), (254, 240, 138), 0.9),
        add_rim_glow(shift_frame(l_guard[4], dy=-1, anchor_y_ratio=0.927), (125, 211, 252), 0.55),
        l_guard[5],
    ]
    report["lancer/cast"] = build_strip(l_cast, os.path.join(UNITS_DIR, "lancer", "normalized", "cast.png"))

    # 3. WARRIOR 6-frame cast (guard stance + radiant gold channel pulse)
    w_guard = slice_strip(os.path.join(UNITS_DIR, "warrior", "guard.png"), 192, 192)
    w_cast = [
        shift_frame(w_guard[0], scale_x=0.98, scale_y=1.02, anchor_y_ratio=0.7135),
        add_rim_glow(w_guard[1], (251, 191, 36), 0.45),
        add_rim_glow(shift_frame(w_guard[2], dy=-2, anchor_y_ratio=0.7135), (253, 224, 71), 0.75),
        add_rim_glow(shift_frame(w_guard[3], dy=-3, anchor_y_ratio=0.7135), (254, 249, 195), 0.92),
        add_rim_glow(shift_frame(w_guard[4], dy=-1, anchor_y_ratio=0.7135), (251, 191, 36), 0.55),
        w_guard[5],
    ]
    report["warrior/cast"] = build_strip(w_cast, os.path.join(UNITS_DIR, "warrior", "cast.png"))

    # 4. ARCHER 6-frame cast (enchanted bow-draw charge from attack frames 2..5)
    a_atk = slice_strip(os.path.join(UNITS_DIR, "archer", "attack.png"), 192, 192)
    a_cast = [
        a_atk[2],
        add_rim_glow(a_atk[3], (110, 231, 183), 0.45),
        add_rim_glow(shift_frame(a_atk[4], dx=-2, anchor_y_ratio=0.7083), (56, 189, 248), 0.75),
        add_rim_glow(shift_frame(a_atk[4], dx=-3, dy=-1, anchor_y_ratio=0.7083), (254, 240, 138), 0.92),
        add_rim_glow(shift_frame(a_atk[5], dx=2, anchor_y_ratio=0.7083), (125, 211, 252), 0.6),
        a_atk[6],
    ]
    report["archer/cast"] = build_strip(a_cast, os.path.join(UNITS_DIR, "archer", "cast.png"))

    # 5. ARCANE MAGE 6-frame cast (staff crystal channel pulse from attack1)
    m_atk = slice_strip(os.path.join(UNITS_DIR, "arcane_mage", "attack1.png"), 210, 180)
    m_cast = [
        m_atk[0],
        add_rim_glow(m_atk[1], (192, 132, 252), 0.45),
        add_rim_glow(shift_frame(m_atk[2], dy=-2, anchor_y_ratio=0.9222), (216, 180, 254), 0.78),
        add_rim_glow(shift_frame(m_atk[2], dy=-3, anchor_y_ratio=0.9222), (243, 232, 255), 0.95),
        add_rim_glow(shift_frame(m_atk[1], dy=-1, anchor_y_ratio=0.9222), (192, 132, 252), 0.55),
        m_atk[3],
    ]
    report["arcane_mage/cast"] = build_strip(m_cast, os.path.join(UNITS_DIR, "arcane_mage", "cast.png"))

    return report


def extract_figma_v4_assets(manifest, scratch_dir):
    """Export crisp exact-size Tiny Swords 9-slice panels + full-body hero idle sprites for Figma."""
    os.makedirs(scratch_dir, exist_ok=True)
    by_name = {os.path.basename(v["dst"]): v for v in manifest}

    # Pre-render exact-size 9-slice Tiny Swords UI pieces (corner_scale=1 keeps crisp 1:1 original pixels!)
    def p(name):
        return os.path.join(ASSETS, by_name[name]["dst"])

    def s(name):
        return by_name[name]["sliceTRBL"]

    render_nine_slice(p("button-red.png"), s("button-red.png"), 270, 74, os.path.join(scratch_dir, "ts-btn-red.png"), corner_scale=0.6)
    render_nine_slice(p("button-blue.png"), s("button-blue.png"), 230, 68, os.path.join(scratch_dir, "ts-btn-blue.png"), corner_scale=0.58)
    render_nine_slice(p("wood-table.png"), s("wood-table.png"), 540, 360, os.path.join(scratch_dir, "ts-wood-panel.png"), corner_scale=0.7)
    render_nine_slice(p("paper.png"), s("paper.png"), 500, 330, os.path.join(scratch_dir, "ts-paper-panel.png"), corner_scale=0.75)
    render_nine_slice(p("paper-special.png"), s("paper-special.png"), 520, 330, os.path.join(scratch_dir, "ts-slate-panel.png"), corner_scale=0.75)
    render_nine_slice(p("bar-base.png"), s("bar-base.png"), 300, 36, os.path.join(scratch_dir, "ts-bar-base.png"), corner_scale=0.75)

    # Extract tight cropped full-body idle frame 0 for all 4 heroes + Boss Captain
    def crop_tight(im, pad=4):
        bbox = im.getbbox()
        if not bbox:
            return im
        x0, y0, x1, y1 = bbox
        return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))

    w0 = slice_strip(os.path.join(UNITS_DIR, "warrior", "idle.png"), 192, 192)[0]
    a0 = slice_strip(os.path.join(UNITS_DIR, "archer", "idle.png"), 192, 192)[0]
    l0 = slice_strip(os.path.join(UNITS_DIR, "lancer", "normalized", "idle.png"), 192, 192)[0]
    m0 = slice_strip(os.path.join(UNITS_DIR, "arcane_mage", "idle.png"), 210, 180)[0]
    # Use Warrior attack frame 2 (mid-slash!) for the dynamic combat vignette on Home Band 2!
    w_slash = slice_strip(os.path.join(UNITS_DIR, "warrior", "attack.png"), 192, 192)[2]
    b_cap = Image.open(os.path.join(ASSETS, "bosses", "captain", "boss-captain-idle-01.png")).convert("RGBA")

    for name, im in [
        ("hero-warrior-full.png", w0),
        ("hero-warrior-slash.png", w_slash),
        ("hero-archer-full.png", a0),
        ("hero-lancer-full.png", l0),
        ("hero-mage-full.png", m0),
        ("boss-captain-full.png", b_cap),
    ]:
        crop_tight(im, 4).save(os.path.join(scratch_dir, name))

    return sorted(os.listdir(scratch_dir))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--figma-scratch", default="")
    args = parser.parse_args()

    tiny_files = [
        "button-blue.png",
        "button-red.png",
        "button-blue-pressed.png",
        "button-red-pressed.png",
        "paper.png",
        "paper-special.png",
        "wood-table.png",
        "banner.png",
        "bar-base.png",
    ]
    manifest = []
    for f in tiny_files:
        src = os.path.join(TINY_DIR, f)
        if os.path.exists(src):
            dst = os.path.join(STITCH_DIR, f)
            manifest.append(stitch_unity_grid(src, dst))

    with open(os.path.join(STITCH_DIR, "manifest.json"), "w", encoding="utf-8") as fp:
        json.dump(manifest, fp, indent=2)

    anim_report = build_hero_animations()
    figma_files = extract_figma_v4_assets(manifest, args.figma_scratch) if args.figma_scratch else []

    print(json.dumps({
        "stitchedCount": len(manifest),
        "stitched": manifest,
        "heroAnimations": anim_report,
        "figmaScratchFiles": figma_files,
    }, indent=2))


if __name__ == "__main__":
    main()
