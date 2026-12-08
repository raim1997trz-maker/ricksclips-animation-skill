"""CINEMATOGRAPHER - turns the planner's stations into designed shots, inside the dressed world.

Called by tools/autofilm.py after build_film() (stations exist) and before write_sets() / repair() (so film_plan's 41 gates
still measure and repair the result):

    import cinematographer as CG
    log = CG.direct(film, all_places, words_fps=30)

What it does, per take (stations sorted by time), with only geometric changes the shot classifier can verify afterwards:
  1. churn      a station that re-frames the SAME subject less than MIN_HOLD s after the previous one is dropped; the
                previous composition holds and the move flows on (target: compositions of 2-4 s, rests ~3 per 10 s)
  2. aerial     an outdoor place opening (P) is lifted to a 6-8 m aerial establishing view and the next station cranes down
                to the cast in one long move (3+ s); indoors the opening goes high in the corner (high-angle establishing)
  3. angles     whole-body and medium stations on the same subject cycle eye level -> low angle (pitch > 15 deg, power
                characters first) -> high angle (pitch < -18 deg)
  4. OTS        one medium per two-hander take is shot over the other character's shoulder (shot = "OTS")
  5. POV        an object insert near a character becomes that character's point of view (shot = "POV")
  6. thirds     single-character frames put the face on a third (screen x 0.33 / 0.67, the side away from the set
                centre), so the place shares the frame
  7. repeats    two stations in the same set with the same framing, within 0.6 m and 12 deg, are orbited apart
  8. lens path  foreground props standing between the lens and the subject are pushed out of the line of sight
Every change is logged (returned and written to production/camera_log.md by voice_to_episode.py).
"""
import math
import os

MIN_HOLD = 1.7
ROOM_BOX = {"carriage": {"x": (-0.95, 0.95), "z": 2.15, "y0": -4.6, "push": 0.6}, "engine": {"x": (-3.0, 3.0), "z": 5.6, "y0": -4.6},
            "telegraph": {"x": (-5.0, 5.0), "z": 3.6, "y0": None},
            "deck": {"x": (-3.0, 3.0), "z": 6.0, "y0": None, "push": 0.35}}   # between the wing-turret houses (x -3.6 / +3.6)
OUTDOOR = ("street", "field", "station", "market", "hospital", "graveyard", "village", "airfield", "battlefield", "camp", "snowfield", "deck", "harbour", "anchorage", "gravelpit", "sussex", "nhm", "yard", "meadow", "underwater", "kebab", "runway", "beach", "jurassic", "iceland", "antarctica", "entrance", "flowers", "uvflower", "bloomfield", "breakfast", "fruit", "picnic")
POWER = ("king", "boss", "dad", "chad", "general", "emperor", "queen", "captain", "guard")


def _t(at, fps):
    if isinstance(at, dict):
        return at.get("s", 0.0)
    return (at or 0) / fps


def _fov_v(lens):
    return 2 * math.degrees(math.atan(18.0 / lens))


def _hd(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])


def pos_at(film, who, t, fps):
    best = None
    for a in film.get("acts", []):
        if a.get("who") == who and _t(a.get("at", 0), fps) <= t + 1e-6 and a.get("pos") is not None:
            best = a
    return best


def _power(entry):
    nc = (entry or {}).get("new_character") or {}
    txt = " ".join(str(x) for x in (nc.get("label", ""), nc.get("outfit", ""), nc.get("form", ""), entry.get("puppet", "")))
    return any(w in txt.lower() for w in POWER)


def _set_pitch(s, deg):
    """keep the aim, move the camera up/down on its own vertical so the view pitch is `deg` (+ = looking up)"""
    h = _hd(s["pos"], s["aim"])
    z = s["aim"][2] - math.tan(math.radians(deg)) * h
    if z < 0.32:                                   # too low for the floor: step back until the pitch fits at 0.32 m
        need = (s["aim"][2] - 0.32) / math.tan(math.radians(deg))
        k = need / max(h, 1e-6)
        s["pos"][0] = s["aim"][0] + (s["pos"][0] - s["aim"][0]) * k
        s["pos"][1] = s["aim"][1] + (s["pos"][1] - s["aim"][1]) * k
        z = 0.32
    s["pos"][2] = round(z, 3)
    s["pos"] = [round(v, 3) for v in s["pos"]]


