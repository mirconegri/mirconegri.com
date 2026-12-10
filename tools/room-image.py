#!/usr/bin/env python3
"""Turns a reference picture of the room into the cell data the opening paints.

    python3 tools/room-image.py <picture.png> <out.bin> [preview.png]

There are two pictures, one for windows that are taller than wide (`assets/room.bin`) and one for the others
(`assets/room-wide.bin`); the profile is chosen from the picture's own shape (see PROFILES).

The picture is cut into a lattice of cells. Each cell keeps two things: a colour (one of 32, found by k-means over the
bright pixels) and a level from 1 to 7 (how much of the cell is ink; 0 is empty). The browser draws a character of the
ramp . : - = + * # for each level, in the colour of the cell. Cells inside the glass of the television, and the lines of
text the picture carries (the name, the language switch, the hint), are cleared: the glass is alive and the text is
page text.

File layout (all integers little endian):
  'RM2' | cols u16 | rows u16 | width u16 | height u16 (the picture, in pixels) | quad 8 x u16 (x, y of the glass
  corners: top left, top right, bottom right, bottom left) | focus x u16, y u16 (where the window is centred when the
  picture is cropped, in thousandths of the picture) | palette size u8 | palette (r, g, b) | cells, run length encoded.

Cell byte: level (3 bits) << 5 | colour (5 bits). Runs: 0x00 is followed by the number of empty cells (1 to 255).
"""
import struct
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

# All in the picture's own pixels. `quad` is the glass; `inset` is how much bezel is kept inside it; `floor` is the dimmest peak (0 to 255) that still gets a mark; `clear` are the boxes of
# text the picture carries; `focus` is where the window is centred when the picture is cropped.
PROFILES = {
    'tall': dict(
        cols=192, rows=264,
        quad=[(290, 512), (632, 553), (630, 948), (292, 938)],
        inset=7,
        floor=24,  # the dimmest peak (0-255) that still gets a mark
        clear=[(430, 1290, 690, 1338)],
        focus=(0.42, 0.42),
    ),
    'wide': dict(
        cols=286, rows=161,
        quad=[(459, 340), (872, 362), (870, 740), (459, 743)],
        inset=8,
        floor=12,
        lift=1.4,  # the palette is brightened by this much: the picture's dots are hotter than the tall one's
        shares=[0.12, 0.32, 0.52, 0.70, 0.84, 0.93],  # heavier marks than the tall room, whose dots are fainter
        clear=[(28, 32, 182, 70), (1540, 32, 1645, 70), (725, 868, 945, 906)],
        focus=(0.40, 0.44),
    ),
}
PALETTE = 32
LEVELS = 7
# Where each level ends, as the share of the marked cells that are at or below it.
SHARES = [0.22, 0.46, 0.66, 0.81, 0.91, 0.97]


def inside_quad(x, y, quad, inset):
    """True where (x, y) is inside the convex quad (clockwise on the page, y down), `inset` pixels in from every edge."""
    for i in range(4):
        x0, y0 = quad[i]
        x1, y1 = quad[(i + 1) % 4]
        length = max(1e-9, ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5)
        if ((x1 - x0) * (y - y0) - (y1 - y0) * (x - x0)) / length < inset:
            return False
    return True


