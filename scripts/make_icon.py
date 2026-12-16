# Generates professional blue-family icons for ESMAIRO Hub (main app)
# and ESMAIRO Hub Admin (exact same main icon + person badge in bottom-right corner).
# Needs: pip install pillow
#
# Outputs:
#   Windows (gitignored, built by CI):
#     build/icon.ico                 (main app)
#     build/icon-admin.ico           (admin desktop shell)
#     renderer/logo.png              (main app window/tray)
#   Web PWA (committed):
#     admin/assets/logo.png          (256x256)
#     admin/assets/favicon.png       (64x64)
#     admin/assets/icon-192.png      (192x192)
#     admin/assets/icon-512.png      (512x512)
#   Android adaptive + legacy mipmaps (committed):
#     android/hub/app/src/main/res/...
#     android/admin/app/src/main/res/...

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MASTER_PATH = ROOT / "assets" / "icon-main.png"

ICO_SIZES = [(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)]
ANDROID_DENSITIES = {
    "mdpi": 48,
    "hdpi": 72,
    "xhdpi": 96,
    "xxhdpi": 144,
    "xxxhdpi": 192,
}

# Brand blue color family
BADGE_FILL = (255, 255, 255, 255)
BADGE_RIM = (191, 219, 254, 255)      # soft sky-blue inner ring
BADGE_SHADOW = (6, 20, 56, 120)       # deep navy shadow
PERSON_COLOR = (19, 60, 158, 255)     # rich royal sapphire blue


def load_master(size: int = 512) -> Image.Image:
    if not MASTER_PATH.exists():
        raise FileNotFoundError(f"Master icon not found: {MASTER_PATH}")
    im = Image.open(MASTER_PATH).convert("RGBA")
    if im.size != (size, size):
        im = im.resize((size, size), Image.Resampling.LANCZOS)
    return im


def apply_rounded_mask(im: Image.Image, radius_ratio: float = 0.225) -> Image.Image:
    w, h = im.size
    scale = 4
    mask_hi = Image.new("L", (w * scale, h * scale), 0)
    r = int(min(w, h) * radius_ratio * scale)
    ImageDraw.Draw(mask_hi).rounded_rectangle(
        (0, 0, w * scale - 1, h * scale - 1), radius=r, fill=255
    )
    mask = mask_hi.resize((w, h), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def apply_circle_mask(im: Image.Image, margin_ratio: float = 0.02) -> Image.Image:
    w, h = im.size
    scale = 4
    m = int(min(w, h) * margin_ratio * scale)
    mask_hi = Image.new("L", (w * scale, h * scale), 0)
    ImageDraw.Draw(mask_hi).ellipse(
        (m, m, w * scale - m - 1, h * scale - m - 1), fill=255
    )
    mask = mask_hi.resize((w, h), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def draw_person_badge(base: Image.Image, cx_ratio: float, cy_ratio: float, r_ratio: float) -> Image.Image:
    """Composites a razor-sharp circular person badge onto the bottom-right corner."""
    size = base.size[0]
    ss = 4  # 4x supersampling for silky anti-aliased edges
    cw = size * ss
    cx = cx_ratio * cw
    cy = cy_ratio * cw
    r = r_ratio * cw

    overlay = Image.new("RGBA", (cw, cw), (0, 0, 0, 0))

    # 1. Soft navy drop shadow
    shadow_layer = Image.new("RGBA", (cw, cw), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow_layer)
    dy = r * 0.10
    sr = r * 1.04
    sd.ellipse((cx - sr, cy - sr + dy, cx + sr, cy + sr + dy), fill=BADGE_SHADOW)
    shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(radius=r * 0.14))
    overlay = Image.alpha_composite(overlay, shadow_layer)

    # 2. Crisp white circular badge + subtle sky-blue rim
    d = ImageDraw.Draw(overlay)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=BADGE_FILL)
    rim_w = max(2, int(r * 0.08))
    d.ellipse((cx - r + rim_w * 0.5, cy - r + rim_w * 0.5, cx + r - rim_w * 0.5, cy + r - rim_w * 0.5),
              outline=BADGE_RIM, width=rim_w)

    # 3. Clean person silhouette ("آدمک") clipped inside inner circle
    person_layer = Image.new("RGBA", (cw, cw), (0, 0, 0, 0))
    pd = ImageDraw.Draw(person_layer)

    # Head
    head_r = r * 0.245
    head_cy = cy - r * 0.22
    pd.ellipse(
        (cx - head_r, head_cy - head_r, cx + head_r, head_cy + head_r),
        fill=PERSON_COLOR,
    )

    # Rounded shoulders / torso dome
    body_rx = r * 0.49
    body_ry = r * 0.43
    body_cy = cy + r * 0.50
    pd.ellipse(
        (cx - body_rx, body_cy - body_ry, cx + body_rx, body_cy + body_ry),
        fill=PERSON_COLOR,
    )

    inner_mask = Image.new("L", (cw, cw), 0)
    ir = r * 0.77
    ImageDraw.Draw(inner_mask).ellipse((cx - ir, cy - ir, cx + ir, cy + ir), fill=255)
    clipped_person = Image.new("RGBA", (cw, cw), (0, 0, 0, 0))
    clipped_person.paste(person_layer, (0, 0), inner_mask)

    overlay = Image.alpha_composite(overlay, clipped_person)
    overlay_small = overlay.resize((size, size), Image.Resampling.LANCZOS)
    return Image.alpha_composite(base.convert("RGBA"), overlay_small)


