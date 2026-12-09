import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lp'))
import bpy
import world as w
from world import mat, box, sph, cone, cyl, empty, plane, wedge, Avatar, text_img, TEX, FONT
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

# ---------- textures ----------
def img(name, fn, S=512):
    p = os.path.join(TEX, f'mn_{name}.png')
    if os.path.exists(p): return p
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); fn(ImageDraw.Draw(im), S); im.save(p); return p
def f_checker(g, S):
    n = 4
    for i in range(n):
        for j in range(n): g.rectangle([i*S/n, j*S/n, (i+1)*S/n, (j+1)*S/n], fill=(255, 0, 220) if (i+j) % 2 else (10, 10, 14))
def f_evil(g, S):
    for x in (S/2-80, S/2+80): g.ellipse([x-38, 200, x+38, 262], fill=(255, 30, 30)); g.ellipse([x-12, 220, x+12, 244], fill=(255, 230, 200))
    g.line([S/2-118, 170, S/2-40, 196], fill=(255, 40, 40), width=14); g.line([S/2+40, 196, S/2+118, 170], fill=(255, 40, 40), width=14)
    g.arc([S/2-120, 250, S/2+120, 390], 15, 165, fill=(255, 40, 40), width=16)
    for k in range(7): x = S/2-90+k*30; g.polygon([(x, 372-abs(k-3)*8), (x+15, 340-abs(k-3)*8), (x+30, 372-abs(k-3)*8)], fill=(255, 230, 220))
def f_blink(g, S):
    E = (28, 24, 30)
    for x in (S/2-74, S/2+74): g.line([x-28, 240, x+28, 240], fill=E, width=14)
    g.arc([S/2-40, 320, S/2+40, 380], 200, 340, fill=E, width=13)
def f_scared(g, S):
    E = (28, 24, 30)
    for x in (S/2-74, S/2+74): g.ellipse([x-30, 200, x+30, 290], fill=(255, 255, 255)); g.ellipse([x-14, 232, x+14, 262], fill=E)
    g.line([S/2-118, 168, S/2-44, 150], fill=E, width=13); g.line([S/2+44, 150, S/2+118, 168], fill=E, width=13)
    g.ellipse([S/2-30, 320, S/2+30, 400], fill=(110, 30, 35))
def f_tall(g, S):
    for x in (S/2-90, S/2+90): g.ellipse([x-46, 150, x+46, 260], fill=(255, 255, 235))
    g.rectangle([S/2-150, 330, S/2+150, 350], fill=(255, 255, 235))
    for k in range(9): g.rectangle([S/2-150+k*36, 318, S/2-138+k*36, 362], fill=(255, 255, 235))
def f_admin(g, S):
    g.rectangle([0, 0, S, S], fill=(25, 0, 0))
    for y in range(0, S, 8): g.line([0, y, S, y], fill=(60, 0, 0), width=2)
    R = (255, 40, 30)
    g.polygon([(70, 130), (220, 190), (220, 250), (70, 250)], fill=R); g.polygon([(S-70, 130), (S-220, 190), (S-220, 250), (S-70, 250)], fill=R)
    for k in range(10): g.rectangle([60+k*40, 340+(k % 2)*30, 90+k*40, 400+(k % 2)*30], fill=R)
    f = ImageFont.truetype(FONT, 46); g.text((S/2, 470), 'ADMIN.EXE', font=f, fill=(255, 90, 80), anchor='mm')
def f_sign(g, S):
    g.rectangle([0, 0, S, S], fill=(40, 26, 18)); g.rectangle([10, 10, S-10, S-10], outline=(240, 200, 90), width=10)
    f = ImageFont.truetype(FONT, 80); f2 = ImageFont.truetype(FONT, 40)
    g.text((S/2, 120), 'NIGHTFALL', font=f, fill=(255, 200, 70), anchor='mm')
    for i, l in enumerate(['SURVIVE 100 NIGHTS', 'NEVER STAY OUTSIDE', 'AFTER DARK']): g.text((S/2, 250+i*70), l, font=f2, fill=(255, 245, 230), anchor='mm')

