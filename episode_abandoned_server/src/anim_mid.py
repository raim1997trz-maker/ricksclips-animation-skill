# ---------- world state ----------
SKY = {'day': ('kloofendal_overcast_puresky', 1.0, (1, .97, .92), 1.4, (math.radians(50), math.radians(10), math.radians(35))),
       'dusk': ('qwantani_dusk_2_puresky', .8, (1, .6, .35), 1.6, (math.radians(80), math.radians(5), math.radians(250))),
       'night': ('kloppenheim_02_puresky', .5, (.55, .65, 1.0), .5, (math.radians(55), math.radians(-25), math.radians(200))),
       'red': ('kloppenheim_02_puresky', .35, (1, .35, .25), .6, (math.radians(60), math.radians(-25), math.radians(200))),
       'sunrise': ('qwantani_sunrise_puresky', 1.0, (1, .8, .6), 2.6, (math.radians(70), math.radians(5), math.radians(100)))}
def sky(name, lamps=False, flick=None):
    h, st, col, se, ang = SKY[name]; world2.set_hdri(h, st); W['sun'].color = col; W['sun'].energy = se; bpy.data.objects['sun'].rotation_euler = ang
    for i, (L, ld) in enumerate(W['lamps']): ld.energy = (90 if (lamps if flick is None else flick(i)) else 0)
P = W['P']; J = W['J']
def park(o): o.location = (0, 0, -200)
def reset_world():
    for o in W['px']: o.location = (0, 0, -50); o.hide_render = True
    PXI[0] = 0
    for c in W['crawl']: park(c); c.rotation_euler = (0, 0, 0); c.scale = (1, 1, 1)
    for h in W['hounds']: park(h['root']); h['root'].rotation_euler = (0, 0, 0)
    for g in W['gnomes']: park(g); g.rotation_euler = (0, 0, 0)
    for p in W['collparts']: park(p['o'])
    park(W['collface'])
    for a in (P, J): a.reset(); park(a.root)
    J.setface('j'); P.root.scale = (1, 1, 1)
    for h, sx in W['hinges']: h.rotation_euler = (0, 0, 0)
    W['tvplane'].active_material = W['tvscr']['static']
    for c in W['cams']: c.rotation_euler.x = 0
    for d in W['tiles']: d['o'].location.z = -.2
def gate(open_k):  # 0 closed, 1 open (doors swing inward +Y)
    for h, sx in W['hinges']: h.rotation_euler = (0, 0, -sx*open_k*1.7)
def sweep(a, t, amt=1.0):
    a.armR.rotation_euler = (-.5+math.sin(t*5)*.45*amt, 0, math.sin(t*5)*.25*amt); a.armL.rotation_euler.x = -.9+math.sin(t*5)*.3*amt; a.torso.rotation_euler.x = .15
def crawler(c, x, y, rz, t, sp=1.0, rise=1.0):
    c.location = (x, y, -1.1*(1-rise)); c.rotation_euler = (0, 0, rz); c.scale = (1, 1, 1+.12*math.sin(t*14*sp))
