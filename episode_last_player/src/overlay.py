import json, sys, os, glob, math
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(f'{D}/timeline.json')); VO = json.load(open(f'{D}/vo.json'))
SC = {s['id']: s for s in TL['scenes']}
W, H = 1280, 720
FB = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'; FS = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
def F(n, b=True): return ImageFont.truetype(FB if b else FS, n)
FCAP, FCHAT, FTAG, FTIM, FTIT, FBAN, FBTN = F(44), F(22, False), F(19, False), F(40), F(92), F(58), F(34)
def A(sid, cid, i=0): s = SC[sid]; return s['start']+s['clips'][cid][2][i]
def S(sid): return SC[sid]['start']
def sstep(a, b, t): x = min(1, max(0, (t-a)/(b-a))); return x*x*(3-2*x)
CROWD = ['lily_plays', 'TurboTom', 'mia.builds', 'noobmaster', 'cookiecrush', 'NightOwl22', 'obbyking', 'sk8rboi_09', 'frostbyte']
LEAVE = [A('s0', '02', 2)+.3+i*.38 for i in range(9)]
A15 = [A('s9', '15', i) for i in range(5)]
FLASH = A15[4]+.95
RESTORE0 = A('s10', '17', 0)-.2
TK = [(0, 600), (S('s1')+1, 540), (S('s2')+1, 480), (S('s3')+1, 420), (S('s4')+1, 360), (S('s5')+1, 300), (S('s6')+1, 240), (A('s6', '08', 1), 180),
      (S('s7')+1, 120), (S('s8')+1, 60), (A15[0], 10), (A15[0]+.01, 10), (A15[1], 5), (A15[2], 3), (A15[3], 2), (A15[4], 1), (FLASH, 0)]
def timer(t):
    if t >= TK[-1][0]: return 0
    for (a, x), (b, y) in zip(TK, TK[1:]):
        if a <= t < b:
            if a >= A15[0]: return x  # hold during final countdown
            return x+(y-x)*(t-a)/(b-a)
    return 600
CHAT = [(.4, 'lily_plays', 'last day :('), (1.3, 'TurboTom', '11 years bro'), (2.6, 'noobmaster', 'gg everyone'), (4.2, 'mia.builds', 'screenshot!!'),
        (A('s0', '02', 0)+.6, 'cookiecrush', 'group hug'), (A('s0', '02', 1)+.4, 'obbyking', 'TOWER JUMP LETS GOOO'), (A('s0', '02', 1)+1.8, 'frostbyte', 'love u all')]
CHAT += [(LEAVE[i], None, f'{n} left the game') for i, n in enumerate(CROWD)]
CHAT.sort(key=lambda x: x[0])
CAPS = []
for sid, s in SC.items():
    for cid, (st, du, _) in s['clips'].items():
        v = VO[cid]; t0 = s['start']+st; ws = v['words']; se = v['sents']+[1e9]
        for k in range(len(v['sents'])):
            grp = [(w, t0+wt) for w, wt in ws if se[k]-.05 <= wt < se[k+1]-.05]
            if grp: CAPS.append((grp[0][1]-.05, grp, v['sp']))
CAPS.sort(key=lambda x: x[0])
CAPEND = {}
for i, (st, grp, sp) in enumerate(CAPS):
    nxt = CAPS[i+1][0] if i+1 < len(CAPS) else 1e9
    CAPEND[i] = min(nxt, grp[-1][1]+.9)

def stroke_text(d, xy, s, f, fill, sw=4, sf=(0, 0, 0), anchor='la'):
    d.text(xy, s, font=f, fill=fill, stroke_width=sw, stroke_fill=sf, anchor=anchor)
def rr(d, box, r, fill, outline=None, w=0): d.rounded_rectangle(box, r, fill=fill, outline=outline, width=w)