W = {}
def build():
    w.build()
    W.update(w.W)
    # remove crowd/ghost/O/juke stuff from render
    for o in [a.root for a in [w.W['O']]+w.W['crowd']+w.W['ghosts']]+[w.W['juke']]+w.W['notes']:
        for c in list(o.children_recursive)+[o]: bpy.data.objects.remove(c, do_unlink=True)
    W['all_av'] = [W['P']]
    sc = bpy.context.scene
    # moon & stars
    W['moon'] = cyl(4, .2, mat('#eef2ff', .5, 5), (40, 90, 45)); W['moon'].rotation_euler = (math.pi/2, 0, 0)
    W['stars'] = empty('stars'); rnd = random.Random(11); sm = mat('#ffffff', .5, 8)
    for i in range(110):
        a = rnd.uniform(0, 2*math.pi); e = rnd.uniform(.25, 1.3); R = 180
        sph(rnd.uniform(.25, .6), sm, (math.cos(a)*math.cos(e)*R, math.sin(a)*math.cos(e)*R, math.sin(e)*R), W['stars'], seg=6)
    # lamp posts
    W['lamps'] = []; lm = mat('#ffe08a', .3, 12, key='lampbulb'); W['lampmat'] = lm
    for x, y in [(6.5, -6.5), (-6.5, -6.5), (6.5, 6.5), (-6.5, 6.5), (2.8, -17), (-2.8, -22), (2.8, 14), (14, -6)]:
        L = empty('lamp', (x, y, 0)); box(.22, .22, 3.6, '#2a2d36', (0, 0, 1.8), L, bev=.3); box(.6, .6, .12, '#2a2d36', (0, 0, 3.65), L, bev=.3); sph(.32, lm, (0, 0, 3.4), L)
        ld = bpy.data.lights.new('lp', 'POINT'); ld.energy = 0; ld.color = (1, .78, .45); ld.shadow_soft_size = .3; lo = bpy.data.objects.new('lp', ld); lo.location = (0, 0, 3.2); lo.parent = L; w.link(lo)
        W['lamps'].append((L, ld))
    # sign
    sg = empty('sign', (3.6, -8.6, 0)); sg.rotation_euler = (0, 0, math.radians(-15))
    for x in (-1.2, 1.2): box(.2, .2, 2.4, '#5a3a24', (x, 0, 1.2), sg)
    box(3.0, .2, 2.4, '#3a2618', (0, 0, 2.6), sg); plane(2.8, 2.2, mat('#ffffff', .5, .6, img=img('sign', f_sign), key='mn_sign'), (0, -.11, 2.6), parent=sg); W['sign'] = sg
    # base kit (walls + torches) around B
    W['B'] = (-4.2, -11.5); W['walls'] = []; W['torches'] = []
    bx, by = W['B']
    wood = mat('#a8703a', .7); plank = mat('#8a5a2e', .7)
    k = 0
    for side in range(4):
        for j in range(3):
            if side == 0 and j == 1: continue  # door gap front
            a = side*math.pi/2; u = (j-1)*1.3
            x = bx+math.cos(a)*2.0-math.sin(a)*u; y = by+math.sin(a)*2.0+math.cos(a)*u
            o = empty('wall', (x, y, 0)); o.rotation_euler = (0, 0, a); box(.35, 1.3, 1.6, wood if (j+side) % 2 else plank, (0, 0, .8), o, bev=.12)
            W['walls'].append(o)
    for x, y in [(bx-2.4, by-2.4), (bx+2.4, by-2.4), (bx-2.4, by+2.4), (bx+2.4, by+2.4)]:
        T = empty('torch', (x, y, 0)); box(.14, .14, 1.6, '#5a3a24', (0, 0, .8), T); sph(.2, mat('#ffb030', .3, 15, key='flame'), (0, 0, 1.7), T, sc=(1, 1, 1.4))
        ld = bpy.data.lights.new('tl', 'POINT'); ld.energy = 0; ld.color = (1, .6, .25); lo = bpy.data.objects.new('tl', ld); lo.location = (0, 0, 1.8); lo.parent = T; w.link(lo)
        W['torches'].append((T, ld))
    # ---------- monsters ----------
    W['lag'] = Avatar('???', '#6c6c78', '#4a4a56', skin='#8a8a96', shoes='#3a3a44', faces=('void',), hair=None)
    W['lag'].fm['void'] = mat('#ffffff', .5, 1.2, img=img('checker', f_checker, 256), key='mn_void'); W['lag'].setface('void')
    W['copy'] = Avatar('PixelPlayz ', '#2a1416', '#14141c', hair='#0e0a0a', skin='#2a2630', backpack='#1a1a2a', shoes='#1a1a1a', faces=('evil',))
    W['copy'].fm['evil'] = mat('#ffffff', .5, 3, img=img('evil', f_evil), alpha=True, key='mn_evil'); W['copy'].setface('evil')
    P = W['P']
    P.fm['blink'] = mat('#ffffff', .5, 0, img=img('blink', f_blink), alpha=True, key='mn_blink'); P.fm['scared'] = mat('#ffffff', .5, 0, img=img('scared', f_scared), alpha=True, key='mn_scared')
    # relocate obby, hiding tree, clear trees near key spots
    W['obby'].location = (19, -17, 0)
    W['hide_tree'] = W['trees'][0]; W['hide_tree'].location = (-9, -4, 0)
    keep = []
    for i, t in enumerate(W['trees']):
        if i and any(math.hypot(t.location.x-x, t.location.y-y) < r for x, y, r in [(-4.2, -11.5, 4.5), (17, -20, 6), (-9, -4, 4), (0, -12, 3), (5, -4, 3), (-8, -6, 3), (-12, -18, 3)]):
            for c in list(t.children_recursive)+[t]: bpy.data.objects.remove(c, do_unlink=True)
        else: keep.append(t)
    W['trees'] = keep; w.W['trees'] = keep
    build_spider(); build_worm(); build_tall(); build_admin(); build_pixels()
    W['all_mon'] = [W['lag'].root, W['copy'].root, W['spider'], W['worm_root'], W['tall'], W['admin']]
    return W

