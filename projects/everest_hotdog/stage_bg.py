"""Stage 1: generate every background with SDXL-Turbo and auto-check it; regenerate with fixes on failure."""
import os, sys, json, time, pickle
os.environ.setdefault('HF_HOME', '/tmp/claude-0/s/622972777355/scratchpad/hf')
import torch, numpy as np
from PIL import Image
from diffusers import AutoPipelineForText2Image
from shots import SHOTS, STYLE, LIGHT_WORDS, LIGHT_CLASS
import qc

MAX_TRIES = 4
os.makedirs('bg', exist_ok=True); os.makedirs('bg/rejected', exist_ok=True)
torch.set_num_threads(4)
pipe = AutoPipelineForText2Image.from_pretrained('stabilityai/sdxl-turbo', variant='fp16', torch_dtype=torch.bfloat16)
pipe.enable_attention_slicing(); pipe.set_progress_bar_config(disable=True)

FIX = {'R1': '3D video game render, unreal engine, ', 'R2': 'empty, nobody, ',
       'R4': None, 'R3': None, 'R3float': None}

only = set(int(a) for a in sys.argv[1:]) if len(sys.argv) > 1 else None
report = json.load(open('bg/report.json')) if os.path.exists('bg/report.json') else {}
for shot in SHOTS:
    if 'reuse' in shot or (only and shot['id'] not in only):
        continue
    sid = shot['id']
    light = shot['light']
    base = shot['bg'] + ', ' + LIGHT_WORDS[light]
    prefix, suffix = '', ''
    best = None
    tries = []
    for k in range(MAX_TRIES):
        t = time.time()
        seed = shot['seed'] + 1000 * k + int(os.environ.get('SEED_SHIFT', 0))
        prompt = prefix + base + suffix
        img = pipe(prompt=STYLE + ', ' + LIGHT_WORDS[light], prompt_2=prompt, num_inference_steps=3, guidance_scale=0.0,
                   width=576, height=1024, generator=torch.Generator().manual_seed(seed)).images[0]
        ok, score, rep, an = qc.check_background(img, shot, LIGHT_CLASS[light])
        rep.update(seed=seed, prompt=prompt, secs=round(time.time() - t, 1))
        tries.append(rep)
        print(f'shot {sid:2d} try {k+1}: {"PASS" if ok else "FAIL " + ",".join(rep["fails"])}  score {score:.2f}  ({rep["secs"]}s)', flush=True)
        if best is None or score > best[0]:
            best = (score, img, an, ok)
        if ok:
            break
        img.save(f'bg/rejected/{sid:02d}_try{k+1}.png')
        # automatic fixes for the next attempt
        for f in rep['fails']:
            if f == 'R1' and 'unreal' not in prefix: prefix = FIX['R1'] + prefix
            if f == 'R2' and 'nobody' not in prefix: prefix += FIX['R2']
            if f == 'R4': suffix += ', ' + LIGHT_WORDS[light]
            if f.startswith('R3:'): suffix += f', a clearly visible {f[3:]} in the foreground'
            if f.startswith('R3float:'): suffix += f', the {f[8:]} resting firmly on the snow ground'
    score, img, an, ok = best
    img.save(f'bg/{sid:02d}.png')
    pickle.dump(an, open(f'bg/{sid:02d}.an.pkl', 'wb'))
    report[str(sid)] = dict(passed=ok, tries=tries)
    json.dump(report, open('bg/report.json', 'w'), indent=1)
print('done')
