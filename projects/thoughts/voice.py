import json, wave, io, numpy as np, sys
from piper_tts import PiperVoice, SynthesisConfig
from lines import LINES
EXTRA={5:1.8, 7:1.3, 13:2.2}   # jingle after scene 4, lightning boom inside scene 6, jingle after scene 11
ls=float(sys.argv[1]) if len(sys.argv)>1 else 0.85
v=PiperVoice.load('/tmp/claude-0/s/622972777355/scratchpad/voice/en_US-ryan-high.onnx')
cfg=SynthesisConfig(length_scale=ls, noise_scale=0.6, noise_w_scale=0.7)
sr=v.config.sample_rate
out=[]; t=0.12; timing=[]
out.append(np.zeros(int(sr*0.12),np.int16))
for i,(txt,shots) in enumerate(LINES):
    buf=io.BytesIO()
    with wave.open(buf,'wb') as w: v.synthesize_wav(txt,w,syn_config=cfg)
    buf.seek(0)
    with wave.open(buf,'rb') as w: a=np.frombuffer(w.readframes(w.getnframes()),np.int16)
    # trim silence
    nz=np.where(np.abs(a)>300)[0]; a=a[max(0,nz[0]-200):nz[-1]+400]
    d=len(a)/sr
    timing.append((t,t+d)); out.append(a); t+=d
    nxt=LINES[i+1][1] if i+1<len(LINES) else None
    gap=0.6 if nxt!=shots else (0.12 if txt.endswith(',') else 0.3)
    gap+=EXTRA.get(i,0)
    if i==len(LINES)-1: gap=0.0
    out.append(np.zeros(int(sr*gap),np.int16)); t+=gap
a=np.concatenate(out)
with wave.open('voice.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(a.tobytes())
json.dump({'sr':sr,'total':t,'timing':timing},open('voice_timing.json','w'))
print('total',round(t,2))
