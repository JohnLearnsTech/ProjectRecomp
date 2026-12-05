#!/usr/bin/env python3
"""Draws Recomp's app icon in the Landscape look: a painted sky and land with a single star.
Preview concepts: python3 app/scripts/make-icon.py star,moon,rise,dawn,mixbare out.png
Write the chosen one (1 + 3, "mixbare") into app/assets: python3 app/scripts/make-icon.py --write
That writes the icon, the Android adaptive layers (background, foreground, monochrome), the
splash mark and the favicon."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = 1024; SS = 2  # drawn at twice the size, then reduced, for clean edges
N = S * SS
rng = np.random.default_rng(7)
HERE = os.path.dirname(__file__); ASSETS = os.path.join(HERE, '..', 'assets')

def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)

def sky(stops, glow=None):
    ys = np.linspace(0, 1, N)[:, None]
    col = np.zeros((N, 1, 3), np.float32)
    ps = [p for p, _ in stops]
    for ch in range(3): col[:, 0, ch] = np.interp(ys[:, 0], ps, [hexrgb(c)[ch] for _, c in stops])
    img = np.repeat(col, N, axis=1)
    if glow:
        c, y0, amt = glow
        gx, gy = np.meshgrid(np.linspace(-1, 1, N), np.linspace(0, 1, N))
        g = np.exp(-((gy - y0) / 0.13) ** 2) * np.exp(-(gx / 1.2) ** 2) * amt
        img = img * (1 - g[..., None]) + hexrgb(c) * g[..., None]
    return img

def hill(img, base, amp, freq, phase, c_top, c_bot, soft=6):
    x = np.linspace(0, 1, N)
    ridge = base - amp * (0.6 * np.sin(2 * math.pi * freq * x + phase) + 0.4 * np.sin(2 * math.pi * freq * 2.3 * x + phase * 1.7))
    yy = np.arange(N)[:, None] / N
    mask = (yy >= ridge[None, :]).astype(np.float32)
    m = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(soft * SS)), np.float32)[..., None] / 255
    depth = np.clip((yy - ridge[None, :]) / 0.25, 0, 1)[..., None]
    col = hexrgb(c_top) * (1 - depth) + hexrgb(c_bot) * depth
    return img * (1 - m) + col * m

def dust(img, n, top, bottom, seed=3, lo=0.25, hi=0.7):
    r = np.random.default_rng(seed); out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(out, 'RGBA')
    for _ in range(n):
        x, y = r.random() * N, (top + r.random() * (bottom - top)) * N; rad = (0.8 + r.random() * 1.6) * SS; a = int(255 * (lo + r.random() * (hi - lo)))
        d.ellipse([x - rad, y - rad, x + rad, y + rad], fill=(236, 240, 252, a))
    return np.asarray(out, np.float32)

def sparkle_pts(cx, cy, s, waist=0.2):
    return [(cx, cy - s), (cx + s * waist, cy - s * waist), (cx + s, cy), (cx + s * waist, cy + s * waist), (cx, cy + s), (cx - s * waist, cy + s * waist), (cx - s, cy), (cx - s * waist, cy - s * waist)]

def glow(img, cx, cy, r, c, amt):
    gx, gy = np.meshgrid(np.arange(N), np.arange(N))
    g = np.exp(-(((gx - cx) ** 2 + (gy - cy) ** 2) / (r * r))) * amt
    return img * (1 - g[..., None]) + hexrgb(c) * g[..., None]

def star(img, cx, cy, s, c='#FFF7E4', halo=0.55):
    cx, cy, s = cx * N, cy * N, s * N
    img = glow(img, cx, cy, s * 1.5, '#FFF1D2', halo)
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(out)
    d.polygon(sparkle_pts(cx, cy, s), fill=c)
    return np.asarray(out, np.float32)

def mark_layer(kind, cx=0.5, cy=0.5, s=0.2):
    """The mark alone, white on transparent: for the adaptive foreground, monochrome and splash."""
    out = Image.new('L', (N, N), 0); d = ImageDraw.Draw(out)
    d.polygon(sparkle_pts(cx * N, cy * N, s * N), fill=255)
    return out

def finish(img):
    img = img + rng.normal(0, 2.2, img.shape)
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((S, S), Image.LANCZOS)

NIGHT = [(0, '#040817'), (0.45, '#0E1636'), (0.66, '#26285A'), (0.74, '#5A3C66')]

def concept(name):
    if name in ('mix', 'mixbare'):
        return over(*mix(line=name == 'mix'))
    if name == 'star':  # A single star over a sleeping meadow
        img = sky(NIGHT, ('#C9877A', 0.72, 0.45))
        img = dust(img, 70, 0.04, 0.6)
        img = hill(img, 0.74, 0.035, 0.9, 0.6, '#2B2752', '#1B1838', 5)
        img = hill(img, 0.82, 0.03, 0.7, 2.2, '#0F0D22', '#06050F', 3)
        return star(img, 0.5, 0.39, 0.165)
    if name == 'moon':  # A rising crescent over ridges
        img = sky(NIGHT, ('#C9877A', 0.72, 0.4)); img = dust(img, 60, 0.04, 0.6)
        out = Image.fromarray(np.clip(glow(img, 0.58 * N, 0.4 * N, 0.26 * N, '#F3EDD6', 0.18), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(out)
        R = 0.2 * N; cx, cy = 0.56 * N, 0.4 * N
        m = Image.new('L', (N, N), 0); md = ImageDraw.Draw(m); md.ellipse([cx - R, cy - R, cx + R, cy + R], fill=255); md.ellipse([cx - R + 0.11 * N, cy - R - 0.04 * N, cx + R + 0.11 * N, cy + R - 0.04 * N], fill=0)
        out.paste(Image.new('RGB', (N, N), '#F3EDD6'), (0, 0), m); img = np.asarray(out, np.float32)
        img = hill(img, 0.74, 0.05, 1.1, 1.3, '#2B2752', '#1B1838', 5)
        return hill(img, 0.83, 0.03, 0.8, 0.2, '#0F0D22', '#06050F', 3)
    if name == 'rise':  # Days in a row, climbing to a star
        img = sky(NIGHT[:3] + [(0.9, '#3A2E62')]); img = dust(img, 80, 0.04, 0.95)
        pts = [(0.2, 0.76), (0.33, 0.66), (0.42, 0.7), (0.53, 0.55), (0.62, 0.48)]
        out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(out, 'RGBA')
        d.line([(x * N, y * N) for x, y in pts] + [(0.72 * N, 0.34 * N)], fill=(242, 240, 232, 120), width=5 * SS, joint='curve')
        for x, y in pts: d.ellipse([x * N - 13 * SS, y * N - 13 * SS, x * N + 13 * SS, y * N + 13 * SS], fill=(242, 240, 232, 255))
        return star(np.asarray(out, np.float32), 0.72, 0.34, 0.13)
    if name == 'dawn':  # First light on the meadow
        img = sky([(0, '#3A4A86'), (0.4, '#9AA6CC'), (0.62, '#EBC9B4'), (0.72, '#F6C08E')], ('#FFE0B0', 0.7, 0.6))
        img = star(img, 0.5, 0.36, 0.12, '#FFFFFF', 0.35)
        img = hill(img, 0.72, 0.03, 0.9, 0.6, '#A2A9C2', '#8E98B5', 5)
        img = hill(img, 0.79, 0.035, 0.8, 2.0, '#86A57F', '#5F8656', 4)
        return hill(img, 0.87, 0.025, 0.6, 1.0, '#4F7744', '#355A2E', 3)
    raise SystemExit('unknown concept ' + name)

def rgba_glow(layer, cx, cy, r, c, amt):
    """Adds a soft round light to an RGBA float layer (premultiplied by alpha below)."""
    gx, gy = np.meshgrid(np.arange(N), np.arange(N))
    g = np.exp(-(((gx - cx) ** 2 + (gy - cy) ** 2) / (r * r))) * amt
    a = layer[..., 3:4] / 255; na = 1 - (1 - a) * (1 - g[..., None])
    layer[..., :3] = (layer[..., :3] * a + hexrgb(c) * g[..., None] * (1 - a)) / np.maximum(na, 1e-6)
    layer[..., 3:4] = na * 255
    return layer

TRAIL = [0.0, 0.16, 0.31, 0.45, 0.58]
def mix(line=True):
    """1 + 3: the meadow at night, and the days won rising from it in a gentle arc to one bright star.
    Returns the scene and the stars as separate layers, so Android can float the stars above it."""
    scene = sky(NIGHT, ('#C9877A', 0.72, 0.45))
    scene = dust(scene, 70, 0.04, 0.6)
    scene = hill(scene, 0.74, 0.035, 0.9, 0.6, '#2B2752', '#1B1838', 5)
    scene = hill(scene, 0.82, 0.03, 0.7, 2.2, '#0F0D22', '#06050F', 3)
    st = np.zeros((N, N, 4), np.float32)
    big = (0.63, 0.36); p0, c0 = (0.22, 0.69), (0.3, 0.46)
    q = lambda t: ((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c0[0] + t * t * big[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c0[1] + t * t * big[1])
    jit = [(0, 0), (0.012, -0.01), (-0.008, 0.012), (0.01, 0.004), (-0.004, -0.006)]
    pts = [(q(t)[0] + j[0], q(t)[1] + j[1]) for t, j in zip(TRAIL, jit)]
    st = rgba_glow(st, big[0] * N, big[1] * N, 0.15 * 1.5 * N, '#FFF1D2', 0.42)
    for i, (x, y) in enumerate(pts): st = rgba_glow(st, x * N, y * N, (0.025 + 0.004 * i) * N, '#E9EDFF', 0.18 + 0.05 * i)
    im = Image.fromarray(np.clip(st, 0, 255).astype(np.uint8), 'RGBA'); d = ImageDraw.Draw(im, 'RGBA')
    if line:
        curve = [q(t / 60 * 0.9) for t in range(61)]
        d.line([(x * N, y * N) for x, y in curve], fill=(236, 238, 248, 70), width=3 * SS, joint='curve')
    for i, (x, y) in enumerate(pts):
        r = (8.5 + 2.4 * i) * SS; a = int(255 * (0.72 + 0.07 * i))
        d.ellipse([x * N - r, y * N - r, x * N + r, y * N + r], fill=(244, 242, 236, a))
    d.polygon(sparkle_pts(big[0] * N, big[1] * N, 0.15 * N), fill=(255, 247, 228, 255))
    return scene, np.asarray(im, np.float32)

def over(scene, st):
    a = st[..., 3:4] / 255
    return scene * (1 - a) + st[..., :3] * a

def preview(names, path):
    """Each concept as a phone shows it: a round Android icon, a rounded square, and small."""
    tiles = []
    for n in names:
        im = finish(concept(n)); t = Image.new('RGB', (560, 700), '#1E1E22'); d = ImageDraw.Draw(t)
        big = im.resize((300, 300), Image.LANCZOS); m = Image.new('L', (300, 300), 0); ImageDraw.Draw(m).ellipse([0, 0, 299, 299], fill=255)
        t.paste(big, (130, 40), m)
        sq = im.resize((180, 180), Image.LANCZOS); m2 = Image.new('L', (180, 180), 0); ImageDraw.Draw(m2).rounded_rectangle([0, 0, 179, 179], 44, fill=255)
        t.paste(sq, (90, 380), m2)
        sm = im.resize((96, 96), Image.LANCZOS); m3 = Image.new('L', (96, 96), 0); ImageDraw.Draw(m3).ellipse([0, 0, 95, 95], fill=255)
        t.paste(sm, (340, 422), m3)
        tiles.append((n, t))
    out = Image.new('RGB', (560 * len(tiles), 700), '#1E1E22')
    for i, (n, t) in enumerate(tiles): out.paste(t, (i * 560, 0))
    out.save(path)

def write(name='mixbare'):
    """Writes every icon asset from the 1 + 3 concept."""
    scene, st = mix(line=False)
    full = finish(over(scene, st)); full.save(os.path.join(ASSETS, 'icon.png'))
    full.resize((48, 48), Image.LANCZOS).save(os.path.join(ASSETS, 'favicon.png'))
    # Android adaptive layers are 108dp and only the middle 72dp shows through the launcher's
    # mask, so the picture sits in the middle two thirds; the scene is mirrored outward to fill
    # the edges, and the stars float on their own layer above it.
    pad = N // 4
    bg = np.pad(scene, ((pad, pad), (pad, pad), (0, 0)), mode='reflect')
    Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(os.path.join(ASSETS, 'android-icon-background.png'))
    fg = np.pad(st, ((pad, pad), (pad, pad), (0, 0)))
    Image.fromarray(np.clip(fg, 0, 255).astype(np.uint8), 'RGBA').resize((1024, 1024), Image.LANCZOS).save(os.path.join(ASSETS, 'android-icon-foreground.png'))
    # The marks alone (no glow) for themed icons and the splash screen.
    core = np.where(st[..., 3] > 150, 255, 0).astype(np.uint8)
    mono = Image.fromarray(np.pad(core, ((pad, pad), (pad, pad)))).resize((432, 432), Image.LANCZOS)
    white = Image.new('L', mono.size, 255)
    Image.merge('RGBA', [white, white, white, mono]).save(os.path.join(ASSETS, 'android-icon-monochrome.png'))
    sp = Image.fromarray(core).resize((1024, 1024), Image.LANCZOS); w2 = Image.new('L', sp.size, 255)
    Image.merge('RGBA', [w2, w2, w2, sp]).save(os.path.join(ASSETS, 'splash-icon.png'))

if __name__ == '__main__':
    if '--write' in sys.argv: write()
    else: preview(sys.argv[1].split(','), sys.argv[2])