def build_spider():
    S = empty('spider'); W['spider'] = S; body = mat('#3b2a5e', .55); dark = mat('#241a3a', .6); eye = mat('#6dff5a', .3, 10, key='speye')
    W['sp_body'] = empty('spb', (0, 0, 1.3), S)
    box(2.2, 2.6, 1.5, body, (0, .9, .3), W['sp_body'], bev=.45); box(1.4, 1.3, 1.0, dark, (0, -.9, 0), W['sp_body'], bev=.4)
    for k in range(3): box(2.25, .25, 1.0, '#ff3b6a', (0, .2+k*.6, .65), W['sp_body'], bev=.4)
    for i, (x, z) in enumerate([(-.38, .22), (.38, .22), (-.18, .02), (.18, .02), (-.5, -.12), (.5, -.12)]): box(.18, .1, .18, eye, (x, -1.56, z+.1), W['sp_body'], bev=.3)
    for x in (-.25, .25): cone(.12, .02, .5, '#ffffff', (x, -1.5, -.55), W['sp_body'], 8)
    W['sp_legs'] = []
    for side in (-1, 1):
        for i in range(4):
            h = empty('hip', (side*.6, -.9+i*.55, 1.3), S); h.rotation_euler = (0, 0, side*(-.5+i*.33))
            u = empty('up', (0, 0, 0), h); box(1.6, .22, .22, dark, (side*.8, 0, 0), u, bev=.4); u.rotation_euler = (0, -side*.7, 0)
            kn = empty('kn', (side*1.6, 0, 0), u); box(.2, .2, 1.9, body, (0, 0, -.9), kn, bev=.4); kn.rotation_euler = (0, -side*-.2, 0)
            W['sp_legs'].append((h, u, kn, side, i))