def make_adaptive_background(master: Image.Image, size: int = 432) -> Image.Image:
    """Full-bleed 432x432 (108dp @ xxxhdpi) adaptive icon background.
    Pads the master blue gradient smoothly so the centered emblem sits safely inside
    Android's 66/108dp safe zone across circle, squircle, and teardrop masks.
    """
    src = master.convert("RGB")
    tl = src.getpixel((0, 0))
    tr = src.getpixel((src.width - 1, 0))
    bl = src.getpixel((0, src.height - 1))
    br = src.getpixel((src.width - 1, src.height - 1))

    # Build smooth bilinear corner gradient canvas matching master corners
    grad = Image.new("RGBA", (size, size), (0, 0, 0, 255))
    px = grad.load()
    denom = max(1, size - 1)
    for y in range(size):
        ty = y / denom
        for x in range(size):
            tx = x / denom
            r = int(tl[0] * (1 - tx) * (1 - ty) + tr[0] * tx * (1 - ty) + bl[0] * (1 - tx) * ty + br[0] * tx * ty)
            g = int(tl[1] * (1 - tx) * (1 - ty) + tr[1] * tx * (1 - ty) + bl[1] * (1 - tx) * ty + br[1] * tx * ty)
            b = int(tl[2] * (1 - tx) * (1 - ty) + tr[2] * tx * (1 - ty) + bl[2] * (1 - tx) * ty + br[2] * tx * ty)
            px[x, y] = (r, g, b, 255)

    # Scale master to 78% and feather-blend edges seamlessly into the gradient
    inner_sz = int(size * 0.78)
    scaled = master.resize((inner_sz, inner_sz), Image.Resampling.LANCZOS).convert("RGBA")

    edge_mask = Image.new("L", (inner_sz, inner_sz), 255)
    feather = max(6, int(inner_sz * 0.14))
    em = edge_mask.load()
    for y in range(inner_sz):
        dy = min(y, inner_sz - 1 - y)
        wy = min(1.0, dy / feather) if feather else 1.0
        for x in range(inner_sz):
            dx = min(x, inner_sz - 1 - x)
            wx = min(1.0, dx / feather) if feather else 1.0
            # smoothstep
            t = min(wx, wy)
            t = t * t * (3 - 2 * t)
            em[x, y] = int(255 * t)

    off = (size - inner_sz) // 2
    grad.paste(scaled, (off, off), edge_mask)
    return grad


