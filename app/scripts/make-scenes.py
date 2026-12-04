#!/usr/bin/env python3
"""Paints the Landscape look's scene layers: for each light (dawn, day, dusk, night, and the
pre-dawn Train uses), a sky and three bands of land (distant ridges, rolling hills, the meadow).
Painterly rather than flat: fractal ridges, atmospheric fade with distance, soft edges, haze, a
mist band, grass strokes and film grain. Stars, the moon and the sun are drawn live on top of the
sky by the app, from the real sky.

Writes app/assets/scenes/<light>-<layer>.webp and scenes.json (where each land band starts, as a
share of the screen height). Run: python3 app/scripts/make-scenes.py
"""
import json, math, os
import numpy as np
from PIL import Image, ImageFilter

W, H = 1080, 2340
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'scenes')
rng = np.random.default_rng(42)

def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float32)

def fbm1d(n, octaves, seed, rough=0.55):
    r = np.random.default_rng(seed); out = np.zeros(n); amp = 1.0; tot = 0
    for o in range(octaves):
        k = 2 ** o * 3; pts = r.random(k + 2)
        x = np.linspace(0, k, n); i = np.floor(x).astype(int); f = x - i; f = f * f * (3 - 2 * f)
        out += amp * (pts[i] * (1 - f) + pts[i + 1] * f); tot += amp; amp *= rough
    return out / tot

def fbm2d(h, w, octaves, seed, scale=6):
    r = np.random.default_rng(seed); out = np.zeros((h, w)); amp = 1.0; tot = 0
    for o in range(octaves):
        gh, gw = int(scale * 2 ** o * h / w) + 2, scale * 2 ** o + 2
        g = r.random((gh, gw)).astype(np.float32)
        img = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        out += amp * np.asarray(img, dtype=np.float32) / 255; tot += amp; amp *= 0.5
    return out / tot

def grain(a, s=3.2):
    return a + rng.normal(0, s, a.shape).astype(np.float32)

def vgrad(h, stops):
    """stops: [(pos 0..1, '#hex')] down the height."""
    ys = np.linspace(0, 1, h); cols = np.zeros((h, 3), np.float32)
    ps = [p for p, _ in stops]; cs = [hexrgb(c) for _, c in stops]
    for ch in range(3): cols[:, ch] = np.interp(ys, ps, [c[ch] for c in cs])
    return cols

LIGHTS = {
    'night': dict(sky=[(0, '#02040C'), (0.45, '#081029'), (0.66, '#131D45'), (0.76, '#24305E')], glow=('#3A4A86', 0.25), haze='#2A3664',
                  far=('#1A2348', '#121939'), mid=('#0E1430', '#0A0F24'), near=('#070A17', '#04060E'), mist=('#3A4778', 0.10), grass='#0B1022', milky=True),
    'dawn': dict(sky=[(0, '#7E97C2'), (0.4, '#B9C7DD'), (0.62, '#EBD3BF'), (0.76, '#F6C79E')], glow=('#FFE3BE', 0.55), haze='#E9D6C8',
                 far=('#A9B3C4', '#97A3B7'), mid=('#8FA588', '#71906A'), near=('#5A7E50', '#3F6038'), mist=('#F4E6DA', 0.35), grass='#4C7244'),
    'day': dict(sky=[(0, '#8DB0D8'), (0.45, '#BCD2E8'), (0.7, '#E2EAF0'), (0.76, '#EEF0EA')], glow=('#FFFFFF', 0.25), haze='#DCE6EC',
                far=('#AEBFCB', '#9BAFBD'), mid=('#9FB991', '#7EA171'), near=('#6E985F', '#4F7A44'), mist=('#F3F6F4', 0.28), grass='#5E8A52', clouds=True),
    'dusk': dict(sky=[(0, '#0E1135'), (0.35, '#26285A'), (0.58, '#6A4A72'), (0.7, '#C07A70'), (0.76, '#E3A07E')], glow=('#F4B48A', 0.5), haze='#9A6A82',
                 far=('#5A4370', '#4A385F'), mid=('#33284E', '#271F3E'), near=('#1A142C', '#0F0B1C'), mist=('#B07D8E', 0.18), grass='#1F1733'),
    'train': dict(sky=[(0, '#050816'), (0.4, '#10173A'), (0.6, '#2A2552'), (0.72, '#6A3F58'), (0.76, '#9A5A58')], glow=('#D9876A', 0.35), haze='#4A3A62',
                  far=('#2E2650', '#251F44'), mid=('#1A1632', '#141026'), near=('#0B0918', '#06050E'), mist=('#5C4A75', 0.14), grass='#100D20', peaks=True, milky=True),
}

HORIZON = 0.74
manifest = {}

def save(name, arr, alpha=None, top=0):
    arr = np.clip(arr, 0, 255).astype(np.uint8)
    if alpha is not None:
        a = np.clip(alpha * 255, 0, 255).astype(np.uint8)
        rows = np.where(a.max(axis=1) > 0)[0]; t = max(0, rows.min() - 2) if len(rows) else 0
        img = Image.fromarray(np.dstack([arr, a])[t:], 'RGBA'); top = (top + t) / H
    else:
        img = Image.fromarray(arr, 'RGB'); top = 0
    img.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=94 if alpha is None else 86, method=6)
    return round(top, 4)