def _thirds(s, side):
    """shift the aim sideways so the subject (at the old aim) sits on a third: side -1 = subject on the left third"""
    s["_subj"] = list(s["aim"])
    fwd = [s["aim"][i] - s["pos"][i] for i in range(3)]
    d = math.sqrt(sum(v * v for v in fwd)) or 1e-6
    right = [fwd[1] / math.hypot(fwd[0], fwd[1]), -fwd[0] / math.hypot(fwd[0], fwd[1]), 0.0]
    th = math.tan(math.radians(_fov_v(s.get("lens", 24))) / 2) * (540 / 960)
    off = -side * d * th * 0.30                    # 0.30 of the half-width ~ the third line (face never cut)
    s["aim"] = [round(s["aim"][0] + right[0] * off, 3), round(s["aim"][1] + right[1] * off, 3), s["aim"][2]]


def _orbit(s, deg):
    """orbit round the SUBJECT (the aim before the thirds shift), carrying the shifted aim along, so the subject stays on its third"""
    c0 = s.get("_subj", s["aim"]); p, a = s["pos"], s["aim"]
    c, si = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    rot = lambda q: [round(c0[0] + (q[0] - c0[0]) * c - (q[1] - c0[1]) * si, 3), round(c0[1] + (q[0] - c0[0]) * si + (q[1] - c0[1]) * c, 3), q[2]]
    s["pos"], s["aim"] = rot(p), rot(a)


def _screen_x(s, q):
    """where the point q lands across the frame (0 left .. 1 right) from station s, or None behind the lens"""
    f = [s["aim"][i] - s["pos"][i] for i in range(3)]; n = math.sqrt(sum(v * v for v in f)) or 1e-6; f = [v / n for v in f]
    r = [f[1], -f[0], 0.0]; rn = math.hypot(r[0], r[1]) or 1e-6; r = [r[0] / rn, r[1] / rn, 0]
    d = [q[i] - s["pos"][i] for i in range(3)]; z = sum(d[i] * f[i] for i in range(3))
    if z <= 0.05:
        return None
    th = math.tan(math.radians(_fov_v(s.get("lens", 24))) / 2) * (540 / 960)
    return 0.5 + sum(d[i] * r[i] for i in range(3)) / (z * th) / 2