def hound(h, x, y, rz, t, sp=1.0, amt=1.0):
    h['root'].location = (x, y, 0); h['root'].rotation_euler = (0, 0, rz)
    for i, L in enumerate(h['legs']): L.rotation_euler.x = math.sin(t*16*sp+(i % 2)*math.pi+(i//2)*.5)*.7*amt
    h['body'].location.z = .9+abs(math.sin(t*16*sp))*.1*amt; h['tail'].rotation_euler.y = math.sin(t*20)*.4; h['head'].rotation_euler.x = 0
def gnome(g, x, y, rz): g.location = (x, y, 0); g.rotation_euler = (0, 0, rz)
COLL_SCATTER = None
def coll_assemble(t, t0, t1, root, rz, walk_t=None, collapse=None):
    global COLL_SCATTER
    if COLL_SCATTER is None:
        rr = random.Random(9); COLL_SCATTER = [Vector((rr.uniform(-14, 14), rr.uniform(-14, 10), 0)) for _ in W['collparts']]
    M = Matrix.Translation(Vector(root)) @ Matrix.Rotation(rz, 4, 'Z')
    n = len(W['collparts'])
    for i, p in enumerate(W['collparts']):
        a = t0+(t1-t0)*i/n*.8; u = sstep(a, a+(t1-t0)*.35, t)
        tg = p['tgt'].copy()
        if walk_t is not None:
            leg = 0 if tg.x < 0 else 1; ph = walk_t*3.2+leg*math.pi
            if tg.z < 4.5: tg.z += max(0, math.sin(ph))*.6*(tg.z/3+.3); tg.y += math.cos(ph)*.5
            else: tg.z += abs(math.sin(walk_t*3.2))*.25
            if abs(tg.x) > 2: tg.y += -math.sin(walk_t*3.2+(0 if tg.x < 0 else math.pi))*.6
        wt = M @ tg
        if collapse is not None:
            c = clamp(collapse); rr = random.Random(i); wt = wt.lerp(Vector((wt.x+rr.uniform(-3, 3), wt.y+rr.uniform(-2, 3), .5)), c)
        st = COLL_SCATTER[i]; pos = st.lerp(wt, u); pos.z += math.sin(u*math.pi)*4
        p['o'].location = pos; p['o'].rotation_euler = (p['rot'][0]*u+(1-u)*i, p['rot'][1], p['rot'][2]+rz*u)
    if t > t1-.2:
        head = W['collparts'][-1]; bpy.context.view_layer.update()
        W['collface'].location = M @ (head['tgt']+Vector((0, -1.1, 1.1))); W['collface'].rotation_euler = (0, 0, rz)
        if collapse is not None and collapse > .1: park(W['collface'])
def coll_head():
    return W['collparts'][-1]['o'].location+Vector((0, 0, 1.0))

# ---------- scenes ----------
def T0(sid): return SCN[sid]['start']
def sc_s0(lt, t):
    s, e, T = S_('s0'); sky('dusk', lamps=True)
    J_ = (0, -14)
    place(J, *J_, math.pi if lt < 6.4 else 0); sweep(J, lt) if lt < 6.4 else None
    if lt > 6.4: J.setface('r'); J.head.rotation_euler.z = 0
    if lt < s('01', 1): cam(lt, [[0, s('01', 1), (14, -40, 18), (10, -34, 14), (0, -6, 2), (0, -8, 2)]]); lens(28)
    elif lt < s('01', 2): look((-3.5, -9.5, 1.0), (-5.5, -6, 1.6), 28); W['cams'][0].rotation_euler.x = 0
    elif lt < 6.3: cam(lt, [[s('01', 2), 6.3, (0, -4, 2.0), (0, -7, 1.9), (0, -14, 1.6), (0, -14, 1.8)]]); lens(50)
    else: fshot(lt, 6.3, T, J, d=2.4, side=0, mm=45, push=.2); FX['g'] = .5 if lt < 6.6 else 0
def sc_s1(lt, t):
    s, e, T = S_('s1'); sky('day')
    go = s('02', 3); gk = sstep(go, go+1.6, lt); gate(gk)
    pp = [(0, -24), (0, -22.6), (0, -17), (1.2, -10), (0.5, -4)]
    if lt < go: place(P, 0, lerp(-27, -23.6, sstep(0, go, lt)), math.pi*0); walk(P, lt, .6, 6) if lt < go-.5 else breathe(P, lt); P.setface('calm')
    else:
        u = clamp((lt-go-1.2)/(T-go-1.2)); q, hd = path(pp, u*.9); place(P, q.x, q.y, hd+math.pi*0 if True else 0); P.root.rotation_euler.z = hd
        if 0 < u < .9: walk(P, lt, .6, 6)
        P.setface('worry' if lt < s('03', 0) else 'calm'); P.head.rotation_euler.z = math.sin(lt*1.3)*.4
    if lt < s('02', 1): look((5, -35, 3), (0, -21, 2.5), 30)
    elif lt < s('02', 3): look((1.2, -26.5, 2.0), (0, -21.4, 2.6), 30)
    elif lt < s('03', 0): look((0, -18.5, 2.2), (0, -24, 1.8), 32)
    elif lt < s('03', 1): bpy.context.view_layer.update(); pl = P.root.location; look((pl.x-2.5, pl.y+4.5, 1.2), (pl.x, pl.y, 1.5), 28)
    else: cam(lt, [[s('03', 1), T, (6, -20, 4), (9, -26, 14), (0, -8, 2), (0, -4, 1)]]); lens(26)
SPOT = (0, -15)
def sc_s2(lt, t):
    s, e, T = S_('s2'); sky('day')
    md = s('05', 0); ch0 = e('06')+.1; stop = T-1.6
    jp = [(0, -15), (0, -11), (2.5, -3.5), (3.5, 2)]
    pp = [(0, -9.5), (2.5, -3.5), (3.5, 2), (2, 8), (0, 12)]
    if lt < md+.4:
        place(J, *SPOT, math.pi+(.0 if lt < md else 0)); sweep(J, lt)
        if lt > md-.1: J.head.rotation_euler.z = math.pi*sstep(md-.1, md+.25, lt); J.setface('r')
    else:
        J.setface('r')
        if lt < ch0: place(J, *SPOT, math.pi); J.head.rotation_euler.z = math.pi if lt < md+.8 else 0; J.root.rotation_euler.z = 0 if lt > md+.8 else math.pi
        else:
            u = clamp((lt-ch0)/(stop-ch0)); q, hd = path(jp, u); place(J, q.x, q.y, hd); J.torso.rotation_euler.x = .35; J.armR.rotation_euler.x = -1.3; J.root.location.z = .15+math.sin(lt*30)*.03
            if lt > stop-.3: place(J, *jp[-1], hd); sweep(J, lt)
    if lt < ch0: place(P, 0, lerp(-6, -9.5, sstep(0, s('04', 1), lt)), math.pi); P.setface('calm' if lt < s('04', 1) else ('worry' if lt < md else 'shock'))
    else:
        u = clamp((lt-ch0)/(T-ch0-.4)); q, hd = path(pp, u); place(P, q.x, q.y, hd); run(P, lt) if u < 1 else breathe(P, lt); P.setface('scared')
    if lt < s('04', 0): look((7, -4, 4), (0, -12, 1.5), 28)
    elif lt < s('04', 2): look((.8, -7, 2.2), (0, -15, 1.5), 40)
    elif lt < s('04', 3): fshot(lt, s('04', 2), s('04', 3), J, d=3.0, side=.5, mm=40) if False else look((2.0, -17.5, 1.8), (0, -15, 1.4), 40)
    elif lt < md-.1: look((-.6, -16.8, .6), (0, -15, .2), 35)
    elif lt < e('05'): look((.4, -12.4, 2.0), (0, -15, 2.0), 55); FX['g'] = .4 if md < lt < md+.2 else 0
    elif lt < ch0: fshot(lt, e('05'), ch0, P, d=2.4, side=.3, mm=45)
    elif lt < ch0+2.2: lead(P, 6, 1.5, 1.4, 26, 1.6); shake(.4, t); FX['red'] = .25
    elif lt < stop: bpy.context.view_layer.update(); jl = J.root.location; look((jl.x+3, jl.y-3, 1.6), (jl.x, jl.y+3, 1.5), 28); shake(.3, t); FX['red'] = .25
    else: look((5, -2, 2.5), (3.5, 2, 1.5), 30)
CR = [(8, -10), (2, -9), (9, -3), (5, -12), (11, -7), (4, -2)]
def sc_s3(lt, t):
    s, e, T = S_('s3'); sky('day'); sun_late = True; W['sun'].energy = 1.8; bpy.data.objects['sun'].rotation_euler = (math.radians(65), math.radians(10), math.radians(300))
    C = W['cams'][2]; ck = clamp((lt-s('07', 1))/1.5)
    C.rotation_euler.z = math.radians(160)+math.sin(lt*.9)*.5 if lt < s('07', 2) else math.radians(160)+math.radians(25)*sstep(s('07', 2), s('07', 2)+.5, lt)
    em = s('07', 3); rs = em+1.4; pts = [(6, -6), (10, -4.5), (14.5, -4.2), (16, -3.5)]
    if lt < rs: place(P, 6, -6, face_to(6, -6, 9.3, -9.3) if lt > s('07', 2) else math.radians(30)); P.setface('calm' if lt < s('07', 2) else ('worry' if lt < em else 'scared')); breathe(P, lt)
    else:
        u = clamp((lt-rs)/2.4); q, hd = path(pts, u)
        z = jumpz(u, .82, 1.0, 0, 1.45, 1.2) if u > .82 else 0
        place(P, q.x, q.y, hd, z); run(P, lt) if u < 1 else (breathe(P, lt), P.__setattr__('_', 0)); P.setface('scared')
        if u >= 1: P.root.rotation_euler.z = face_to(16, -3.5, 10, -6)
    for i, c in enumerate(W['crawl']):
        t0 = em+i*.18; r = sstep(t0, t0+.6, lt)
        if r <= 0: continue
        x, y = CR[i]
        if lt > rs:
            u = clamp((lt-rs-.3-i*.1)/2.6); q, hd = path([(x, y)]+[(16+math.cos(i)*2.2, -3.5+math.sin(i)*2.2)], u); crawler(c, q.x, q.y, hd, lt, 1.6, 1)
        else: crawler(c, x, y, face_to(x, y, 6, -6), lt, 1, r)
        burst(t, T0('s3')+t0, (x, y, 0), 6, 3, 1.0, 2, .6)
    FX['rec'] = 1 if s('07', 2) < lt < em else 0
    if lt < s('07', 1): look((11, -3, 3), (9.3, -9.3, 4), 30)
    elif lt < s('07', 2): look((6.8, -6.2, 3.0), (9.3, -9.3, 4.4), 34)
    elif lt < em: bpy.context.view_layer.update(); cp_ = C.matrix_world.translation; f = C.matrix_world.to_3x3() @ Vector((0, -1, 0)); look(cp_+f*.5+Vector((0, 0, -.1)), (6, -6, 1.2), 32)
    elif lt < rs: look((3, -10, 2.5), (7, -7, .5), 26); shake(.3, t)
    elif lt < rs+1.8: lead(P, 6, 1.2, 1.2, 26, 1.4); shake(.3, t)
    else: look((21, -9, 4), (16, -4, 1.4), 28)
HP = [[(5, -13), (2.5, -10)], [(-5, -11), (-2, -9)], [(6, -16), (3, -13)]]
def sc_s4(lt, t):
    s, e, T = S_('s4'); li = s('08', 2); flick = lambda i: lt > li+i*.25 and not (li+i*.25+.05 < lt < li+i*.25+.14)
    sky('night', flick=flick)
    hu = s('08', 3); rs = hu+1.0
    pp = [(2.2, -8), (3.5, -2.5), (3.5, 4), (1, 8), (0, 12)]
    if lt < rs: place(P, 2.2, -8, math.pi if lt < hu else 0); P.setface('worry' if lt < hu else 'scared'); breathe(P, lt); (scared(P, lt) if lt > hu else None)
    else:
        u = clamp((lt-rs)/3.6); q, hd = path(pp, u); z = jumpz(u, .7, .84, 0, 0, 1.3) if .7 < u < .84 else 0; place(P, q.x, q.y, hd, z); run(P, lt) if u < 1 else breathe(P, lt); P.setface('scared')
    for i, h in enumerate(W['hounds']):
        a, b = HP[i]
        if lt < hu: continue
        if lt < rs:
            k = sstep(hu+i*.15, hu+i*.15+.6, lt); hound(h, lerp(a[0], b[0], k), lerp(a[1], b[1], k), face_to(*a, 2.2, -8), lt, 1, k)
            if k >= 1: h['head'].rotation_euler.x = -.6*math.sin(clamp((lt-hu-.7)/1)*math.pi)
        else:
            u = clamp((lt-rs-.35-i*.2)/3.6); q, hd = path([b]+pp[1:4]+[(i-1, 9.0)], u); hound(h, q.x, q.y, hd, lt, 1.2, 1 if u < 1 else .1)
            if u >= 1 and i == 1: h['root'].rotation_euler.x = .5
    if lt < s('08', 1): look((12, -20, 6), (0, -6, 2), 26)
    elif lt < li: fshot(lt, s('08', 1), li, P, d=2.6, side=.3, mm=40)
    elif lt < hu: look((3.8, -15, 2), (2.6, -4, 3.5), 26)
    elif lt < rs: look((-1, -5, 1.6), (3, -11, .8), 26); FX['red'] = .2
    elif lt < rs+2.0: lead(P, 6, 1.2, 1.2, 26, 1.4); shake(.4, t); FX['red'] = .3
    else: look((-4, 15, 2), (0, 9.5, 1), 28); shake(.2, t)
GZ = (-9, 9)
def sc_s5(lt, t):
    s, e, T = S_('s5'); sky('night', lamps=True)
    px, py = -4, 4; base = [(GZ[0]+math.cos(k)*1.8, GZ[1]+math.sin(k)*1.8) for k in range(5)]
    ph = 0 if lt < s('09', 2)+.8 else (1 if lt < s('09', 3)+.4 else (2 if lt < 7.4 else 3))
    f = [0, .45, .75, .93][ph]
    for i, g in enumerate(W['gnomes']):
        bx, by = base[i]; x, y = lerp(bx, px-.3*(i-2), f), lerp(by, py+1.2+.3*abs(i-2), f)
        if ph == 3: x, y = (px-1.3+.6*i, py+1.6+.15*abs(i-2))
        gnome(g, x, y, face_to(x, y, px, py))
    lookaway = (s('09', 2) < lt < s('09', 2)+.8) or (s('09', 3) < lt < s('09', 3)+.4) or (6.2 < lt < 7.4)
    place(P, px, py, face_to(px, py, *GZ)+(2.6 if lookaway else 0)); P.setface('worry' if ph < 3 else 'shock'); breathe(P, lt)
    if lt > 7.9: u = clamp((lt-7.9)/.9); place(P, px+u*4, py-u*4, face_to(0, 0, 4, -4)); run(P, lt); P.setface('scared')
    if lt < s('09', 1): look((3, 7, 3), (-6, 7, 1.2), 26)
    elif lookaway: fshot(lt, 0, 1, P, d=2.4, side=.3, mm=40, push=0)
    elif ph == 3 and lt < 7.9: look((px+.6, py-.9, 2.0), (px-.4, py+1.6, 1.4), 30); FX['g'] = .3 if 7.4 < lt < 7.55 else 0; shake(.3 if lt < 7.7 else 0, t)
    elif lt < 7.9: bpy.context.view_layer.update(); look((px+1.4, py-1.6, 2.1), (*GZ, .8), 32)
    else: look((px+2.5, py-3.5, 3.5), (px, py+.5, .8), 24)
def sc_s6(lt, t):
    s, e, T = S_('s6'); sky('dusk', lamps=True)
    tv = W['tvroot']; tl_ = tv.location; f = Vector((math.sin(tv.rotation_euler.z)*-1, -math.cos(tv.rotation_euler.z), 0))
    f = tv.matrix_world.to_3x3() @ Vector((0, -1, 0)); f.z = 0; f.normalize()
    pos = Vector(tl_)+f*2.2
    if lt < s('10', 2)-.3: u = sstep(0, s('10', 1)+1, lt); q = Vector(tl_)+f*lerp(7, 2.2, u); place(P, q.x, q.y, face_to(q.x, q.y, tl_.x, tl_.y)); walk(P, lt, .6*(1-u), 6) if u < 1 else breathe(P, lt)
    else: place(P, pos.x, pos.y, face_to(pos.x, pos.y, tl_.x, tl_.y)); P.legL.rotation_euler.x = P.legR.rotation_euler.x = -.8; P.root.location.z = -.2; P.torso.rotation_euler.x = .25
    P.setface('calm' if lt < s('10', 2) else 'worry')
    if lt > e('11')-.6: P.root.rotation_euler.z += math.pi*sstep(e('11')-.6, e('11'), lt); P.setface('shock')
    if lt > s('10', 2): W['tvplane'].active_material = W['tvscr']['owner']
    FX['g'] = .3 if abs(lt-s('10', 2)) < .15 else 0
    sh = (Vector(tl_)-f*6)
    rr = random.Random(int(lt*8))
    if lt < s('10', 1): look(Vector(tl_)+f*9+Vector((1.5, 0, 2.5)), (tl_.x, tl_.y, 1.0), 30)
    elif lt < s('10', 2): r_ = Vector((-f.y, f.x, 0)); look(Vector(tl_)+f*3.4+r_*1.8+Vector((0, 0, 1.6)), (tl_.x, tl_.y, .9), 32)
    elif lt < s('11', 1): look(Vector(tl_)+f*1.15+Vector((0, 0, 1.05)), (tl_.x, tl_.y, 1.02), 40)
    elif lt < s('11', 2): look(Vector(tl_)+f*4.5+Vector((1.6, 0, 1.4)), (tl_.x, tl_.y, .9), 30)
    else: r_ = Vector((-f.y, f.x, 0)); look(Vector(tl_)+f*4.2+r_*3.2+Vector((0, 0, 1.5)), Vector(tl_)+f*2.2+Vector((0, 0, 1.2)), 30)
    if lt > s('11', 2):  # junk twitching behind
        for i, pr in enumerate(W['props'][:12]): pass
CPOS = (5, 8)
CPATH = [(5, 8), (4.2, -2.5), (0.5, -6)]
def sc_s7(lt, t):
    s, e, T = S_('s7'); sky('red', lamps=True)
    a0, a1 = s('12', 1)+.2, s('12', 3)
    chase0 = e('12')+.3
    if lt < chase0: coll_assemble(lt, a0, a1, (*CPOS, 0), math.pi)
    else:
        u = clamp((lt-chase0)/(T-chase0+S_('s8')[2]))
        q, hd = path(CPATH, u); coll_assemble(lt, a0, a1, (q.x, q.y, 0), hd, walk_t=lt)
    gate(1-sstep(s('13', 0)-.3, T+S_('s8')[2]-1.6, lt))
    if lt < chase0: place(P, 2.6, -3.5, 0 if lt < s('12', 1) else face_to(2.6, -3.5, *CPOS)); P.setface('worry' if lt < s('12', 3) else 'shock'); breathe(P, lt); P.head.rotation_euler.x = -.4 if lt > a0 else 0
    else:
        u = clamp((lt-chase0)/(T-chase0)); q, hd = path([(2.6, -3.5), (1, -8), (0, -11)], u); place(P, q.x, q.y, hd); run(P, lt); P.setface('scared')
    if lt < s('12', 1): look((6, -10, 3), (0, 0, 2.5), 26)
    elif lt < a1: look((-6, -9, 3), (4, 6, 4), 24); shake(.2, t)
    elif lt < chase0: hd = coll_head(); look((hd.x+1.5, hd.y-6, hd.z-1.5), hd, 32); FX['red'] = .3; FX['g'] = .3 if abs(lt-a1-.4) < .15 else 0
    elif lt < s('13', 0): lead(P, 6, 1.5, 1.6, 24, 2.5); shake(.5, t); FX['red'] = .35
    else: look((1.8, -28.5, 2.4), (0, -17, 1.8), 24); FX['red'] = .25
def sc_s8(lt, t):
    s, e, T = S_('s8'); sky('red', lamps=True); s7T = S_('s7')[2]
    lt7 = lt+s7T; a0 = S_('s7')[0]('12', 1)+.2; a1 = S_('s7')[0]('12', 3); chase0 = S_('s7')[1]('12')+.3
    gk = 1-sstep(S_('s7')[0]('13', 0)-.3, s7T+T-1.6, lt7); slam = s('14', 4)+.35
    gate(gk if lt < slam else 0)
    u = clamp((lt7-chase0)/(s7T-chase0+T)); y = lerp(CPOS[1], -6, u) if lt < slam else lerp(-6, -19.6, sstep(slam-1.8, slam, lt)) if False else lerp(CPOS[1], -6, u)
    yc = lerp(-6, -19.2, sstep(0, slam, lt))
    col = sstep(slam+.1, slam+1.2, lt)
    coll_assemble(lt7, a0, a1, (lerp(.5, 0, sstep(0, slam, lt)), yc, 0), math.pi, walk_t=lt7, collapse=col if col > 0 else None)
    py = lerp(-11, -24.5, sstep(0, slam+.2, lt)); place(P, 0, py, 0); run(P, lt) if lt < slam+.2 else breathe(P, lt); P.setface('scared' if lt < slam+.4 else 'shock')
    if s('14', 4)-.3 < lt < slam+.15: P.torso.rotation_euler.x = .9; P.root.location.z = .3
    FX['flash'] = max(0, 1-abs(lt-slam-.1)/.35)*.6
    if lt < s('14', 1): look((0, -24, 1.4), (0, -14, 2.5), 26); shake(.4, t); FX['red'] = .3
    elif lt < s('14', 2): look((2.6, py-1.8, 1.6), (0, py, 1.3), 28); shake(.4, t)
    elif lt < s('14', 3): bpy.context.view_layer.update(); hd = coll_head(); look((3, py-3, 2.5), hd, 26); shake(.5, t)
    elif lt < slam+.6: look((2.2, -23.5, 1.0), (0, -21.4, 1.5), 26); shake(.6 if lt > slam else .3, t)
    else: look((0, -27, 2.0), (0, -20, 3), 30); shake(.4, t)
def sc_s9(lt, t):
    s, e, T = S_('s9'); sky('sunrise'); gate(0)
    coll_assemble(100, 0, 1, (0, -19.2, 0), math.pi, collapse=1.0)
    place(P, 0, -24.5, math.pi if lt < s('15', 1) else 0); P.setface('happy' if lt < s('15', 2) else ('calm' if lt < s('16', 0) else 'shock')); breathe(P, lt)
    jr = s('16', 0)+.6
    if lt > jr: place(J, .4, -20.2, 0); J.setface('j' if (lt*3) % 1 > .12 else 'r'); J.armR.rotation_euler.y = -2.5+math.sin(lt*6)*.35
    if lt < s('15', 1): fshot(lt, 0, s('15', 1), P, d=3.0, side=.4, mm=40)
    elif lt < s('15', 2): look((5, -30, 4), (0, -21, 2.5), 26)
    elif lt < s('16', 0): look((1.2, -26.8, 1.9), (0, -24.5, 1.8), 40)
    elif lt < s('16', 1): look((.3, -23.0, 1.9), (.4, -20.2, 2.0), 45)
    else: cam(lt, [[s('16', 1), T, (2, -27.5, 2.2), (4, -32, 4.5), (0, -21.5, 2), (0, -20, 3)]]); lens(30)
SCF = {f's{i}': globals()[f'sc_s{i}'] for i in range(10)}
