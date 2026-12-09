import json, sys, os, glob, math, random
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont, ImageChops
D = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(f'{D}/timeline.json')); VO = json.load(open(f'{D}/vo.json'))
SC = {s['id']: s for s in TL['scenes']}
W, H = 1280, 720
FB = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'; FS = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'; FK = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
def F(n, b=True): return ImageFont.truetype(FB if b else FS, n)
def FBK(n): return ImageFont.truetype(FK, n)
FCAP, FTAG = F(44), F(19, False)
def A(sid, cid, i=0): s = SC[sid]; return s['start']+s['clips'][cid][2][i]
def E(sid, cid): s = SC[sid]; c = s['clips'][cid]; return s['start']+c[0]+c[1]
def S(sid): return SC[sid]['start']
def sstep(a, b, t): x = min(1, max(0, (t-a)/(b-a))); return x*x*(3-2*x)
BADGE = {'s0': ('NIGHT', 100), 's1': ('DAY', 1), 's2': ('NIGHT', 1), 's3': ('NIGHT', 7), 's4': ('DAY', 15), 's5': ('NIGHT', 23), 's6': ('NIGHT', 48), 's7': ('NIGHT', 77), 's8': ('NIGHT', 100), 's9': ('NIGHT', 100), 's10': ('DAY', 101)}
SUNRISE = A('s9', '14', 4)+.5
CARDS = [(S(s)+.15, f'{BADGE[s][0]} {BADGE[s][1]}', BADGE[s][0] == 'NIGHT') for s in ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8']]
MON = [(A('s2', '03', 2)+.3, 'THE LAGGER', 'Teleports when the server stutters', (255, 60, 220)),
       (A('s3', '05', 1)+.3, 'GLITCH SPIDER', "Climbs any wall. Can't jump.", (110, 255, 90)),
       (A('s5', '07', 2)+1.3, 'DIRT WORM', 'Hunts from underground', (255, 150, 70)),
       (A('s6', '09', 1)+.5, 'THE COPY', 'Looks exactly like you', (255, 60, 60)),
       (A('s7', '10', 3)+.6, 'THE TALL ONE', "Don't look up", (190, 170, 255)),
       (A('s8', '11', 1)+.3, 'ADMIN.EXE', 'Final boss', (255, 50, 40))]
LO = A('s10', '15', 2)+1.8; CI = A('s10', '16', 1)+.2
CHAT = [(LO, 'PixelPlayz left the game'), (A('s10', '16', 0)+.2, 'PixelPlayz joined the game'), (CI+.3, 'PixelPlayz is already online!')]
CAPS = []
for sid, s in SC.items():
    for cid, (st, du, _) in s['clips'].items():
        v = VO[cid]; t0 = s['start']+st; ws = v['words']; se = v['sents']+[1e9]
        for k in range(len(v['sents'])):
            grp = [(w, t0+wt) for w, wt in ws if se[k]-.05 <= wt < se[k+1]-.05]
            if grp: CAPS.append((grp[0][1]-.05, grp, v['sp']))
CAPS.sort(key=lambda x: x[0])
CAPEND = {i: min(CAPS[i+1][0] if i+1 < len(CAPS) else 1e9, grp[-1][1]+.9) for i, (st, grp, sp) in enumerate(CAPS)}
def scene_of(t):
    s = TL['scenes'][0]
    for x in TL['scenes']:
        if t >= x['start']: s = x
    return s['id']
def stroke(d, xy, s, f, fill, sw=4, sf=(0, 0, 0), anchor='la'): d.text(xy, s, font=f, fill=fill, stroke_width=sw, stroke_fill=sf, anchor=anchor)
def rr(d, box, r, fill, outline=None, w=0): d.rounded_rectangle(box, r, fill=fill, outline=outline, width=w)
def captions(d, t):
    for i, (st, grp, sp) in enumerate(CAPS):
        if st <= t < CAPEND[i]: break
    else: return
    hi = {'P': (255, 210, 63), 'A': (255, 70, 60), 'C': (255, 70, 60)}[sp]
    words = [w for w, _ in grp]; cur = max([j for j, (_, wt) in enumerate(grp) if wt <= t] or [0])
    lines, line = [], []
    for j, w in enumerate(words):
        test = ' '.join([words[k] for k in line+[j]])
        if line and d.textlength(test, font=FCAP) > 1000: lines.append(line); line = [j]
        else: line.append(j)
    lines.append(line); lines = lines[-2:]
    y = H-70-(len(lines)-1)*54
    if sp != 'P':
        nm = 'ADMIN.EXE' if sp == 'A' else 'PixelPlayz ???'; tw = d.textlength(nm, font=FTAG)
        rr(d, (W/2-tw/2-12, y-80, W/2+tw/2+12, y-50), 8, (50, 10, 10, 210)); d.text((W/2, y-65), nm, font=FTAG, fill=(255, 120, 110), anchor='mm')
    pop = 1+.12*(1-sstep(grp[cur][1], grp[cur][1]+.12, t))
    for ln in lines:
        tot = d.textlength(' '.join(words[k] for k in ln), font=FCAP); x = W/2-tot/2
        for k in ln:
            w = words[k]; col = hi if k == cur else (255, 255, 255)
            f = F(int(44*pop)) if k == cur else FCAP
            stroke(d, (x, y), w, f, col, 5, (0, 0, 0), 'ls'); x += d.textlength(w, font=f)+d.textlength(' ', font=FCAP)
        y += 54
def moon(d, x, y, r, col):
    d.ellipse((x-r, y-r, x+r, y+r), fill=col); d.ellipse((x-r+r*.6, y-r-r*.2, x+r+r*.6, y+r-r*.2), fill=(18, 20, 34, 0))
def badge(d, t, sid):
    kind, n = BADGE[sid]
    if sid == 's9' and t > SUNRISE+.8: kind, n = 'DAY', 101
    night = kind == 'NIGHT'
    rr(d, (W-290, 18, W-20, 66), 14, (18, 20, 34, 200) if night else (255, 255, 255, 200), (255, 255, 255, 60), 2)
    if night: d.ellipse((W-276, 30, W-252, 54), fill=(235, 238, 255)); d.ellipse((W-268, 26, W-244, 50), fill=(18, 20, 34))
    else:
        d.ellipse((W-274, 32, W-254, 52), fill=(255, 196, 40))
        for k in range(8): a = k*math.pi/4; d.line((W-264+math.cos(a)*14, 42+math.sin(a)*14, W-264+math.cos(a)*19, 42+math.sin(a)*19), fill=(255, 196, 40), width=3)
    d.text((W-236, 42), f'{kind} {n}', font=F(26), fill=(255, 255, 255) if night else (30, 34, 50), anchor='lm')
    d.text((W-36, 42), '/100', font=F(18, False), fill=(170, 175, 200) if night else (90, 95, 110), anchor='rm')
def night_card(d, t, ov):
    for t0, txt, night in CARDS:
        if t0 <= t < t0+1.7:
            u = t-t0; a = sstep(0, .12, u)*(1-sstep(1.35, 1.7, u)); sc = 1.35-.35*sstep(0, .18, u)
            jx = int(math.sin(u*90)*6*(1-sstep(0, .4, u)))
            col = (255, 60, 50) if night else (255, 210, 63)
            f = FBK(int(130*sc)); stroke(d, (W/2+jx, H/2-20), txt, f, (*col, int(255*a)), 10, (0, 0, 0, int(255*a)), 'mm')
            if night: d.text((W/2, H/2+70), 'SURVIVE UNTIL SUNRISE', font=F(30), fill=(255, 255, 255, int(220*a)), anchor='mm')
            return True
    return False
def mon_card(d, t):
    for t0, name, sub, col in MON:
        if t0 <= t < t0+2.8:
            u = t-t0; k = sstep(0, .25, u)*(1-sstep(2.4, 2.8, u)); x0 = int(-520+540*sstep(0, .3, u)) if u < 2.4 else int(20-540*sstep(2.4, 2.8, u))
            y0 = 92; a = int(255*min(1, k*1.5))
            rr(d, (x0, y0, x0+470, y0+122), 14, (12, 12, 18, int(225*min(1, k*1.5))), (*col, a), 3)
            d.rectangle((x0+14, y0+16, x0+22, y0+106), fill=(*col, a))
            d.text((x0+40, y0+18), 'NEW MONSTER', font=F(18, False), fill=(200, 200, 210, a))
            stroke(d, (x0+40, y0+40), name, FBK(40), (*col, a), 3, (0, 0, 0, a))
            d.text((x0+40, y0+90), sub, font=F(20, False), fill=(235, 235, 240, a))
def title(d, t):
    t0, t1 = 5.6, S('s1')
    if not (t0 <= t < t1+.2): return
    a = sstep(t0, t0+.25, t)*(1-sstep(t1-.25, t1+.2, t)); A_ = int(255*a); sc = 1+.15*(1-sstep(t0, t0+.3, t))
    stroke(d, (W/2, H/2-110), 'I SURVIVED', F(int(60*sc)), (255, 255, 255, A_), 7, (0, 0, 0, A_), 'mm')
    stroke(d, (W/2, H/2-10), '100 NIGHTS', FBK(int(124*sc)), (255, 60, 50, A_), 10, (0, 0, 0, A_), 'mm')
    stroke(d, (W/2, H/2+92), 'IN THE MONSTER SERVER', F(int(50*sc)), (255, 210, 63, A_), 7, (0, 0, 0, A_), 'mm')
def achievement(d, t):
    t0 = SUNRISE+1.2; t1 = S('s10')+1.6
    if not (t0 <= t < t1): return
    u = t-t0; a = sstep(0, .3, u)*(1-sstep(t1-t0-.4, t1-t0, u)); A_ = int(255*a); y = int(130-60*(1-sstep(0, .35, u)))
    rr(d, (W/2-330, y, W/2+330, y+110), 20, (24, 26, 40, int(235*a)), (255, 210, 63, A_), 4)
    d.ellipse((W/2-310, y+18, W/2-236, y+92), fill=(255, 210, 63, A_)); d.text((W/2-273, y+55), '100', font=F(26), fill=(40, 30, 10, A_), anchor='mm')
    d.text((W/2-215, y+30), 'ACHIEVEMENT UNLOCKED', font=F(20, False), fill=(255, 210, 63, A_))
    d.text((W/2-215, y+56), 'Survived 100 Nights', font=F(38), fill=(255, 255, 255, A_))
def chat(d, t):
    if t < LO or t > S('s10')+SC['s10']['dur']: return
    ls = [c for c in CHAT if c[0] <= t]
    if not ls: return
    x0, y0 = 20, 380; h = 34*len(ls)+16
    rr(d, (x0, y0, x0+440, y0+h), 10, (10, 12, 18, 170))
    for i, (_, msg) in enumerate(ls): d.text((x0+14, y0+12+i*34), '[Server] '+msg, font=F(22, False), fill=(255, 90, 80) if 'already' in msg else (255, 210, 90))
def teaser(d, t):
    tot = TL['total']; t0 = tot-3.2
    if t < t0: return
    a = sstep(t0, t0+.3, t); A_ = int(255*a); jx = random.Random(int(t*24)).randint(-6, 6) if (t*24) % 5 < 1 else 0
    stroke(d, (W/2+jx, 150), 'NIGHT 101', FBK(110), (255, 50, 40, A_), 9, (0, 0, 0, A_), 'mm')
    d.text((W/2, 230), 'COMING SOON...', font=F(30), fill=(255, 255, 255, A_), anchor='mm')
def tags(d, tg):
    best = {}
    for it in tg:
        if it[0] not in best or it[3] < best[it[0]][3]: best[it[0]] = it
    for name, x, y, dist in best.values():
        px, py = x*W, y*H; tw = d.textlength(name, font=FTAG); a = int(255*min(1, (40-dist)/10))
        rr(d, (px-tw/2-8, py-14, px+tw/2+8, py+14), 8, (0, 0, 0, int(a*.45)))
        d.text((px, py), name, font=FTAG, fill=(255, 120, 110, a) if name == '???' else (255, 255, 255, a), anchor='mm')
def glitch(im, g, i):
    if g <= 0: return im
    rr_ = random.Random(i); r, gg, b = im.split(); s = int(4+g*22)
    im = Image.merge('RGB', (ImageChops.offset(r, s, 0), gg, ImageChops.offset(b, -s, 0)))
    for _ in range(int(3+g*10)):
        y = rr_.randint(0, H-40); h = rr_.randint(6, 40); dx = rr_.randint(-int(80*g), int(80*g))
        sl = im.crop((0, y, W, y+h)); im.paste(ImageChops.offset(sl, dx, 0), (0, y))
    return im
VIG = None
def vignette():
    global VIG
    if VIG is None:
        v = Image.radial_gradient('L').resize((W, H)); VIG = v.point(lambda x: max(0, min(255, int((x-110)*2.2))))
    return VIG
FXD = {}
def load(fdir):
    for f in glob.glob(f'{fdir}/tags_*.json'):
        for k, v in json.load(open(f)).items(): FXD[int(k)] = v
def frame(args):
    src, dst, i = args; t = i/24; sid = scene_of(t); fx = FXD.get(i, {'t': []})
    im = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
    im = glitch(im, fx.get('g', 0), i)
    red = fx.get('red', 0)
    if red > 0:
        k = red*(.75+.25*math.sin(t*9)); im = Image.composite(Image.new('RGB', (W, H), (150, 0, 0)), im, vignette().point(lambda x: int(x*k)))
    fl = fx.get('flash', 0)
    if fl > 0: im = Image.blend(im, Image.new('RGB', (W, H), (255, 250, 235)), min(1, fl))
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    card = night_card(d, t, ov)
    if not card: tags(d, fx['t'])
    if t > 5.6+.0 and not (5.6 <= t < S('s1')+.2) or t < 5.6: badge(d, t, sid)
    title(d, t); mon_card(d, t); achievement(d, t); chat(d, t); teaser(d, t)
    if not card: captions(d, t)
    im = Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB')
    if LO-.15 < t < A('s10', '16', 0): im = Image.blend(im, Image.new('RGB', (W, H), 0), sstep(LO-.15, LO+.4, t)*(1-sstep(A('s10', '16', 0)-.5, A('s10', '16', 0), t))*.85)
    tot = TL['total']; fo = sstep(tot-.6, tot, t)
    if fo > 0: im = Image.blend(im, Image.new('RGB', (W, H), 0), fo)
    im.save(dst, quality=92)
if __name__ == '__main__':
    fdir, odir = sys.argv[1], sys.argv[2]; os.makedirs(odir, exist_ok=True); load(fdir)
    fs = sorted(glob.glob(f'{fdir}/f*.png'))
    jobs = [(f, f'{odir}/o{k:05d}.jpg', int(os.path.basename(f)[1:6])) for k, f in enumerate(fs)]
    with Pool(int(os.environ.get('NP', 3))) as p: p.map(frame, jobs, chunksize=8)
    print('overlay', len(jobs))