def save_android_module(res_dir: Path, master: Image.Image, is_admin: bool) -> None:
    # Adaptive icon background (432x432 nodpi)
    bg_dir = res_dir / "drawable-nodpi"
    bg_dir.mkdir(parents=True, exist_ok=True)
    adaptive_bg = make_adaptive_background(master, 432)
    adaptive_bg.save(bg_dir / "ic_launcher_bg.png", format="PNG", optimize=True)

    # Adaptive icon foreground (432x432 transparent; badge kept strictly inside 72dp circle!)
    fg = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
    if is_admin:
        fg = draw_person_badge(fg, cx_ratio=0.658, cy_ratio=0.658, r_ratio=0.095)
    fg.save(bg_dir / "ic_launcher_fg.png", format="PNG", optimize=True)

    # Remove old vector foreground XML if present so drawable lookup is unambiguous
    old_xml_fg = res_dir / "drawable" / "ic_launcher_foreground.xml"
    if old_xml_fg.exists():
        old_xml_fg.unlink()

    # Legacy & round mipmaps
    legacy_main = master.copy()
    if is_admin:
        legacy_square = draw_person_badge(apply_rounded_mask(legacy_main, 0.22), 0.765, 0.765, 0.175)
        legacy_round = draw_person_badge(apply_circle_mask(legacy_main, 0.02), 0.700, 0.700, 0.155)
    else:
        legacy_square = apply_rounded_mask(legacy_main, 0.22)
        legacy_round = apply_circle_mask(legacy_main, 0.02)

    for density, px_size in ANDROID_DENSITIES.items():
        mdir = res_dir / f"mipmap-{density}"
        mdir.mkdir(parents=True, exist_ok=True)
        legacy_square.resize((px_size, px_size), Image.Resampling.LANCZOS).save(
            mdir / "ic_launcher.png", format="PNG", optimize=True
        )
        legacy_round.resize((px_size, px_size), Image.Resampling.LANCZOS).save(
            mdir / "ic_launcher_round.png", format="PNG", optimize=True
        )

    # Adaptive icon XML descriptors (API 26+)
    anydpi = res_dir / "mipmap-anydpi-v26"
    anydpi.mkdir(parents=True, exist_ok=True)
    adaptive_xml = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@drawable/ic_launcher_bg" />\n'
        '    <foreground android:drawable="@drawable/ic_launcher_fg" />\n'
        '</adaptive-icon>\n'
    )
    (anydpi / "ic_launcher.xml").write_text(adaptive_xml, encoding="utf-8")
    (anydpi / "ic_launcher_round.xml").write_text(adaptive_xml, encoding="utf-8")


def main() -> None:
    master = load_master(512)

    # Main desktop icon (rounded squircle with transparent outer corners)
    main_squircle = apply_rounded_mask(master, 0.225)
    # Admin desktop/web icon (exact same main icon + person badge bottom-right)
    admin_squircle = draw_person_badge(main_squircle, cx_ratio=0.765, cy_ratio=0.765, r_ratio=0.175)

    # Windows build outputs (gitignored; generated during CI builds)
    (ROOT / "build").mkdir(exist_ok=True)
    (ROOT / "renderer").mkdir(exist_ok=True)
    main_squircle.resize((256, 256), Image.Resampling.LANCZOS).save(
        ROOT / "build" / "icon.ico", sizes=ICO_SIZES
    )
    admin_squircle.resize((256, 256), Image.Resampling.LANCZOS).save(
        ROOT / "build" / "icon-admin.ico", sizes=ICO_SIZES
    )
    main_squircle.resize((256, 256), Image.Resampling.LANCZOS).save(
        ROOT / "renderer" / "logo.png", format="PNG", optimize=True
    )

    # Web PWA admin assets (committed)
    web_assets = ROOT / "admin" / "assets"
    web_assets.mkdir(parents=True, exist_ok=True)
    admin_squircle.save(web_assets / "icon-512.png", format="PNG", optimize=True)
    admin_squircle.resize((256, 256), Image.Resampling.LANCZOS).save(
        web_assets / "logo.png", format="PNG", optimize=True
    )
    admin_squircle.resize((192, 192), Image.Resampling.LANCZOS).save(
        web_assets / "icon-192.png", format="PNG", optimize=True
    )
    admin_squircle.resize((64, 64), Image.Resampling.LANCZOS).save(
        web_assets / "favicon.png", format="PNG", optimize=True
    )

    # Android apps (committed)
    save_android_module(ROOT / "android" / "hub" / "app" / "src" / "main" / "res", master, is_admin=False)
    save_android_module(ROOT / "android" / "admin" / "app" / "src" / "main" / "res", master, is_admin=True)

    print("Generated all ESMAIRO Hub and ESMAIRO Hub Admin icons successfully.")


if __name__ == "__main__":
    main()
