"""Rick-density detail kit: painted decals (posters, shop signs, lit windows, newspapers, chalk, rugs),
small-prop scatter and warm practical lamps. Decals are separate UV'd planes so the ink pass outlines them.
   import rick_detail as RD
   RD.decal(sc, RD.poster('BERLIN', 'AIRLIFT 1948', (40, 90, 170)), (x, y, z), w, h, facing='-y')"""
import os, math, random
import bpy
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, 'tex_rd'); os.makedirs(TEX, exist_ok=True)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
INK = (34, 30, 36)
_mats = {}


def _font(sz):
    for f in (os.path.join(HERE, 'fonts', 'Montserrat-ExtraBold.ttf'), FONT):
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def _save(im, name):
    p = os.path.join(TEX, name + '.png'); im.save(p); return p


def _ctext(d, cx, cy, s, sz, fill, stroke=0, sfill=INK, maxw=None):
    f = _font(sz)
    while maxw and d.textlength(s, font=f) > maxw and sz > 10:
        sz -= 2; f = _font(sz)
    d.text((cx, cy), s, font=f, fill=fill, anchor='mm', stroke_width=stroke, stroke_fill=sfill)


# ------------------------------------------------------------------ painted textures
def poster(title, sub='', bg=(40, 90, 170), fg=(255, 214, 60), motif='star', seed=0, W=360, H=500):
    name = 'poster_%s_%s_%d' % (''.join(c for c in title if c.isalnum())[:14], motif, seed)
    im = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(im); r = random.Random(seed)
    d.rectangle((10, 10, W - 11, H - 11), outline=(250, 244, 226), width=8)
    cx, cy = W // 2, int(H * .45)
    if motif == 'star':
        pts = [(cx + (120 if k % 2 == 0 else 50) * math.cos(-math.pi / 2 + k * math.pi / 5), cy + (120 if k % 2 == 0 else 50) * math.sin(-math.pi / 2 + k * math.pi / 5)) for k in range(10)]
        d.polygon(pts, fill=fg, outline=INK, width=6)
    elif motif == 'plane':
        d.ellipse((cx - 140, cy - 22, cx + 140, cy + 22), fill=(220, 224, 230), outline=INK, width=6)
        d.polygon([(cx - 20, cy), (cx + 30, cy), (cx - 60, cy + 120), (cx - 100, cy + 120)], fill=(200, 204, 212), outline=INK)
        d.polygon([(cx - 20, cy), (cx + 30, cy), (cx - 60, cy - 120), (cx - 100, cy - 120)], fill=(200, 204, 212), outline=INK)
        for k in range(5):
            x0 = cx - 90 + k * 50; d.line((x0, cy + 60, x0 + r.randint(-10, 10), cy + 150), fill=(250, 250, 250), width=3)
            d.ellipse((x0 - 16, cy + 150, x0 + 16, cy + 170), fill=(250, 250, 250), outline=INK, width=3)
    elif motif == 'bread':
        d.ellipse((cx - 120, cy - 60, cx + 120, cy + 70), fill=(214, 150, 70), outline=INK, width=7)
        for k in range(3):
            d.arc((cx - 80 + k * 50, cy - 40, cx - 30 + k * 50, cy + 10), 200, 340, fill=(150, 90, 40), width=6)
    elif motif == 'face':
        d.ellipse((cx - 100, cy - 110, cx + 100, cy + 90), fill=(246, 226, 200), outline=INK, width=7)
        d.ellipse((cx - 50, cy - 40, cx - 20, cy - 10), fill=INK); d.ellipse((cx + 20, cy - 40, cx + 50, cy - 10), fill=INK)
        d.arc((cx - 50, cy - 10, cx + 50, cy + 50), 20, 160, fill=INK, width=7)
        d.rectangle((cx - 110, cy - 150, cx + 110, cy - 100), fill=(70, 80, 60), outline=INK, width=6)
    elif motif == 'heart':
        d.ellipse((cx - 110, cy - 80, cx + 5, cy + 30), fill=fg, outline=INK, width=6); d.ellipse((cx - 5, cy - 80, cx + 110, cy + 30), fill=fg, outline=INK, width=6)
        d.polygon([(cx - 104, cy + 5), (cx + 104, cy + 5), (cx, cy + 130)], fill=fg)
    _ctext(d, W // 2, int(H * .1), title, 54, fg, 4, INK, W - 40)
    if sub:
        d.rectangle((24, H - 110, W - 25, H - 30), fill=(250, 244, 226), outline=INK, width=5)
        _ctext(d, W // 2, H - 70, sub, 34, INK, 0, INK, W - 70)
    for k in range(40):                                                          # paper wear
        x, y = r.randint(0, W), r.randint(0, H); d.point((x, y), fill=(250, 244, 226))
    return _save(im, name)


def sign(text, bg=(170, 40, 40), fg=(255, 236, 190), W=720, H=180, border=(250, 214, 120)):
    name = 'sign_%s_%d_%d_%d' % (''.join(c for c in text if c.isalnum())[:16], *bg)
    im = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(im)
    d.rounded_rectangle((8, 8, W - 9, H - 9), 18, outline=border, width=10)
    d.rounded_rectangle((26, 26, W - 27, H - 27), 10, outline=INK, width=4)
    _ctext(d, W // 2, H // 2 + 4, text, int(H * .5), fg, 5, INK, W - 90)
    return _save(im, name)


def window(seed=0, lit=True, W=200, H=300):
    """a window seen from outside: warm lit room (lamp, curtains, a figure or a plant) or dark glass"""
    name = 'win_%d_%d' % (seed, lit); r = random.Random(seed)
    if lit:
        top, bot = r.choice([((255, 214, 120), (236, 140, 60)), ((255, 236, 160), (230, 170, 80)), ((250, 196, 120), (200, 110, 70))])
    else:
        top, bot = (70, 96, 140), (30, 40, 70)
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    for y in range(H):
        u = y / H; d.line((0, y, W, y), fill=tuple(int(top[i] + (bot[i] - top[i]) * u) for i in range(3)))
    if lit:
        cc = r.choice([(200, 60, 60), (70, 120, 70), (60, 90, 170), (200, 150, 60)])
        d.polygon([(0, 0), (W * .32, 0), (W * .18, H * .8), (0, H * .85)], fill=cc, outline=INK)
        d.polygon([(W, 0), (W * .68, 0), (W * .82, H * .8), (W, H * .85)], fill=cc, outline=INK)
        k = r.random()
        if k < .4:                                                                # lamp
            d.polygon([(W * .4, H * .35), (W * .6, H * .35), (W * .66, H * .48), (W * .34, H * .48)], fill=(255, 246, 200), outline=INK)
            d.line((W * .5, H * .48, W * .5, H * .8), fill=INK, width=5)
        elif k < .75:                                                             # silhouette
            d.ellipse((W * .4, H * .4, W * .6, H * .56), fill=(60, 40, 40)); d.rectangle((W * .36, H * .55, W * .64, H), fill=(60, 40, 40))
        else:                                                                     # plant pot
            d.rectangle((W * .42, H * .72, W * .58, H * .85), fill=(170, 90, 60), outline=INK, width=3)
            for a in range(5):
                d.ellipse((W * (.38 + a * .05), H * (.55 + (a % 2) * .06), W * (.48 + a * .05), H * (.7 + (a % 2) * .04)), fill=(70, 140, 70), outline=INK)
    else:
        d.line((W * .15, H * .2, W * .45, H * .05), fill=(170, 200, 230), width=6)
    d.rectangle((0, 0, W - 1, H - 1), outline=(240, 232, 214), width=14)
    d.line((W // 2, 0, W // 2, H), fill=(240, 232, 214), width=10); d.line((0, H * .45, W, H * .45), fill=(240, 232, 214), width=10)
    d.rectangle((0, 0, W - 1, H - 1), outline=INK, width=4)
    return _save(im, name)


def newspaper(seed=0, W=300, H=400, head='BLOCKADE!'):
    name = 'news_%d_%s' % (seed, ''.join(c for c in head if c.isalnum())); r = random.Random(seed)
    im = Image.new('RGB', (W, H), (236, 230, 212)); d = ImageDraw.Draw(im)
    _ctext(d, W // 2, 30, 'DIE ZEITUNG', 30, INK, 0, INK, W - 30); d.line((14, 52, W - 14, 52), fill=INK, width=3)
    _ctext(d, W // 2, 86, head, 44, INK, 0, INK, W - 30)
    d.rectangle((16, 118, W * .55, 230), fill=(150, 146, 136), outline=INK, width=3)
    for y in range(124, H - 14, 12):
        x0 = W * .58 if y < 236 else 16
        d.line((x0, y, W - 16 - r.randint(0, 40), y), fill=(110, 106, 100), width=4)
    return _save(im, name)


def chalk(W=600, H=900):
    """hopscotch + doodles on the ground"""
    name = 'chalk'; im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = (246, 246, 240, 235)
    boxes = [(1, 0), (1, 1), (0, 2), (2, 2), (1, 3), (0, 4), (2, 4), (1, 5)]
    for i, (cx, row) in enumerate(boxes):
        x0, y0 = 150 + (cx - 1) * 0 + (cx - 1) * 150 + 75 if False else 75 + cx * 150, H - 130 - row * 130
        d.rectangle((x0, y0, x0 + 150, y0 + 130), outline=c, width=8)
        _ctext(d, x0 + 75, y0 + 65, str(i + 1), 60, (246, 246, 240, 235))
    d.ellipse((60, 40, 200, 180), outline=(255, 220, 90, 235), width=8)
    for k in range(8):
        a = k * math.pi / 4; d.line((130 + 80 * math.cos(a), 110 + 80 * math.sin(a), 130 + 110 * math.cos(a), 110 + 110 * math.sin(a)), fill=(255, 220, 90, 235), width=7)
    return _save(im, name)


def rug(W=600, H=600, cols=((200, 60, 60), (240, 190, 70), (70, 140, 200), (90, 170, 100), (240, 240, 230))):
    name = 'rug'; im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for k in range(14):
        r_ = W / 2 - k * W / 30; d.ellipse((W / 2 - r_, H / 2 - r_, W / 2 + r_, H / 2 + r_), fill=cols[k % len(cols)] + (255,), outline=INK + (255,), width=2)
    return _save(im, name)


# ------------------------------------------------------------------ placing decals
def _mat(png, emit=0.0, alpha=False):
    k = (png, emit, alpha)
    if k in _mats:
        try:
            _mats[k].name; return _mats[k]
        except ReferenceError:
            pass
    m = bpy.data.materials.new('rd_' + os.path.basename(png)); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    o = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); it = nt.nodes.new('ShaderNodeTexImage')
    it.image = bpy.data.images.load(png, check_existing=True); it.interpolation = 'Cubic'
    L(it.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .75
    if emit:
        L(it.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if alpha:
        L(it.outputs[1], b.inputs['Alpha'])
        try:
            m.surface_render_method = 'DITHERED'
        except Exception:
            pass
    L(b.outputs[0], o.inputs[0]); _mats[k] = m; return m


def decal(sc, png, c, w, h, facing='-y', emit=0.0, alpha=False, tilt=0.0, name='Decal', rz=None):
    """flat picture centred at c, size w x h, facing '-y' (toward the usual camera), '+x', '-x', '+y' or 'up' (lying on the ground)"""
    hw, hh = w / 2, h / 2
    if facing == 'up':
        vs = [(-hw, -hh, 0), (hw, -hh, 0), (hw, hh, 0), (-hw, hh, 0)]
    else:
        vs = [(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], [(0, 1, 2, 3)]); me.update()
    uv = me.uv_layers.new()
    for i, l in enumerate(me.loops):
        uv.data[i].uv = [(0, 0), (1, 0), (1, 1), (0, 1)][l.vertex_index]
    me.materials.append(_mat(png, emit, alpha))
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); ob.location = c
    rz = {'-y': 0, '+y': math.pi, '+x': math.pi / 2, '-x': -math.pi / 2, 'up': 0}[facing] if rz is None else rz
    ob.rotation_euler = (0, 0, rz + tilt) if facing == 'up' else (0, tilt, rz)
    return ob


def lamp_light(sc, p, energy=60, rgb=(1.0, .72, .42), radius=.12, name='WarmLamp'):
    ld = bpy.data.lights.new(name, 'POINT'); ld.energy = energy; ld.color = rgb; ld.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, ld); sc.collection.objects.link(ob); ob.location = p; return ob


def street_lamp(mb, I, sc, x, y, h=3.6, arm=.5, side=1, energy=70, lit=True):
    """cast-iron lamp post with a glowing lantern + warm point light"""
    mb.cyl((x, y, .15), .14, .3, I['iron'], 12); mb.cyl((x, y, h / 2), .05, h, I['iron'], 10)
    mb.rod((x, y, h - .1), (x + side * arm, y, h), .03, I['iron'])
    lx = x + side * arm
    mb.cyl((lx, y, h - .25), .16, .36, I['bulb'] if lit else I['glassW'], 6, r2=.11); mb.cyl((lx, y, h - .02), .2, .08, I['iron'], 6, r2=.06)
    if lit:
        lamp_light(sc, (lx, y, h - .35), energy)


def string_bulbs(mb, I, sc, a, b, n=12, sag=.4, lights=3, energy=12):
    mb.rod(a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - sag), .01, I['inkK']); mb.rod(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - sag), b, .01, I['inkK'])
    for k in range(n + 1):
        u = k / n; p = [a[i] + (b[i] - a[i]) * u for i in range(3)]; p[2] -= sag * 4 * u * (1 - u) + .06
        mb.ico(tuple(p), .05, I['bulb'], 1)
        if lights and k % max(1, n // lights) == 0:
            lamp_light(sc, tuple(p), energy, radius=.05)


def litter(mb, I, sc, x0, x1, y0, y1, n=14, seed=3, news_head='BLOCKADE!'):
    """newspapers + tins + bottles + bricks on the ground"""
    r = random.Random(seed); np_ = [newspaper(s, head=news_head) for s in range(2)]
    for k in range(n):
        x, y = r.uniform(x0, x1), r.uniform(y0, y1); kind = r.random()
        if kind < .4:
            decal(sc, np_[k % 2], (x, y, .006 + k * .0004), .34, .45, 'up', tilt=r.uniform(-1.5, 1.5), name='Litter')
        elif kind < .6:
            mb.cyl((x, y, .06), .04, .12, I['steel'], 10, rot=(math.pi / 2 if r.random() < .5 else 0, 0, r.uniform(0, 3)))
        elif kind < .75:
            mb.cyl((x, y, .025), .035, .22, I['glassW'], 10, rot=(math.pi / 2, 0, r.uniform(0, 3)))
        else:
            mb.box((x, y, .05), (.22, .1, .07), I['ruin'] if 'ruin' in I else I['brickS'], rz=r.uniform(0, 3))


POSTERS = [('AIRLIFT', 'BERLIN 1948', (40, 90, 170), (255, 214, 60), 'plane'), ('CARE', 'FOOD FOR BERLIN', (200, 60, 50), (255, 236, 190), 'bread'),
           ('FREEDOM', 'WEST BERLIN', (60, 130, 80), (255, 236, 120), 'star'), ('KINO', 'TONIGHT 8 PM', (230, 190, 60), (180, 40, 40), 'face'),
           ('TANZ', 'SATURDAY', (150, 60, 140), (255, 220, 120), 'heart'), ('ZIRKUS', 'IS BACK!', (220, 120, 40), (255, 246, 210), 'star')]


def column(mb, I, sc, x, y, h=2.6, r=.42, seed=0):
    """Berlin advertising column (Litfassaeule) wrapped in posters"""
    mb.cyl((x, y, .12), r + .08, .24, I['olive'], 20); mb.cyl((x, y, h / 2), r, h, I['olive'], 20)
    mb.cyl((x, y, h + .06), r + .1, .12, I['olive'], 20); mb.cyl((x, y, h + .3), r + .02, .4, I['olive'], 20, r2=.08); mb.ico((x, y, h + .55), .08, I['olive'], 1)
    n = 7; w = 2 * math.pi * (r + .01) / n * 1.02
    for k in range(n):
        a = k * 2 * math.pi / n - math.pi / 2 + seed * .3; P = POSTERS[(k + seed) % len(POSTERS)]
        for row in range(2):
            px = poster(*P, seed=k * 2 + row + seed * 10) if row == 0 else poster(*POSTERS[(k + seed + 3) % len(POSTERS)], seed=k * 2 + row + seed * 10)
            decal(sc, px, (x + (r + .012) * math.cos(a), y + (r + .012) * math.sin(a), .55 + row * .95 + .45), w, .92, rz=a - math.pi / 2 + math.pi, name='Poster')


def foreground(mb, I, kind, x, y, rz=0.0):
    """chunky props near the camera (depth + Rick density)"""
    if kind == 'crates':
        mb.box((x, y, .3), (.6, .6, .6), I['crate'], rz=rz); mb.box((x + .1, y + .05, .85), (.5, .5, .5), I['crate'], rz=rz + .25); mb.box((x - .55, y + .1, .22), (.45, .45, .44), I['crate'], rz=rz - .2)
    elif kind == 'drum':
        mb.cyl((x, y, .45), .3, .9, I['ringR'], 18); mb.cyl((x, y, .3), .31, .04, I['inkK'], 18); mb.cyl((x, y, .62), .31, .04, I['inkK'], 18)
    elif kind == 'milk':
        for k in range(3):
            mb.cyl((x + k * .3, y + (k % 2) * .2, .3), .13, .6, I['steel'], 14, r2=.1); mb.cyl((x + k * .3, y + (k % 2) * .2, .66), .07, .12, I['steel'], 12)
    elif kind == 'sacks':
        for k in range(5):
            mb.box((x + (k % 3) * .5, y + (k // 3) * .15, .17 + (k // 3) * .32), (.5, .38, .3), I['sack'], rz=rz + .1 * k)
    elif kind == 'bike':
        for dx in (-.45, .45):
            mb.cyl((x + dx, y, .33), .32, .03, I['inkK'], 24, rot=(math.pi / 2, 0, rz)); mb.cyl((x + dx, y, .33), .27, .035, I['steel'], 24, rot=(math.pi / 2, 0, rz))
        for a, b in (((-.45, .33), (0, .35)), ((0, .35), (.45, .33)), ((0, .35), (-.1, .75)), ((-.1, .75), (.35, .75)), ((.35, .75), (.45, .33)), ((.35, .75), (.38, .95))):
            mb.rod((x + a[0], y, a[1]), (x + b[0], y, b[1]), .025, I['ringR'])
        mb.box((x - .12, y, .8), (.22, .08, .05), I['inkK']); mb.rod((x + .3, y, .97), (x + .46, y, .97), .02, I['steel'])


def ground_marks(seed=0, W=900, H=900, puddle=True):
    """painted ground detail (alpha): tyre tracks, footprints, pebbles, a puddle with a sky glint"""
    name = 'marks_%d_%d' % (seed, puddle); r = random.Random(seed)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for off in (-90, 90):
        pts = [(W * .5 + off + 120 * math.sin(y / H * 3 + seed), y) for y in range(0, H + 1, 20)]
        for k in range(len(pts) - 1):
            d.line(pts[k] + pts[k + 1], fill=(80, 60, 44, 120), width=46)
            if k % 2 == 0:
                d.line((pts[k][0] - 20, pts[k][1], pts[k][0] + 20, pts[k][1] + 8), fill=(60, 44, 32, 150), width=6)
    for k in range(10):
        x, y = r.randint(60, W - 60), r.randint(60, H - 60)
        d.ellipse((x - 14, y - 22, x + 14, y + 22), fill=(70, 52, 38, 120)); d.ellipse((x + 30, y + 40, x + 52, y + 74), fill=(70, 52, 38, 120))
    for k in range(70):
        x, y, s = r.randint(0, W), r.randint(0, H), r.randint(5, 14)
        d.ellipse((x - s, y - s * .7, x + s, y + s * .7), fill=(150 + r.randint(-20, 30), 136, 120, 255), outline=INK + (200,), width=2)
    if puddle:
        d.ellipse((W * .12, H * .62, W * .46, H * .78), fill=(96, 120, 150, 235), outline=(70, 56, 44, 255), width=8)
        d.arc((W * .17, H * .645, W * .38, H * .72), 200, 300, fill=(230, 240, 250, 255), width=8)
    return _save(im, name)