def band(base_y, amp, octaves, seed, c_top, c_bot, haze, haze_amt, soft, peaks=False, texture=0.08):
    """A band of land from a fractal ridge down to the bottom: colour fades toward the haze at its
    top edge (distance), gets a little texture, and its edge is softened."""
    ridge = fbm1d(W, octaves, seed, 0.55)
    if peaks:
        big = fbm1d(W, 3, seed + 1, 0.5); ridge = (1 - np.abs(big - 0.5) * 2) * 0.75 + ridge * 0.25
    y0 = (base_y - amp * ridge) * H
    yy = np.arange(H)[:, None]
    mask = (yy >= y0[None, :]).astype(np.float32)
    depth = np.clip((yy - y0[None, :]) / (H * 0.12), 0, 1)
    top, bot, hz = hexrgb(c_top), hexrgb(c_bot), hexrgb(haze)
    col = top[None, None, :] * (1 - depth[..., None]) + bot[None, None, :] * depth[..., None]
    fade = (1 - depth[..., None]) * haze_amt
    col = col * (1 - fade) + hz[None, None, :] * fade
    tex = fbm2d(H, W, 4, seed + 7, 18)[..., None]
    col = col * (1 + (tex - 0.5) * texture * 2)
    a = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(soft))
    return grain(col, 2.4), np.asarray(a, np.float32) / 255

os.makedirs(OUT, exist_ok=True)
for name, L in LIGHTS.items():
    m = {}
    sky = np.repeat(vgrad(H, L['sky'])[:, None, :], W, axis=1)
    gx, gy = np.meshgrid(np.linspace(-1, 1, W), np.linspace(0, 1, H))
    g = np.exp(-((gy - HORIZON) / 0.12) ** 2) * np.exp(-(gx / 1.4) ** 2)
    sky = sky * (1 - g[..., None] * L['glow'][1]) + hexrgb(L['glow'][0]) * g[..., None] * L['glow'][1]
    if L.get('milky'):
        # A faint, curving Milky Way: cloudy light along an arc, split by a darker dust lane.
        d = gy - (0.08 + 0.42 * (gx + 1) / 2 + 0.16 * ((gx + 1) / 2) ** 2)
        n = fbm2d(H, W, 6, 3, 7)
        lane = np.exp(-((d + 0.01) / 0.03) ** 2) * fbm2d(H, W, 5, 4, 9)
        band_ = (np.exp(-(d / 0.11) ** 2) * (0.35 + n) - lane * 0.5) * 0.06 * np.clip((HORIZON - gy) / 0.2, 0, 1)
        sky = sky + np.clip(band_, 0, None)[..., None] * np.array([170, 178, 215], np.float32)
    if L.get('clouds'):
        # Long, thin high cloud: noise stretched sideways, soft-edged, thinning toward the horizon.
        n = np.asarray(Image.fromarray((fbm2d(H, W // 4, 6, 11, 3) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
        c = np.clip((n - 0.55) * 3.2, 0, 1) * np.clip((0.58 - gy) / 0.25, 0, 1) * (gy > 0.04)
        c = np.asarray(Image.fromarray((c * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10)), np.float32) / 255
        sky = sky * (1 - c[..., None] * 0.5) + np.array([250, 251, 252], np.float32) * c[..., None] * 0.5
    m['sky'] = save(f'{name}-sky', grain(sky, 4.0))
    col, a = band(HORIZON + 0.005, 0.085 if L.get('peaks') else 0.06, 8, 5, *L['far'], L['haze'], 0.55, 3, peaks=L.get('peaks', False), texture=0.05)
    mist_y = np.exp(-((gy - (HORIZON + 0.018)) / 0.02) ** 2) * L['mist'][1]
    a2 = np.maximum(a, 0)
    m['far'] = save(f'{name}-far', col, a2)
    col, a = band(HORIZON + 0.05, 0.03, 5, 9, *L['mid'], L['haze'], 0.3, 2.2, texture=0.08)
    # The mist rests on the far ridge, behind the near hills.
    mcol = np.repeat(np.repeat(hexrgb(L['mist'][0])[None, None, :], H, 0), W, 1)
    m['mist'] = save(f'{name}-mist', mcol, np.clip(mist_y * (0.6 + fbm2d(H, W, 3, 21, 3)), 0, 1))
    m['mid'] = save(f'{name}-mid', col, a)
    col, a = band(HORIZON + 0.11, 0.018, 4, 13, *L['near'], L['haze'], 0.12, 1.5, texture=0.12)
    # Grass: short strokes along the meadow's top edge and scattered below it.
    img = Image.fromarray(np.dstack([np.clip(col, 0, 255).astype(np.uint8), (a * 255).astype(np.uint8)]), 'RGBA')
    from PIL import ImageDraw
    dr = ImageDraw.Draw(img); gc = hexrgb(L['grass']).astype(int); ridge_rows = np.argmax(a > 0.5, axis=0)
    for x in range(0, W, 3):
        y = ridge_rows[x]
        for _ in range(2):
            h = rng.integers(10, 34); lean = rng.integers(-6, 7); yb = y + rng.integers(0, 40)
            shade = gc + rng.integers(-14, 15, 3)
            dr.line([(x, yb), (x + lean, yb - h)], fill=(*np.clip(shade, 0, 255).tolist(), 255), width=2)
    arr = np.asarray(img); m['near'] = save(f'{name}-near', arr[..., :3].astype(np.float32), arr[..., 3].astype(np.float32) / 255)
    manifest[name] = m
    print(name, m)
json.dump({'w': W, 'h': H, 'horizon': HORIZON, 'layers': manifest}, open(os.path.join(OUT, 'scenes.json'), 'w'), indent=1)