def captions(d, t, white):
    for i, (st, grp, sp) in enumerate(CAPS):
        if st <= t < CAPEND[i]: break
    else: return
    hi = (255, 210, 63) if sp == 'P' else (120, 230, 255)
    words = [w for w, _ in grp]; cur = max([j for j, (_, wt) in enumerate(grp) if wt <= t] or [0])
    lines, line = [], []
    for j, w in enumerate(words):
        test = ' '.join([words[k] for k in line+[j]])
        if line and d.textlength(test, font=FCAP) > 1000: lines.append(line); line = [j]
        else: line.append(j)
    lines.append(line); lines = lines[-2:]
    y = H-70-(len(lines)-1)*54
    if sp == 'G':
        nm = 'player_1'; tw = d.textlength(nm, font=FTAG)
        rr(d, (W/2-tw/2-12, y-80, W/2+tw/2+12, y-50), 8, (20, 30, 40, 200)); d.text((W/2, y-65), nm, font=FTAG, fill=(120, 230, 255), anchor='mm')
    for ln in lines:
        tot = d.textlength(' '.join(words[k] for k in ln), font=FCAP); x = W/2-tot/2
        for k in ln:
            w = words[k]; col = hi if k == cur else (255, 255, 255)
            stroke_text(d, (x, y), w, FCAP, col, 5, (0, 0, 0), 'ls'); x += d.textlength(w+' ', font=FCAP)
        y += 54

def draw_timer(d, t):
    v = timer(t); sec = int(math.ceil(v-1e-6)); red = v < 60
    s = f'{sec//60}:{sec%60:02d}'; lab = 'SERVER SHUTDOWN'
    pulse = (math.sin(t*8)*.5+.5) if v <= 10 else 0
    bg = (int(150+80*pulse), 20, 30, 220) if red else (20, 22, 30, 200)
    rr(d, (W/2-150, 16, W/2+150, 104), 16, bg, (255, 255, 255, 60), 2)
    d.text((W/2, 36), lab, font=FTAG, fill=(255, 200, 200) if red else (200, 205, 220), anchor='mm')
    d.text((W/2, 76), s, font=FTIM, fill=(255, 255, 255), anchor='mm')

def online(t):
    if t < S('s1'): return 1+sum(1 for x in LEAVE if t < x+.3)
    if t < RESTORE0: return 1 if t < S('s7') else 2
    return 10
def draw_online(d, t):
    n = online(t); s = f'Players online: {n}'
    rr(d, (W-250, 20, W-20, 56), 10, (20, 22, 30, 180)); d.ellipse((W-238, 32, W-226, 44), fill=(80, 220, 110) if n > 1 else (230, 180, 60))
    d.text((W-216, 38), s, font=FTAG, fill=(235, 238, 245), anchor='lm')

def draw_chat(d, t):
    if t > S('s1')+.6: return
    a = 1-sstep(S('s1'), S('s1')+.6, t)
    lines = [c for c in CHAT if c[0] <= t][-7:]
    if not lines: return
    x0, y0 = 20, 130; h = 30*len(lines)+16
    rr(d, (x0, y0, x0+400, y0+h), 10, (10, 12, 18, int(150*a)))
    for i, (_, who, msg) in enumerate(lines):
        y = y0+10+i*30
        if who is None: d.text((x0+12, y), '[Server] '+msg, font=FCHAT, fill=(255, 210, 90, int(255*a)))
        else:
            d.text((x0+12, y), who+':', font=FCHAT, fill=(140, 200, 255, int(255*a))); wl = d.textlength(who+': ', font=FCHAT)
            d.text((x0+12+wl, y), msg, font=FCHAT, fill=(255, 255, 255, int(255*a)))

def draw_tags(d, tg):
    for name, x, y, dist in tg:
        if dist > 45: continue
        px, py = x*W, y*H; tw = d.textlength(name, font=FTAG)
        a = int(255*min(1, (45-dist)/10))
        rr(d, (px-tw/2-8, py-14, px+tw/2+8, py+14), 8, (0, 0, 0, int(a*.45)))
        d.text((px, py), name, font=FTAG, fill=(255, 255, 255, a), anchor='mm')

