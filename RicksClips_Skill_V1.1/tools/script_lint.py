#!/usr/bin/env python3
"""Script linter (rules/SCRIPT_RULES.md). Usage: python -I script_lint.py SCRIPT.md [--title "Video title"]
Checks: banned phrases, banned openings, repeated sentences/ideas, numbers to source. Exit 1 on any banned hit."""
import re, sys, collections

BANNED = [  # add new cliches here AND in rules/SCRIPT_RULES.md section 4
    r"\bimagine\b", r"\bpicture this\b", r"\bbut that'?s not all\b", r"\bbut wait\b", r"\bthere'?s more\b",
    r"everything changed", r"\bin an instant\b", r"no ?one could have (predicted|imagined|known)",
    r"nobody could have", r"changed (the world|history) forever", r"forever changed", r"little did (they|he|she) know",
    r"the rest is history", r"you won'?t believe", r"stay (un)?til(l)? the end", r"most interesting (part|bit)",
    r"today we'?(ll| will) (talk|tell)", r"in this video", r"welcome back", r"\bhi (everyone|guys)\b", r"\bhello\b",
    r"представьте", r"это ещё не всё", r"это еще не все", r"всё изменилось", r"никто не мог предположить",
    r"навсегда изменила мир", r"сегодня (мы )?расскаж", r"всем привет", r"досмотрите до конца",
    r"have you ever wondered", r"think about it\b", r"here'?s the thing", r"задумывались ли вы",
]

def body(text):
    # script text = lines after a "## Script" / "## Text" heading if present, else all non-table, non-heading lines
    m = re.search(r"^##+\s*(script|text|voice|сценарий|текст)\b.*$", text, re.I | re.M)
    t = text[m.end():] if m else text
    out = []
    for ln in t.splitlines():
        s = ln.strip()
        if not s or s.startswith(("#", "|", "```", ">", "<!--")):
            continue
        if re.match(r"^[A-Za-z][A-Za-z /-]{1,24}:\s", s) and len(s) < 200:  # preamble "Language: English"
            continue
        out.append(re.sub(r"^\s*([-*]|\d+[.)])\s+", "", s))
    return out

def main():
    if len(sys.argv) < 2:
        print(__doc__); return 2
    text = open(sys.argv[1], encoding="utf-8").read()
    title = sys.argv[sys.argv.index("--title") + 1] if "--title" in sys.argv else ""
    lines = body(text)
    joined = " ".join(lines)
    bad = 0
    print("== banned phrases")
    for i, ln in enumerate(lines, 1):
        for p in BANNED:
            for m in re.finditer(p, ln, re.I):
                bad += 1
                print(f"  L{i}: '{m.group(0)}'  in: {ln[:110]}")
    first = re.split(r"(?<=[.!?])\s+", joined, maxsplit=1)[0] if joined else ""
    print("== opening:", first[:140])
    if title:
        tw = set(re.findall(r"\w{4,}", title.lower())); fw = set(re.findall(r"\w{4,}", first.lower()))
        if tw and len(tw & fw) / len(tw) >= 0.6:
            bad += 1; print("  opening restates the title")
    print("== repeated sentences / near-repeats (review by hand)")
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", joined) if len(s.split()) >= 5]
    keyset = [frozenset(w for w in re.findall(r"\w{5,}", s.lower())) for s in sents]
    seen = 0
    for a in range(len(sents)):
        for b in range(a + 1, len(sents)):
            A, B = keyset[a], keyset[b]
            if min(len(A), len(B)) >= 4 and len(A & B) / max(1, min(len(A), len(B))) >= 0.7:
                seen += 1
                if seen <= 15: print(f"  ~ '{sents[a][:70]}' / '{sents[b][:70]}'")
    print(f"  {seen} pairs")
    print("== numbers, dates, names to confirm in sources.md")
    nums = collections.OrderedDict()
    for s in sents:
        for n in re.findall(r"\b\d[\d,.]*\b", s):
            nums.setdefault(n, s[:90])
    for n, s in nums.items(): print(f"  {n}: {s}")
    print("== questions asked (each needs an answer in the text)")
    for s in re.findall(r"[^.!?]*\?", joined): print("  ?", s.strip()[:110])
    print(f"\nBANNED HITS: {bad}")
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
