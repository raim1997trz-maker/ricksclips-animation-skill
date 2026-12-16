# word timestamps for processed chapters -> line start/end per SCRIPT line (sequence match)
import json, re, difflib, sys
sys.path.insert(0, '/home/user/thoughts_build')
from faster_whisper import WhisperModel
from script12 import SCRIPT
m = WhisperModel('base.en', device='cpu', compute_type='int8')
norm = lambda w: re.sub(r"[^a-z0-9']", '', w.lower())
out = []
for ch in range(9):
    import subprocess, numpy as np
    a = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','el/p%d.wav' % ch,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout, np.float32)
    segs, _ = m.transcribe(a, word_timestamps=True, language='en')
    W = [(norm(w.word), w.start, w.end) for s in segs for w in s.words if norm(w.word)]
    lines = [t for c, t in SCRIPT if c == ch]
    ref = []; owner = []
    for li, t in enumerate(lines):
        for w in re.findall(r"[\w']+", t):
            ref.append(norm(w)); owner.append(li)
    sm = difflib.SequenceMatcher(None, ref, [w[0] for w in W], autojunk=False)
    rt = [None] * len(ref)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n): rt[a + k] = (W[b + k][1], W[b + k][2])
    for li, t in enumerate(lines):
        ts = [rt[i] for i in range(len(ref)) if owner[i] == li and rt[i]]
        out.append(dict(ch=ch, i=li, text=t, start=ts[0][0] if ts else None, end=ts[-1][1] if ts else None, matched=len(ts)))
    print(ch, len(W), 'words', sum(1 for x in rt if x), '/', len(ref), flush=True)
json.dump(out, open('el/align.json', 'w'), indent=1)
