#!/usr/bin/env python3
"""Register a new story-specific location kind in every pipeline module (2026-12: every video gets its own places).

    python3 tools/new_kind.py KIND --indoor|--outdoor --size W D --stage-y 1.2 --feature NAME X Y Z
        [--light interior,lab,interior] [--words "museum gallery,gallery"] [--design "src|#fill|.4|#rim|.85|near|far|#fog"]
        [--key-dir x,y,z] [--ambient dust|birds] [--builtin 30]

The set itself is written as L.<KIND> in templates/threejs_film/sets/era1910.js (or another set module that
build1910 dispatches to). Idempotent: a kind already registered in a file is left alone there.
"""
import argparse, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)


def edit(path, fn):
    s = open(path).read(); n = fn(s)
    if n != s: open(path, "w").write(n); print("  patched", os.path.relpath(path, ROOT))


def add_to_tuple(s, name, kind):
    m = re.search(r"(%s = \()(.*?)(\))" % re.escape(name), s, re.S)
    if not m or ('"%s"' % kind) in m.group(2): return s
    return s[:m.end(2)] + ', "%s"' % kind + s[m.end(2):]


def add_to_dict(s, name, kind, val):
    m = re.search(r"%s = \{" % re.escape(name), s)
    if not m: return s
    if re.search(r'"%s":' % kind, s[m.end():m.end() + 4000].split("\n}")[0]): return s
    return s[:m.end()] + '"%s": %s, ' % (kind, val) + s[m.end():]


def main():
    a = argparse.ArgumentParser(); a.add_argument("kind"); g = a.add_mutually_exclusive_group(required=True)
    g.add_argument("--indoor", action="store_true"); g.add_argument("--outdoor", action="store_true")
    a.add_argument("--size", nargs=2, type=float, default=[10, 8]); a.add_argument("--stage-y", type=float, default=1.2)
    a.add_argument("--feature", nargs=4, default=None, metavar=("NAME", "X", "Y", "Z"))
    a.add_argument("--light", default=None); a.add_argument("--words", default=None); a.add_argument("--tone", default="warm")
    a.add_argument("--design", default=None); a.add_argument("--key-dir", default=None); a.add_argument("--ambient", default=None)
    a.add_argument("--builtin", type=int, default=30)
    o = a.parse_args(); k = o.kind; W, D = o.size
    light = o.light.split(",") if o.light else (["interior", "interior", "evening"] if o.indoor else ["day", "golden", "day"])
    feat = o.feature or ["centre", "0", "2", "1.1"]
    print("registering", k)

    def af(s):
        s = add_to_dict(s, "SIZES", k, "[%g, %g]" % (W, D)); s = add_to_dict(s, "STAGE_Y", k, "%.2f" % o.stage_y)
        s = add_to_dict(s, "LIGHT_CYCLE", k, "[%s]" % ", ".join('"%s"' % x for x in light))
        s = add_to_tuple(s, "SET_KINDS", k); s = add_to_tuple(s, "INDOOR" if o.indoor else "OUTDOOR", k)
        if o.indoor: s = add_to_tuple(s, "SET_BUILT", k)
        if '"%s": ("%s"' % (k, feat[0]) not in s: s = s.replace("FEATURES = {\n", 'FEATURES = {\n    "%s": ("%s", "%s"),\n' % (k, feat[0], feat[0].replace("_", " ")), 1)
        if 'if kind == "%s":\n        return [' % k not in s:
            s = s.replace('    if kind == "telegraph":\n        return [', '    if kind == "%s":\n        return [%s, %s, %s, "%s"]\n    if kind == "telegraph":\n        return [' % (k, feat[1], feat[2], feat[3], feat[0]), 1)
        m = re.search(r'elif kind in \(("deck", "harbour", [^)]*)\):', s)
        if m and '"%s"' % k not in m.group(1): s = s[:m.end(1)] + ', "%s"' % k + s[m.end(1):]
        m = re.search(r'if kind not in \(("ward", "hall", [^)]*)\):', s)
        if m and '"%s"' % k not in m.group(1): s = s[:m.end(1)] + ', "%s"' % k + s[m.end(1):]
        if o.words and '"%s", "%s")' % (k, o.tone) not in s:
            ws = ", ".join('"%s"' % w.strip() for w in o.words.split(","))
            s = s.replace('PLACE_WORDS = [\n', 'PLACE_WORDS = [\n    ((%s,), "%s", "%s"),\n' % (ws, k, o.tone), 1)
        return s
    edit(P("tools", "autofilm.py"), af)
    edit(P("tools", "crowd.py"), lambda s: add_to_dict(add_to_dict(s, "STAGE_Y", k, "%.2f" % o.stage_y), "SIZES", k, "[%g, %g]" % (W, D)))
    if o.outdoor:
        edit(P("tools", "production", "cinematographer.py"), lambda s: add_to_tuple(s, "OUTDOOR", k))

    def ed(s):
        if o.outdoor: s = add_to_tuple(s, "OUTDOOR", k)
        if '    "%s": [],' % k not in s: s = s.replace('    "anchorage": [],', '    "anchorage": [],\n    "%s": [],' % k, 1)
        if o.design and '    "%s": dict(src=' % k not in s:
            src, fc, fi, rc, ri, n, f, fogc = o.design.split("|")
            s = s.replace('    "anchorage": dict(src=', '    "%s": dict(src="%s", fill=("%s", %s), rim=("%s", %s), fog=(%s, %s, %s)),\n    "anchorage": dict(src=' % (k, src, fc, fi, rc, ri, n, f, '"%s"' % fogc if fogc else "None"), 1)
        if o.key_dir: s = add_to_dict(s, "KEY_DIR", k, "[%s]" % o.key_dir)
        amb = {"dust": 'dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")', "birds": 'dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")'}.get(o.ambient or ("dust" if o.indoor else "birds"))
        if '    "%s": [dict(type=' % k not in s: s = s.replace('    "anchorage": [dict(type="birds"', '    "%s": [%s],\n    "anchorage": [dict(type="birds"' % (k, amb), 1)
        return s
    edit(P("tools", "production", "environment_director.py"), ed)
    edit(P("tools", "production", "scene_qc.py"), lambda s: add_to_dict(add_to_dict(add_to_dict(s, "BUILTIN", k, str(o.builtin)), "BUILTIN_LAYERS", k, '("FG", "MG")'), "BUILTIN_ANIM", k, "3"))

    def pk(s):
        m = re.search(r"export const KINDS = \[(.*?)\];", s)
        if m and "'%s'" % k not in m.group(1): s = s[:m.end(1)] + ", '%s'" % k + s[m.end(1):]
        if o.outdoor:
            m = re.search(r"const OUT = \[(.*?)\];", s)
            if m and "'%s'" % k not in m.group(1): s = s[:m.end(1)] + ", '%s'" % k + s[m.end(1):]
        return s
    edit(P("templates", "threejs_film", "sets", "place_kit.js"), pk)

    def e1(s):
        m = re.search(r"export const KINDS1910 = \[(.*?)\];", s)
        if m and "'%s'" % k not in m.group(1): s = s[:m.end(1)] + ", '%s'" % k + s[m.end(1):]
        return s
    edit(P("templates", "threejs_film", "sets", "era1910.js"), e1)
    if "L.%s = " % k not in open(P("templates", "threejs_film", "sets", "era1910.js")).read():
        print("  NOTE: write the set builder L.%s in templates/threejs_film/sets/era1910.js" % k)


if __name__ == "__main__":
    main()