def direct(film, all_places, fps=30):
    log = []
    cast = film.get("cast", {})
    H = {k: v.get("height", 1.7) for k, v in cast.items()}
    kind_of = {p["name"]: p["kind"] for p in all_places}
    place_of = {p["name"]: p for p in all_places}
    takes = film.get("takes", [])
    starts = []
    for t in takes:
        ts = [_t(s["at"], fps) for s in t["stations"] if isinstance(s.get("at"), dict)]
        starts.append(min(ts) - 1.0 if ts else 0.0)
    n_ots = n_pov = 0
    # cut budget: a POV / OTS costs up to two hard cuts (in and back out); stay under 2.2 cuts per 10 s (film_plan gate 2.3)
    dur = film.get("end", 60 * fps) / fps
    specials = max(0, (int(2.2 * dur / 10) - (len(takes) - 1)) // 2)
    for ti, tk in enumerate(takes):
        st = tk["stations"]
        st.sort(key=lambda s: _t(s["at"], fps) if isinstance(s.get("at"), dict) else -1)
        kind = kind_of.get(tk["place"], "")
        out = kind in OUTDOOR
        # ---- 1. churn: drop a re-frame of the same subject that comes too soon
        keep = [st[0]] if st else []
        for k in range(1, len(st)):
            s, prev = st[k], keep[-1]
            nxt = st[k + 1] if k + 1 < len(st) else None
            t0 = _t(s["at"], fps)
            tp = _t(prev["at"], fps) if isinstance(prev.get("at"), dict) else starts[ti]
            tn = _t(nxt["at"], fps) if nxt else (starts[ti + 1] + 1.0 if ti + 1 < len(takes) else t0 + 3)
            same = s.get("subject") == prev.get("subject") and s.get("framing") not in ("O", "P") and prev.get("framing") not in ("O", "P")
            short = s.get("framing") not in ("O", "P") and tn - t0 < 1.1      # a flash composition of any subject: let the last one hold
            vivid_split = os.environ.get("FILM_LOOK") == "vivid" and same and tn - tp < 3.4 * float(os.environ.get("FILM_PACE", "1"))   # vivid: a line under ~3.4 s on one figure is one moving shot, not wide-then-medium
            if (same and (t0 - tp < MIN_HOLD or tn - t0 < MIN_HOLD * 0.8) and len(st) > 2) or (short and len(keep) >= 1 and k == len(st) - 1) or vivid_split:
                log.append("%s: dropped a %s re-frame of %s at %.2f s (%.2f s after the last, %.2f s before the next)" % (tk["id"], s.get("framing"), s.get("subject"), t0, t0 - tp, tn - t0))
                continue
            keep.append(s)
        tk["stations"] = st = keep
        # ---- 1a. FILM_PACE > 1 (calm): give the eye time. A short line is ONE picture (no place frame then a figure),
        # and a sign insert holds long enough to read (>= 2.2 s) before the camera goes to the figure.
        if float(os.environ.get("FILM_PACE", "1")) > 1 and len(st) >= 2:
            t_end = starts[ti + 1] + 1.0 if ti + 1 < len(takes) else dur
            t_beg = _t(st[0]["at"], fps) if isinstance(st[0].get("at"), dict) else starts[ti]
            if st[0].get("framing") == "P" and t_end - t_beg < 4.4 and st[1].get("subject") in cast:
                at0 = st[0].get("at"); st = st[1:]; st[0] = dict(st[0], at=at0); st[0].pop("travel", None)
                log.append("%s: calm - one picture for a %.1f s line (dropped the place frame)" % (tk["id"], t_end - t_beg))
            elif st[0].get("framing") == "O" and isinstance(st[1].get("at"), dict) and _t(st[1]["at"], fps) - t_beg < 2.2 and t_end - t_beg >= 4.0:
                st[1] = dict(st[1], at={"s": round(t_beg + 2.2, 2)})
                log.append("%s: calm - sign held 2.2 s" % tk["id"])
            tk["stations"] = st
        # ---- 1b. FILM_LOOK=vivid (competitor study): the camera is always going somewhere. A take left with one parked
        # station opens wider and pushes in fast (one in three pulls out instead), so every place change lands on a move.
        if os.environ.get("FILM_LOOK") == "vivid" and len(st) == 1 and isinstance(st[0].get("at"), dict):
            s0 = st[0]; t0 = _t(s0["at"], fps)
            tn = starts[ti + 1] + 1.0 if ti + 1 < len(takes) else t0 + 3
            if tn - t0 >= 1.2:
                pos, aim = s0["pos"], s0["aim"]; v = [pos[i] - aim[i] for i in range(3)]
                P_ = s0.get("framing") == "P"
                push_in = ti % 3 != 2 or s0.get("framing") == "O"
                O_ = s0.get("framing") == "O"     # an object / sign insert: a straight push onto it (no orbit: the text stays square to the lens)
                k_, up_, ang = (2.15, .1, 0) if O_ else (1.15, .25, 36) if P_ else (1.6, .4, 44) if out else (1.2, 0.0, 34)
                ang *= min(1.0, 6.0 / max(1e-3, (v[0] ** 2 + v[1] ** 2) ** .5))   # a far place frame (a facade, an iceberg) sweeps the same screen distance with a smaller angle   # orbit + dolly: the picture sweeps, the camera stays in the room
                import math as _m
                a = _m.radians(ang if ti % 2 else -ang); ca, sa = _m.cos(a), _m.sin(a)
                vx, vy = v[0] * ca - v[1] * sa, v[0] * sa + v[1] * ca
                far = dict(s0, pos=[round(aim[0] + vx * k_, 3), round(aim[1] + vy * k_, 3), round(pos[2] + up_, 3)], hold=0.12)
                far.pop("travel", None)
                pace = float(os.environ.get("FILM_PACE", "1"))   # >1 = calmer: the same move over more time (viewers asked for time to look)
                t1 = round(t0 + min(0.5 * pace, (tn - t0) * 0.25), 2)
                if push_in:
                    tv_ = (1.1 if P_ else 0.62) * pace
                    st = [far, dict(s0, at={"s": t1}, travel=tv_, hold=round(max(.4, tn - t1 - tv_ - .1), 2))]
                else:
                    tv_ = (1.15 if P_ else 0.7) * pace
                    st = [dict(s0, hold=0.12), dict(far, at={"s": t1}, travel=tv_, hold=round(max(.4, tn - t1 - tv_ - .1), 2))]
                st[0].pop("travel", None); tk["stations"] = st
                log.append("%s: vivid %s on the single station at %.2f s" % (tk["id"], "push-in" if push_in else "pull-out", t0))
        # ---- 2. aerial / high establishing
        for k, s in enumerate(st):
            if s.get("framing") != "P":
                continue
            h = _hd(s["pos"], s["aim"]) or 1.0
            nxt_t = _t(st[k + 1]["at"], fps) if k + 1 < len(st) and isinstance(st[k + 1].get("at"), dict) else None
            gap = (nxt_t - (_t(s["at"], fps) if isinstance(s.get("at"), dict) else starts[ti])) if nxt_t is not None else 0
            if out and gap >= 2.4:
                s["pos"] = [round(s["aim"][0] + (s["pos"][0] - s["aim"][0]) * 1.4, 3), round(s["aim"][1] + (s["pos"][1] - s["aim"][1]) * 1.4 - 1.0, 3), 4.6]
                s["aim"] = [s["aim"][0], s["aim"][1] + 0.4, 1.0]
                s["lens"] = 20; s["hold"] = min(s.get("hold", .35), .35)
                st[k + 1]["travel"] = round(gap - 0.35, 2)
                log.append("%s: aerial establishing over the %s (camera at 4.6 m), crane down to %s over %.1f s" % (tk["id"], kind, st[k + 1].get("subject"), st[k + 1]["travel"]))
            elif out:
                s["pos"][2] = round(max(s["pos"][2], 3.2), 3)
                dx, dy = s["pos"][0] - s["aim"][0], s["pos"][1] - s["aim"][1]
                dl = max((dx * dx + dy * dy) ** .5, 1e-6)
                s["pos"][0] = round(s["pos"][0] + dx / dl * 1.8, 3); s["pos"][1] = round(s["pos"][1] + dy / dl * 1.8, 3)   # step back: near heads sit at a shallower angle, above the band
                s["aim"] = [s["aim"][0], round(s["aim"][1] + 3.0, 3), round(min(s["aim"][2], 0.7), 3)]   # look down past the crowd into the set: heads rise above the caption band
                if kind == "anchorage":          # open water: looking down shows only sea; hold the horizon so the battleship fills the frame
                    s["aim"][2] = 1.4
                log.append("%s: high establishing over the %s (camera at 3.2 m; %.1f s too short for a crane)" % (tk["id"], kind, gap))
            else:
                s["pos"][2] = round(min(3.0, max(s["pos"][2], 2.6)), 3)
                log.append("%s: high corner establishing in the %s (camera at %.1f m)" % (tk["id"], kind, s["pos"][2]))
        # ---- 3-6. per-subject angle cycle, OTS, POV, thirds
        cyc = {}
        for k, s in enumerate(st):
            sub, fr = s.get("subject"), s.get("framing")
            t0 = _t(s["at"], fps) if isinstance(s.get("at"), dict) else starts[ti] + 0.5
            if fr == "O" and n_pov < 3 and k > 0 and n_pov + n_ots < specials:
                obj = s["aim"]
                near = [(w, pos_at(film, w, t0, fps)) for w in cast]
                near = [(w, a) for w, a in near if a and a.get("visible", True) and _hd(a["pos"], obj) < 2.2 and obj[1] > a["pos"][1] + 0.15]   # looking INTO the set, never back at the open side
                if near and k > 0:
                    w, a = min(near, key=lambda x: _hd(x[1]["pos"], obj))
                    eye = [a["pos"][0], a["pos"][1], H.get(w, 1.7) * 0.92]
                    d = [obj[0] - eye[0], obj[1] - eye[1]]; L = math.hypot(*d) or 1
                    s["pos"] = [round(eye[0] + d[0] / L * 0.3, 3), round(eye[1] + d[1] / L * 0.3, 3), round(eye[2], 3)]
                    s["lens"] = max(s.get("lens", 30), 35); s["shot"] = "POV"; n_pov += 1
                    log.append("%s: %s insert as %s's point of view" % (tk["id"], sub, w))
                continue
            if sub not in cast or fr not in ("W", "M", "C"):
                continue
            n = cyc.get(sub, 0); cyc[sub] = n + 1
            others = [w for w in cast if w != sub and w in (s.get("shows") or [])]
            ap = pos_at(film, sub, t0, fps)
            if fr == "M" and others and k > 0 and ap and not any(x.get("shot") == "OTS" for x in st) and n_pov + n_ots < specials:
                b = pos_at(film, others[0], t0, fps)
                if b and b.get("visible", True) and _hd(ap["pos"], b["pos"]) > 0.6 and ap["pos"][1] - b["pos"][1] > 0.35 * _hd(ap["pos"], b["pos"]):   # B nearer the lens: we look into the set
                    A, B = ap["pos"], b["pos"]
                    d = [B[0] - A[0], B[1] - A[1]]; L = math.hypot(*d)
                    u = [d[0] / L, d[1] / L]; pp = [-u[1], u[0]]
                    sgn = 1 if (pp[1] < 0) else -1          # the shoulder on the camera's side of the line (lower y)
                    s["pos"] = [round(B[0] + u[0] * 0.75 + pp[0] * 0.38 * sgn, 3), round(B[1] + u[1] * 0.75 + pp[1] * 0.38 * sgn, 3), round(H.get(others[0], 1.7) * 0.88, 3)]
                    s["aim"] = [round(A[0], 3), round(A[1], 3), round(H.get(sub, 1.7) * 0.8, 3)]
                    s["lens"] = 30; s["shot"] = "OTS"; n_ots += 1
                    log.append("%s: %s over %s's shoulder (OTS)" % (tk["id"], sub, others[0]))
                    continue
            want = None
            if fr in ("W", "M"):
                order = ["low", "eye", "high"] if _power(cast.get(sub, {})) else ["eye", "low", "high"]
                want = order[n % 3]
            if want == "low" and place_of.get(tk.get("place"), {}).get("_crowd"):
                want = "eye"                       # a low angle drops the heads of a crowd behind the cast into the caption band
            if want == "eye" and place_of.get(tk.get("place"), {}).get("_crowd") and s["pos"][2] < 1.0:
                s["pos"][2] = 1.05                 # over a crowd an eye-level camera stands at least at chest height
            if want == "low":
                _set_pitch(s, 19 if fr != "W" else 16); log.append("%s: low angle on %s (%s)" % (tk["id"], sub, fr))
            elif want == "high":
                s["pos"][2] = round(min(3.1 if not out else 4.0, s["aim"][2] + math.tan(math.radians(22)) * max(_hd(s["pos"], s["aim"]), 1.2)), 3)
                log.append("%s: high angle on %s (%s)" % (tk["id"], sub, fr))
            if len([w for w in cast if w in (s.get("shows") or [])]) <= 1 and ap:
                side = -1 if ap["pos"][0] < 0 else 1
                _thirds(s, side)
        # ---- 8. foreground props out of the line of sight
        lay = place_of.get(tk["place"], {}).get("layout", {})
        for s in st:
            for f in lay.get("furniture", []):
                if f.get("zone") != "FG" or "at" not in f:
                    continue
                P, A, X = s["pos"], s["aim"], f["at"]
                dx, dy = A[0] - P[0], A[1] - P[1]; L2 = dx * dx + dy * dy or 1e-6
                u = ((X[0] - P[0]) * dx + (X[1] - P[1]) * dy) / L2
                if 0.0 < u < 1.0:
                    qx, qy = P[0] + u * dx, P[1] + u * dy
                    if math.hypot(X[0] - qx, X[1] - qy) < 0.55:
                        sgn = 1 if X[0] >= qx else -1
                        old = list(X)
                        for g in lay.get("furniture", []):     # what stands on it moves with it (a candle on the table)
                            if g is not f and "at" in g and abs(g["at"][1] - old[1]) < 0.05 and abs(g["at"][0] - old[0]) < 0.5 and (g.get("z") or 0) > 0.1:
                                g["at"] = [round(g["at"][0] + sgn * 0.9, 2), g["at"][1]]
                        f["at"] = [round(X[0] + sgn * 0.9, 2), X[1]]
                        log.append("%s: moved FG %s out of the lens path to x=%.2f" % (tk["id"], f["kind"], f["at"][0]))
    # ---- 6b. a point of view or an over-the-shoulder is a CUT, not a move: the take is split there (same place, new take)
    new = []
    for tk in takes:
        st, cur = tk["stations"], None
        cur = dict(tk, stations=[])
        for k, s in enumerate(st):
            if k > 0 and s.get("shot") in ("POV", "OTS") and isinstance(s.get("at"), dict):
                new.append(cur); cur = dict(tk, id="%s%s" % (tk["id"], "pov" if s["shot"] == "POV" else "ots"), stations=[])
                s.pop("travel", None)
                log.append("%s: hard cut into the %s at %.2f s" % (tk["id"], s["shot"], s["at"]["s"]))
            elif cur["stations"] and cur["stations"][0].get("shot") in ("POV", "OTS") and len(cur["stations"]) >= 1 and isinstance(s.get("at"), dict):
                new.append(cur); cur = dict(tk, id=tk["id"] + "r%d" % k, stations=[])   # and a cut back out of it
                s.pop("travel", None)
            cur["stations"].append(s)
        new.append(cur)
    film["takes"][:] = takes = new
    # ---- 7. repeated compositions (same set, same framing)
    flat = [(tk, s) for tk in takes for s in tk["stations"]]
    for i in range(len(flat)):
        for j in range(i + 1, len(flat)):
            (ta, a), (tb, b) = flat[i], flat[j]
            if ta["place"] != tb["place"] and film["places"][ta["place"]].get("set") != film["places"][tb["place"]].get("set"):
                continue
            if a.get("framing") != b.get("framing") or a.get("shot") or b.get("shot"):
                continue
            ya = math.degrees(math.atan2(a["aim"][1] - a["pos"][1], a["aim"][0] - a["pos"][0]))
            yb = math.degrees(math.atan2(b["aim"][1] - b["pos"][1], b["aim"][0] - b["pos"][0]))
            if math.dist(a["pos"], b["pos"]) < 0.6 and abs(((ya - yb + 180) % 360) - 180) < 12:
                _orbit(b, 28 if (j % 2) else -28)
                log.append("%s: orbited a %s station 28 deg away from a repeat of %s" % (tb["id"], b.get("framing"), ta["id"]))
    # ---- 8b. tight interiors built by era1910.js: the lens stays inside the walls and under the ceiling (x range, z max)
    kind_by_place = {tk["place"]: kind_of.get(tk["place"], "") for tk in takes}
    for tk in takes:
        box = ROOM_BOX.get(kind_by_place.get(tk["place"], ""))
        if not box:
            continue
        for s in tk["stations"]:
            p0 = list(s["pos"])
            s["pos"][0] = round(min(box["x"][1], max(box["x"][0], s["pos"][0])), 3)
            s["pos"][2] = round(min(box["z"], s["pos"][2]), 3)
            if box.get("y0") is not None:
                s["pos"][1] = round(max(box["y0"], s["pos"][1]), 3)
            if box.get("push"):
                s["drift"] = [0.0, box["push"], 0.0]     # the rest moves down the room, never sideways through a wall
            if p0 != s["pos"]:
                log.append("%s: camera kept inside the %s (%s -> %s)" % (tk["id"], kind_by_place[tk["place"]], p0, s["pos"]))
    # ---- 9. safety: every character subject still inside the frame (0.18-0.82 across), else the thirds shift is halved / undone
    for tk in takes:
        for s in tk["stations"]:
            q = s.get("_subj")
            if not q:
                continue
            for _ in range(2):
                x = _screen_x(s, q)
                if x is not None and 0.18 <= x <= 0.82:
                    break
                s["aim"] = [round((s["aim"][i] + q[i]) / 2, 3) for i in range(2)] + [s["aim"][2]]
            else:
                x = _screen_x(s, q)
                if x is None or not 0.18 <= x <= 0.82:
                    s["aim"] = [q[0], q[1], s["aim"][2]]
                    log.append("%s: thirds undone on %s (subject would leave the frame)" % (tk["id"], s.get("subject")))
    # ---- 10. nobody half-cut by the frame edge: a visible character between -0.25 and 0.1 (or 0.9 and 1.25) across is brought in
    for tk in takes:
        for k, s in enumerate(tk["stations"]):
            if s.get("framing") not in ("P", "W") or s.get("shot"):
                continue
            t0 = _t(s["at"], fps) if isinstance(s.get("at"), dict) else starts[min(len(starts) - 1, 0)] + 0.3
            subj = s.get("_subj") or s["aim"]
            for w in cast:
                a = pos_at(film, w, t0, fps)
                if not a or not a.get("visible", True):
                    continue
                head = [a["pos"][0], a["pos"][1], H.get(w, 1.7) * 0.8]
                x = _screen_x(s, head)
                if x is None or not (-0.25 < x < 0.1 or 0.9 < x < 1.25):
                    continue
                for step in range(1, 9):                  # pan toward them in small steps while the subject stays framed
                    s2 = dict(s, aim=[s["aim"][0] + (head[0] - s["aim"][0]) * 0.08 * step, s["aim"][1] + (head[1] - s["aim"][1]) * 0.08 * step, s["aim"][2]])
                    x2, xs = _screen_x(s2, head), _screen_x(s2, subj)
                    if x2 is not None and 0.12 <= x2 <= 0.88 and xs is not None and 0.1 <= xs <= 0.9:
                        s["aim"] = [round(v, 3) for v in s2["aim"]]
                        log.append("%s: panned to bring %s in from the frame edge (%.2f -> %.2f)" % (tk["id"], w, x, x2))
                        break
    for tk in takes:
        for s in tk["stations"]:
            s.pop("_subj", None)
    return log


REACT = {"k:standard": "k:smirk", "k:scared": "k:confused", "k:confused": "k:standard", "k:smirk": "k:standard", "k:angry": "k:confused",
         "k:happy": "k:smirk", "k:sad": "k:standard"}


def keep_alive(film, fps=30, longest=2.6):
    """no frozen characters: a visible cast member whose acts leave a gap longer than `longest` s gets a reaction (face and
    look change) in the middle of it - they listen, think, react to the place. Returns the log."""
    log = []
    for who in film.get("cast", {}):
        acts = sorted([a for a in film.get("acts", []) if a.get("who") == who], key=lambda a: _t(a.get("at", 0), fps))
        vis, face, add = False, "k:standard", []
        for a, b in zip(acts, acts[1:] + [None]):
            vis = a.get("visible", vis); face = a.get("face", face)
            t0 = _t(a.get("at", 0), fps); t1 = _t(b.get("at", 0), fps) if b else film.get("end", t0 * fps) / fps
            if vis and t1 - t0 > longest:
                k = 1
                while t0 + k * longest * 0.75 < t1 - 0.6:
                    face = REACT.get(face, "k:standard")
                    add.append({"who": who, "at": {"s": round(t0 + k * longest * 0.75, 3)}, "face": face, "look": "cam"})
                    log.append("%s reacts (%s) at %.2f s inside a %.1f s still stretch" % (who, face, t0 + k * longest * 0.75, t1 - t0))
                    k += 1
        film["acts"].extend(add)
    return log