def main():
    src = sys.argv[1]
    out = sys.argv[2] if len(sys.argv) > 2 else 'assets/room.bin'
    preview = sys.argv[3] if len(sys.argv) > 3 else None
    img = Image.open(src).convert('RGB')
    w, h = img.size
    profile = PROFILES['wide' if w > h else 'tall']
    COLS, ROWS = profile['cols'], profile['rows']
    QUAD, INSET, CLEAR, FOCUS, FLOOR = profile['quad'], profile['inset'], profile['clear'], profile['focus'], profile['floor']
    LIFT = profile.get('lift', 1.0)
    shares = profile.get('shares', SHARES)
    a = np.asarray(img).astype(np.float32)
    lum = a.max(axis=2)
    pw, ph = w / COLS, h / ROWS

    peak = np.zeros((ROWS, COLS), np.float32)
    mean = np.zeros((ROWS, COLS), np.float32)
    top = np.zeros((ROWS, COLS, 3), np.float32)
    for j in range(ROWS):
        y0, y1 = int(round(j * ph)), max(int(round((j + 1) * ph)), int(round(j * ph)) + 1)
        for i in range(COLS):
            x0, x1 = int(round(i * pw)), max(int(round((i + 1) * pw)), int(round(i * pw)) + 1)
            cell = lum[y0:y1, x0:x1]
            m = float(cell.max())
            peak[j, i] = m
            mean[j, i] = float(cell.mean())
            if m >= FLOOR:
                sel = cell >= m * 0.72
                top[j, i] = a[y0:y1, x0:x1][sel].mean(axis=0)

    # Clear the glass and the lines of text.
    for j in range(ROWS):
        for i in range(COLS):
            cx, cy = (i + 0.5) * pw, (j + 0.5) * ph
            if inside_quad(cx, cy, QUAD, INSET) or any(x0 <= cx <= x1 and y0 <= cy <= y1 for x0, y0, x1, y1 in CLEAR):
                peak[j, i] = 0

    live = peak >= FLOOR
    # Colours: k-means on the top colour of the cells that get a mark, with every band of brightness weighted the same.
    pts = top[live]
    rng = np.random.default_rng(7)
    plum = pts.max(axis=1)
    # Bands of brightness, finer towards the top, each given the same weight: the few hottest cells (the bulb, the
    # rim of the shade) must get colours of their own or they come out as the next dimmer one.
    edges = np.quantile(plum, [0, .3, .5, .65, .77, .86, .92, .96, .985, .997, 1])
    picks = []
    for b in range(len(edges) - 1):
        m = np.where((plum >= edges[b]) & (plum <= edges[b + 1]))[0]
        picks.append(rng.choice(m, size=1800, replace=len(m) < 1800))
    sample = pts[np.concatenate(picks)]
    cent = sample[rng.choice(len(sample), PALETTE, replace=False)].copy()
    for _ in range(30):
        d = ((sample[:, None, :] - cent[None, :, :]) ** 2).sum(axis=2)
        lab = d.argmin(axis=1)
        for k in range(PALETTE):
            m = lab == k
            if m.any():
                cent[k] = sample[m].mean(axis=0)
    order = np.argsort(cent.sum(axis=1))
    cent = cent[order]
    # Brighten without changing the hue: a colour that is already at full strength stays as it is, or the orange of
    # the bulb would clip red and drift to yellow.
    gain = np.minimum(LIFT, 255.0 / np.maximum(cent.max(axis=1), 1))[:, None]
    palette = np.clip(np.round(cent * gain), 0, 255).astype(np.uint8)

    codes = np.zeros((ROWS, COLS), np.uint8)
    d = ((top.reshape(-1, 1, 3) - cent[None, :, :]) ** 2).sum(axis=2).argmin(axis=1).reshape(ROWS, COLS)
    ink = np.where(peak > 0, mean / np.maximum(peak, 1), 0)
    # Level from the share of ink, spread over the whole ramp by rank: most of a picture like this is faint detail, so
    # the small marks must be the common ones and the heavy ones the exception, or the room fills in and loses its gaps.
    cuts = np.quantile(ink[live], shares)
    lvl = (1 + np.searchsorted(cuts, ink, side='right')).clip(1, LEVELS).astype(np.uint8)
    codes[live] = ((lvl[live] << 5) | d[live]).astype(np.uint8)

    flat = codes.reshape(-1).tolist()
    body = bytearray()
    run = 0
    for v in flat:
        if v == 0:
            run += 1
            if run == 255:
                body += bytes([0, 255]); run = 0
        else:
            if run:
                body += bytes([0, run]); run = 0
            body.append(v)
    if run:
        body += bytes([0, run])

    head = b'RM2' + struct.pack('<HHHH', COLS, ROWS, w, h) + struct.pack('<8H', *[int(v) for p in QUAD for v in p])
    head += struct.pack('<HH', *[int(round(v * 1000)) for v in FOCUS])
    head += bytes([PALETTE]) + palette.tobytes()
    with open(out, 'wb') as f:
        f.write(head + bytes(body))
    import gzip
    print(f'cells {COLS}x{ROWS}={COLS*ROWS}, marked {int(live.sum())} ({live.mean():.1%}); file {len(head)+len(body)} B; gzip {len(gzip.compress(head+bytes(body)))} B')
    print('palette', ['#%02x%02x%02x' % tuple(int(x) for x in c) for c in palette])
    hist = np.bincount((codes[live] >> 5), minlength=8)
    print('levels', hist.tolist())

    if preview:
        cov = [0, 0.07, 0.13, 0.2, 0.3, 0.42, 0.56, 0.75]
        scale = 1
        im = Image.new('RGB', (w, h), (0, 0, 0))
        dr = ImageDraw.Draw(im)
        for j in range(ROWS):
            for i in range(COLS):
                c = int(codes[j, i])
                if not c:
                    continue
                f = cov[c >> 5] ** 0.5
                col = tuple(int(x) for x in palette[c & 31])
                cx, cy = (i + 0.5) * pw, (j + 0.5) * ph
                dr.rectangle([cx - pw * f / 2, cy - ph * f / 2, cx + pw * f / 2, cy + ph * f / 2], fill=col)
        im.save(preview)


if __name__ == '__main__':
    main()
