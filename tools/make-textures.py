# Procedural, tileable PBR textures for the studio (albedo / roughness / normal), seeded so they're reproducible.
import numpy as np
from PIL import Image
import os
OUT = os.path.join(os.path.dirname(__file__), '..', 'desk', 'tex') + '/'
rng = np.random.default_rng(7)

def pnoise(h, w, scale, aniso=(1, 1), seed=None):
    """Periodic fractal noise via FFT-filtered white noise (tiles seamlessly). scale = feature size in px."""
    r = np.random.default_rng(seed)
    wn = r.standard_normal((h, w))
    fy = np.fft.fftfreq(h)[:, None] * aniso[0]; fx = np.fft.fftfreq(w)[None, :] * aniso[1]
    f = np.sqrt(fx * fx + fy * fy) + 1e-6
    amp = np.exp(-(f * scale) ** 2 * 6) / (f ** 0.6)
    amp[0, 0] = 0
    n = np.real(np.fft.ifft2(np.fft.fft2(wn) * amp))
    n -= n.mean(); n /= (n.std() + 1e-9)
    return n

def normal_from_height(hgt, strength):
    dx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * 0.5 * strength
    dy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * 0.5 * strength
    n = np.stack([-dx, dy, np.ones_like(hgt)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).astype(np.uint8)

def save(name, arr, q=90):
    arr = np.clip(arr, 0, 1) if arr.dtype != np.uint8 else arr
    if arr.dtype != np.uint8: arr = (arr * 255).astype(np.uint8)
    Image.fromarray(arr).save(OUT + name + '.jpg', quality=q, subsampling=0)

def save_lin(name, arr, q=90):  # roughness / masks (no gamma)
    Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8)).save(OUT + name + '.jpg', quality=q)

def lerp(a, b, t): return a + (b - a) * t[..., None]


