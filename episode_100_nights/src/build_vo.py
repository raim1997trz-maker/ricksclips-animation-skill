import json, os, numpy as np, soundfile as sf
from scipy.signal import resample
from kokoro_onnx import Kokoro
os.chdir(os.path.dirname(os.path.abspath(__file__)))
K=Kokoro('../kokoro/kokoro-v1.0.onnx','../kokoro/voices-v1.0.bin')
# speaker: voice, speed, lang, pitch factor(>1 lower)
VOICE={'P':('am_puck',1.05,'en-us',1.0),'A':('bm_george',.8,'en-gb',1.25),'C':('am_puck',.85,'en-us',1.18)}
L={
 '01':('P',["Night one hundred.","Everything on this server wants me dead.","But let me start from the beginning."]),
 '02':('P',["I joined a server called Nightfall.","The rules were simple.","Survive one hundred nights.","And never stay outside after dark."]),
 '03':('P',["Night one.","I thought it was just lag.","Then the lag started walking toward me."]),
 '04':('P',["Rule number one.","If it stutters... run!"]),
 '05':('P',["Night seven.","Something was crawling on the walls.","It was fast.","But it couldn't jump."]),
 '06':('P',["So I built a base.","Walls. Lights.","Lots of lights.","Monsters hate light."]),
 '07':('P',["Night twenty-three.","Lights don't help...","when it comes from underground!"]),
 '08':('P',["I lost my base.","But I kept my backpack."]),
 '09':('P',["Night forty-eight.","I met someone who looked exactly like me.","It copied every move.","Except one.","It never blinked."]),
 '10':('P',["Night seventy-seven.","I stopped looking up.","Because every time I did...","it was already looking back."]),
 '11':('P',["Night one hundred.","The server owner logged in."]),
 '12':('A',["Nobody survives one hundred nights."]),
 '13':('P',["And he brought all his friends.","I only had to make it to sunrise."]),
 '14':('P',["Five.","Four.","Three.","Two.","One."]),
 '15':('P',["I did it.","One hundred nights.","I logged out to finally get some sleep."]),
 '16':('P',["But when I logged back in...","my character was already online."]),
 '17':('C',["Hi. I'm PixelPlayz."]),
 '18':('P',["Should I go back for night one hundred and one?","Tell me in the comments."]),
}
SR=24000
def trim(x,th=.01):
    idx=np.where(np.abs(x)>th)[0]
    if len(idx)==0:return x
    return x[max(0,idx[0]-int(.03*SR)):idx[-1]+int(.06*SR)]
out={};os.makedirs('vo',exist_ok=True)
for k,(sp,sents) in L.items():
    v,spd,lang,pf=VOICE[sp];parts=[];words=[];t=0.0;ss=[]
    for i,se in enumerate(sents):
        s,sr=K.create(se,voice=v,speed=spd,lang=lang);s=trim(np.asarray(s,dtype=np.float32))
        if pf!=1.0: s=resample(s,int(len(s)*pf)).astype(np.float32)
        d=len(s)/SR
        ss.append(round(t,3));ws=se.split();tot=sum(len(w)+1 for w in ws);acc=0
        for w in ws:
            words.append([w.upper(),round(t+.03+(d-.12)*acc/tot,3)]);acc+=len(w)+1
        parts.append(s);t+=d
        if i<len(sents)-1:
            gap=.34 if se.endswith(('.','?','!',':')) and not se.endswith('...') else .22
            parts.append(np.zeros(int(gap*SR),np.float32));t+=gap
    a=np.concatenate(parts);a=a/max(1e-6,np.max(np.abs(a)))*.89
    f=f'vo/{k}.wav';sf.write(f,a,SR)
    out[k]={'sp':sp,'file':f,'dur':round(len(a)/SR,3),'words':words,'sents':ss}
json.dump(out,open('vo.json','w'))
for k in out:print(k,out[k]['sp'],out[k]['dur'],end=' | ')
print('\nTOTAL',round(sum(v['dur'] for v in out.values()),1))