def draw_title(d, t):
    if t > 2.6: return
    a = sstep(.1, .5, t)*(1-sstep(2.1, 2.6, t))
    stroke_text(d, (W/2, H/2-30), 'I WAS THE', F(54), (255, 255, 255, int(255*a)), 6, (0, 0, 0, int(255*a)), 'mm')
    stroke_text(d, (W/2, H/2+50), 'LAST PLAYER', FTIT, (255, 210, 63, int(255*a)), 8, (0, 0, 0, int(255*a)), 'mm')

def white_k(t):
    return sstep(FLASH-.15, FLASH+.05, t)*(1-sstep(RESTORE0-.4, RESTORE0+.5, t))
def draw_banner(d, t):
    a0 = A('s10', '16', 2)-.1
    if not (a0 <= t < RESTORE0+2.5): return
    a = sstep(a0, a0+.3, t)*(1-sstep(RESTORE0+1.8, RESTORE0+2.5, t))
    rr(d, (W/2-480, 150, W/2+480, 250), 18, (25, 30, 45, int(230*a)), (120, 230, 255, int(255*a)), 3)
    d.text((W/2, 200), 'WELCOME TO THE BACKUP SERVER', font=F(46), fill=(255, 255, 255, int(255*a)), anchor='mm')

def draw_dialog(d, t):
    a0 = A('s11', '19', 1)-.2
    if t < a0: return
    a = sstep(a0, a0+.35, t); A_ = lambda c: (*c[:3], int(c[3]*a) if len(c) > 3 else int(255*a))
    y0 = 120; rr(d, (W/2-330, y0, W/2+330, y0+250), 22, A_((24, 27, 38, 235)), A_((255, 255, 255, 70)), 2)
    d.text((W/2, y0+50), 'backup_server_01', font=FTAG, fill=A_((150, 160, 185)), anchor='mm')
    d.text((W/2, y0+100), 'Do you want to stay?', font=F(40), fill=A_((255, 255, 255)), anchor='mm')
    sel = t > A('s11', '19', 2)+.4 and (int(t*2.5) % 2 == 0)
    rr(d, (W/2-290, y0+150, W/2-20, y0+220), 14, A_((70, 74, 88, 255)))
    d.text((W/2-155, y0+185), 'LOG OUT', font=FBTN, fill=A_((235, 235, 240)), anchor='mm')
    rr(d, (W/2+20, y0+150, W/2+290, y0+220), 14, A_((60, 190, 100, 255)), A_((255, 255, 255, 255)) if sel else None, 4)
    d.text((W/2+155, y0+185), 'STAY', font=FBTN, fill=A_((255, 255, 255)), anchor='mm')

TAGS = {}
def load_tags(fdir):
    for f in glob.glob(f'{fdir}/tags_*.json'):
        for k, v in json.load(open(f)).items(): TAGS[int(k)] = v

def frame(args):
    src, dst, i = args; t = i/24
    im = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
    wk = white_k(t)
    if wk > 0: im = Image.blend(im, Image.new('RGB', (W, H), (250, 251, 255)), wk)
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    if wk < .5: draw_tags(d, TAGS.get(i, []))
    if t < FLASH+.2: draw_timer(d, t)
    if wk < .5 and t < S('s11'): draw_online(d, t)
    draw_chat(d, t); draw_title(d, t); draw_banner(d, t); draw_dialog(d, t)
    captions(d, t, wk > .5)
    tot = TL['total']; fo = sstep(tot-.8, tot, t)
    im = Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB')
    if fo > 0: im = Image.blend(im, Image.new('RGB', (W, H), 0), fo)
    im.save(dst, quality=92)

if __name__ == '__main__':
    fdir, odir = sys.argv[1], sys.argv[2]; os.makedirs(odir, exist_ok=True); load_tags(fdir)
    fs = sorted(glob.glob(f'{fdir}/f*.png'))
    jobs = [(f, f'{odir}/o{k:05d}.jpg', int(os.path.basename(f)[1:6])) for k, f in enumerate(fs)]
    if len(sys.argv) > 3: jobs = [j for j in jobs if j[2] in set(int(x) for x in sys.argv[3].split(','))]
    with Pool(int(os.environ.get('NP', 3))) as p: p.map(frame, jobs, chunksize=8)
    print('overlay', len(jobs))