def build_worm():
    R = empty('worm'); W['worm_root'] = R; W['worm'] = []
    for i in range(16):
        s = 1.5*(1-i/24)
        e = empty('seg', (0, 0, -30), R); box(s*1.6, s*1.6, s*1.1, '#b86a3a' if i % 2 else '#d88a4a', (0, 0, 0), e, bev=.4)
        box(s*1.7, s*1.7, s*.18, '#7a3a20', (0, 0, s*.5), e, bev=.3)
        W['worm'].append((e, s))
    H = W['worm'][0][0]
    cyl(.9, .2, mat('#2a0a0a', .6), (0, 0, .62), H, 20)
    for k in range(10):
        a = k/10*2*math.pi; cone(.18, .02, .55, '#fff6e0', (math.cos(a)*.85, math.sin(a)*.85, .75), H, 8, rot=(0, 0, 0))
def build_tall():
    T = empty('tall'); W['tall'] = T; c = mat('#1d1830', .6); c2 = mat('#2c2448', .6)
    W['tl_legs'] = []
    for x in (-.5, .5):
        L = empty('tleg', (x, 0, 7.0), T); box(.45, .45, 7.0, c, (0, 0, -3.5), L, bev=.3); W['tl_legs'].append(L)
    W['tl_torso'] = empty('tt', (0, 0, 7), T); box(1.5, .7, 3.0, c2, (0, 0, 1.5), W['tl_torso'], bev=.3)
    W['tl_arms'] = []
    for x in (-.95, .95):
        A = empty('tarm', (x, 0, 2.8), W['tl_torso']); box(.34, .34, 6.0, c, (0, 0, -3.0), A, bev=.3); W['tl_arms'].append(A)
        for f in range(3): box(.1, .1, .7, c, (-.1+f*.1, 0, -6.3), A, bev=.3)
    W['tl_head'] = empty('th', (0, 0, 3.2), W['tl_torso']); box(1.3, 1.1, 1.4, c2, (0, 0, .7), W['tl_head'], bev=.35)
    plane(1.1, 1.1, mat('#ffffff', .5, 6, img=img('tall', f_tall), alpha=True, key='mn_tall'), (0, -.56, .7), parent=W['tl_head'])
def build_admin():
    A = empty('admin'); W['admin'] = A; fr = mat('#2a2d36', .4, 0, .3)
    box(7.2, 1.4, 5.0, fr, (0, 0, 0), A, bev=.1); box(1.2, 1.2, 1.6, fr, (0, .8, -3.0), A); box(3.6, 2.2, .3, fr, (0, .6, -3.9), A)
    plane(6.4, 4.3, mat('#ffffff', .4, 3.5, img=img('admin', f_admin), key='mn_admin'), (0, -.72, 0), parent=A)
    W['cables'] = []
    for k, x in enumerate([-3, -1.2, 1.2, 3]):
        h = empty('cab', (x, 0, -2.5), A); ch = []
        p = h
        for j in range(7):
            e = empty('cj', (0, 0, -.7) if j else (0, 0, 0), p); box(.3, .3, .7, '#1a1a22' if j % 2 else '#ff3a2a', (0, 0, -.35), e, bev=.3); ch.append(e); p = e
        W['cables'].append(ch)
    W['laser'] = []
    for k in range(2):
        L = empty('laser'); box(.35, .35, 1.0, mat('#ff2a1a', .3, 40, key='laserm'), (0, 0, .5), L, bev=.1); W['laser'].append(L)
def build_pixels():
    W['px'] = []; cols = ['#ff3a6a', '#ffd23f', '#6dff5a', '#3a9dff', '#ffffff', '#b06bff']
    for i in range(90):
        o = box(.3, .3, .3, mat(cols[i % 6], .4, 4, key=f'pxm{i%6}'), (0, 0, -50), bev=.05, name='px'); W['px'].append(o)
