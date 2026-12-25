#!/usr/bin/env python3
"""The second half of make.js: lays a soft veil behind the words where a picture needs one, saves each picture small, and writes looks.json.

Words stand on the left, straight on the picture. Where they would read at less than 4.5 to 1, a veil in the look's own
paper colour is laid under them, as strong as it has to be and no stronger, fading out before the middle of the widget.
"""
import json
import os
import re
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageFilter

NEED = 4.6
# Where words stand straight on the picture, as parts of its width and height: (left, top, right, bottom). See WidgetBody in Views.swift for the three layouts.
# On a small phone the same words take up more of a widget, so these are the widest cases.
WORDS = {
    'arc': {'small': [(0.05, 0.06, 0.95, 0.95)], 'wide': [(0.03, 0.03, 0.51, 0.435)]},
    'scene': {'small': [(0.05, 0.05, 0.92, 0.74)], 'wide': [(0.03, 0.03, 0.51, 0.375)]},
    'frog': {'small': [(0.05, 0.05, 0.95, 0.33), (0.05, 0.74, 0.95, 0.96)], 'wide': [(0.03, 0.03, 0.97, 0.17), (0.03, 0.33, 0.97, 0.47)]},
}
SOFT = 0.055  # how softly a veil ends, as a part of the width


def rgb(c):
    c = c.strip()
    if c.startswith('#'):
        c = c[1:]
        if len(c) == 3:
            c = ''.join(x * 2 for x in c)
        return [int(c[i:i + 2], 16) for i in (0, 2, 4)] + [int(c[6:8], 16) / 255 if len(c) == 8 else 1]
    v = [float(x) for x in re.findall(r'[\d.]+', c)]
    return v[:3] + [v[3] if len(v) > 3 else 1]


def hexa(v, a=1.0):
    return '#' + ''.join('%02x' % int(round(max(0, min(255, x)))) for x in v[:3]) + ('%02x' % int(round(a * 255)) if a < 1 else '')


def lum(a):
    a = np.asarray(a, float) / 255
    a = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722


def worst(img, boxes, tx):
    return min(contrast(img, b, tx) for b in boxes)


def contrast(img, box, tx):
    """The contrast of the words against all but the worst hundredth of what lies behind them, looked at as softly as an eye does."""
    h, w = img.shape[:2]
    part = img[int(box[1] * h):int(box[3] * h), int(box[0] * w):int(box[2] * w)]
    part = np.asarray(Image.fromarray(part.astype('uint8')).filter(ImageFilter.GaussianBlur(2)), float)
    a, b = lum(part), float(lum(np.array(tx[:3])))
    r = (np.maximum(a, b) + 0.05) / (np.minimum(a, b) + 0.05)
    return float(np.percentile(r, 1))


def cover(w, h, boxes, soft=SOFT):
    """Whole behind the words, fading out softly around them."""
    r, pad = w * soft, int(w * 0.3)
    m = np.zeros((h + 2 * pad, w + 2 * pad), 'uint8')
    for x0, y0, x1, y1 in boxes:
        e = 1.3 * r
        side = lambda v, n, far: 0 if v < 0.06 else far if v > 0.94 else pad + int(v * n)  # past an edge the veil simply goes on
        m[max(0, side(y0, h, h + 2 * pad) - int(e)):side(y1, h, h + 2 * pad) + int(e), max(0, side(x0, w, w + 2 * pad) - int(e)):side(x1, w, w + 2 * pad) + int(e)] = 255
    m = np.asarray(Image.fromarray(m).filter(ImageFilter.GaussianBlur(r)), float) / 255
    return m[pad:pad + h, pad:pad + w][..., None]


def one(a):
    job, out = a
    im = Image.open(job['png']).convert('RGB')
    if im.size != tuple(job['size']):
        im = im.resize(job['size'], Image.LANCZOS)
    img, c, shape = np.asarray(im, float), job['colours'], job['shape']
    tx, words = rgb(c['tx']), (job.get('words') or {}).get(shape) or WORDS[job['layout']][shape]
    before = worst(img, words, tx)
    paper = np.array(rgb(c['base'])[:3], float)
    light = lum(np.array(tx[:3])) < 0.2
    paper = paper + (np.array([255, 255, 255] if light else [0, 0, 0]) - paper) * (0.35 if light else 0.45)  # a little lighter, or darker, than the look's own ground
    mask = cover(img.shape[1], img.shape[0], words, job.get('soft') or SOFT)
    k, res = 0.0, img
    while job['veil'] and k < 0.94 and worst(res, words, tx) < NEED:
        k += 0.03
        res = img + (paper - img) * mask * k
    name = job['name'] + '-' + shape
    f = os.path.join(out, name + '.avif')
    Image.fromarray(np.clip(res, 0, 255).round().astype('uint8')).save(f, quality=job['quality'] if shape == 'wide' else 60, speed=4, subsampling='4:4:4' if job['name'].startswith('night-') else '4:2:0')
    h = [int(x) for x in np.asarray(res[: res.shape[0] // 2]).reshape(-1, 3).mean(0)]
    return name, job['name'], round(before, 1), round(k, 2), round(worst(res, words, tx), 1), os.path.getsize(f), h


def main():
    j = json.load(open(sys.argv[1]))
    out = j['out']
    os.makedirs(out, exist_ok=True)
    f = os.path.join(out, 'looks.json')
    old = {'sets': {}, 'looks': {}} if j['whole'] or not os.path.exists(f) else json.load(open(f))
    fresh = {x['name'] for x in j['jobs']}
    mine = (lambda n: n in fresh) if out.endswith('/out') else lambda n: any(n == s or n.startswith(s + '-') for s in j['sets'])
    looks = {k: v for k, v in old['looks'].items() if not mine(k)}
    if not out.endswith('/out'):  # pictures that are no longer made go away
        for n in os.listdir(out):
            if n.endswith('.avif') and (j['whole'] or mine(n)):
                os.remove(os.path.join(out, n))
    with Pool(3) as p:
        done = p.map(one, [(x, out) for x in j['jobs']], chunksize=2)
    ground = {n: h for _, n, *_, h in done}
    for x in j['jobs']:
        c, card = x['colours'], rgb(x['colours']['card'])
        looks[x['name']] = {**{k: hexa(rgb(c[k])) for k in ('tx', 'mut', 'acc', 'sun', 'lo')}, 'card': hexa(card, max(0.86, card[3])), 'bg': hexa(ground[x['name']])}
    json.dump({'sets': {**old['sets'], **j['sets']}, 'looks': looks}, open(f, 'w'), indent=0, sort_keys=True)
    print('%-34s %7s %5s %6s %6s' % ('picture', 'before', 'veil', 'after', 'KB'))
    for n, _, b, k, a, z, _ in done:
        print('%-34s %7s %5s %6s %6.1f%s' % (n, b, k, a, z / 1024, '  <-- words too faint' if a < 4.5 else '  strong veil' if k > .6 else ''))
    print('%d pictures, %.1f MB' % (len(done), sum(d[5] for d in done) / 1e6))


if __name__ == '__main__':
    main()