def grain_field(H, W, seed, freq, cath):
    """Realistic flat-sawn grain: many thin growth lines, distorted, plus occasional cathedral arches."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    d1 = pnoise(H, W, 300, (1, 10), seed) * 26 + pnoise(H, W, 60, (1, 8), seed + 1) * 6 + pnoise(H, W, 8, (1, 4), seed + 2) * 0.9
    cx = r.uniform(0, W)
    arch = cath * np.exp(-((y - H * r.uniform(.3, .7)) / (H * .9)) ** 2) * (np.cos((x - cx) / W * 2 * np.pi) * 0.5 + 0.5) * 60
    t = (y + d1 + arch) * freq
    lines = 1 - np.abs(np.sin(t)) ** 0.5
    lines *= np.clip(0.55 + pnoise(H, W, 30, (1, 12), seed + 5) * 0.5, 0, 1.2)   # lines fade in and out along the board
    band = np.sin(t * 0.11 + pnoise(H, W, 200, (1, 6), seed + 3) * 2) * 0.5 + 0.5
    return lines, band

# ---------- oak floor: planks 1/6 of the tile wide, staggered ends ----------
def oak():
    S = 2048; H = W = S
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    rows = 6; pw = H / rows
    row = (y // pw).astype(int)
    alb = np.zeros((H, W, 3), np.float32); rough = np.zeros((H, W), np.float32); hgt = np.zeros((H, W), np.float32)
    warp = 0
    pores = pnoise(H, W, 1.2, (1, 30), 3)
    fleck = pnoise(H, W, 6, (2, 1), 4)
    for r in range(rows):
        m = row == r
        starts = sorted(rng.uniform(0, W, 2))      # two butt joints per row
        seg = np.digitize(x, starts) % 2
        for s in (0, 1):
            mm = m & (seg == s)
            if not mm.any(): continue
            k = r * 2 + s
            ph = rng.uniform(0, 100); freq = rng.uniform(0.045, 0.08); tone = rng.uniform(-0.12, 0.12)
            yy = y - r * pw
            lines, band = grain_field(H, W, 100 + k, freq * 3.2, rng.uniform(0, 1))
            late = np.clip(lines * 0.85 + band * 0.25, 0, 1)
            base = np.array([0.66, 0.47, 0.30]) * (1 + tone); dark = np.array([0.42, 0.27, 0.15]) * (1 + tone)
            c = lerp(np.broadcast_to(base, (H, W, 3)), np.broadcast_to(dark, (H, W, 3)), np.clip(late * 0.6 + np.clip(pores, 0, 3) * 0.1, 0, 1))
            c *= (1 + fleck[..., None] * 0.03)
            alb[mm] = c[mm]
            rough[mm] = (0.42 + late * 0.12 + np.clip(pores, 0, 3) * 0.05 + rng.uniform(-0.04, 0.04))[mm]
            hgt[mm] = (-late * 0.4 - np.clip(pores, 0, 3) * 0.25)[mm]
        # joints
        for sx in starts:
            j = m & (np.abs(x - sx) < 2.2)
            alb[j] *= 0.35; hgt[j] -= 3; rough[j] = 0.8
    seam = (np.abs((y % pw)) < 2.5) | (np.abs((y % pw) - pw) < 2.5)
    alb[seam] *= 0.3; hgt[seam] -= 3; rough[seam] = 0.85
    bevel = np.clip(np.minimum(y % pw, pw - (y % pw)) / 6, 0, 1); hgt += (bevel - 1) * 1.5
    wear = pnoise(H, W, 160, (1, 1), 9); rough += np.clip(wear, 0, 2) * 0.05
    save('oak_albedo', alb); save_lin('oak_rough', rough); save('oak_normal', normal_from_height(hgt, 1.6), 92)

# ---------- painted plaster wall (warm white, roller stipple) ----------
def plaster():
    S = 1024
    st = pnoise(S, S, 1.6, seed=11) * 0.6 + pnoise(S, S, 5, seed=12) * 0.4
    big = pnoise(S, S, 120, seed=13)
    hgt = st * 0.5 + big * 0.6
    c = np.array([0.80, 0.77, 0.72])
    alb = np.broadcast_to(c, (S, S, 3)) * (1 + big[..., None] * 0.015 + st[..., None] * 0.012)
    save('plaster_albedo', alb); save_lin('plaster_rough', 0.82 + st * 0.05); save('plaster_normal', normal_from_height(hgt, 0.9), 92)

# ---------- walnut veneer desk top ----------
def walnut():
    S = 2048
    y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    warp = pnoise(S, S, 260, (8, 1), 21) * 30 + pnoise(S, S, 30, (6, 1), 22) * 3
    lines, band = grain_field(S, S, 200, 0.16, 1.0)
    late = np.clip(lines * 0.8 + band * 0.35, 0, 1)
    pores = np.clip(pnoise(S, S, 1.0, (1, 40), 23), 0, 3)
    base = np.array([0.44, 0.29, 0.19]); dark = np.array([0.22, 0.13, 0.08])
    alb = lerp(np.broadcast_to(base, (S, S, 3)), np.broadcast_to(dark, (S, S, 3)), late * 0.8 + pores * 0.08)
    alb *= 1 + pnoise(S, S, 90, seed=24)[..., None] * 0.05
    rough = 0.32 + late * 0.06 + pores * 0.06
    hgt = -pores * 0.5 - late * 0.2
    save('walnut_albedo', alb); save_lin('walnut_rough', rough); save('walnut_normal', normal_from_height(hgt, 1.2), 92)

# ---------- wool rug: muted kilim-like pattern, tufted pile ----------
def rug():
    S = 1024
    y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S
    x = x + pnoise(S, S, 12, seed=33) * 0.002; y = y + pnoise(S, S, 12, seed=34) * 0.002
    pile = pnoise(S, S, 0.9, seed=31)
    tuft = pnoise(S, S, 3, seed=32)
    d = np.abs(((x * 4) % 1) - 0.5) + np.abs(((y * 4) % 1) - 0.5)
    band = (np.abs((y * 8) % 1 - 0.5) < 0.08)
    cream = np.array([0.72, 0.66, 0.56]); rust = np.array([0.45, 0.17, 0.10]); navy = np.array([0.10, 0.14, 0.22]); sand = np.array([0.62, 0.49, 0.33])
    alb = np.broadcast_to(cream, (S, S, 3)).copy()
    alb[(d < 0.32) & (d > 0.24)] = rust; alb[d < 0.14] = navy; alb[(d > 0.4) & (d < 0.44)] = sand; alb[band & (d > 0.46)] = rust * 0.9
    alb *= (1 + pile[..., None] * 0.08 + tuft[..., None] * 0.06)
    from PIL import ImageFilter
    alb = np.asarray(Image.fromarray((np.clip(alb,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)/255 * (1 + pile[..., None] * 0.05)
    save('rug_albedo', alb); save('rug_normal', normal_from_height(pile * 0.6 + tuft, 2.2), 90)

# ---------- fabric weave (normal + roughness) ----------
def weave():
    S = 512
    y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    p = 8
    wx = np.sin(x / p * np.pi) ** 2; wy = np.sin(y / p * np.pi) ** 2
    chk = (((x // p) + (y // p)) % 2).astype(np.float32)
    hgt = np.where(chk > 0, wx * 0.8 + wy * 0.3, wy * 0.8 + wx * 0.3) + pnoise(S, S, 1, seed=41) * 0.15
    save('weave_normal', normal_from_height(hgt, 2.5), 90); save_lin('weave_rough', 0.8 + hgt * 0.1)

# ---------- brushed metal (anisotropic streaks) ----------
def brushed():
    S = 1024
    n = pnoise(S, S, 0.8, (1, 60), 51) * 0.7 + pnoise(S, S, 6, (1, 30), 52) * 0.3
    save_lin('brushed_rough', 0.3 + n * 0.06); save('brushed_normal', normal_from_height(n, 0.6), 90)

# ---------- glass smudges / fingerprints roughness ----------
def smudge():
    S = 1024
    n = np.clip(pnoise(S, S, 60, seed=61), 0, 3) * 0.5 + np.clip(pnoise(S, S, 8, seed=62), 0, 3) * 0.2
    y, x = np.mgrid[0:S, 0:S]
    for _ in range(9):   # a few prints
        cx, cy, r = rng.uniform(0, S), rng.uniform(0, S), rng.uniform(18, 34)
        d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)
        ridges = (np.sin(d * 0.9) * 0.5 + 0.5) * np.clip(1 - d / r, 0, 1)
        n += ridges * 0.25
    save_lin('smudge_rough', 0.02 + np.clip(n, 0, 1) * 0.22)

for f in (oak, plaster, walnut, rug, weave, brushed, smudge):
    f(); print('ok', f.__name__)
