import json, os, numpy as np, soundfile as sf
from scipy.signal import resample
from kokoro_onnx import Kokoro
os.chdir(os.path.dirname(os.path.abspath(__file__)))
K=Kokoro('../kokoro/kokoro-v1.0.onnx','../kokoro/voices-v1.0.bin')
# speaker: voice, speed, lang, pitch factor(>1 lower)
VOICE={'P':('am_puck',1.05,'en-us',1.0),'A':('bm_george',.8,'en-gb',1.25),'C':('am_puck',.85,'en-us',1.18)}
VOICE={'P':('am_puck',1.05,'en-us',1.0),'J':('bm_george',.85,'en-gb',1.12),'O':('bm_lewis',.9,'en-gb',1.0)}
L={
 '01':('P',["This server has been abandoned for five years.","Nobody plays here anymore.","So why is something still moving?"]),
 '02':('P',["Hour one.","I found it by accident.","Zero players.","But the gate... was still open."]),
 '03':('P',["Everything was covered in moss.","Like the whole game had been forgotten."]),
 '04':('P',["Hour three.","I wasn't alone.","The old janitor NPC was still working.","Five years... sweeping the same spot."]),
 '05':('J',["Mess detected."]),
 '06':('P',["The mess... was me!"]),
 '07':('P',["Hour seven.","The cameras were still on.","And every time one saw me...","something crawled out of the moss."]),
 '08':('P',["Hour twelve.","Night.","The street lights turned on by themselves.","And the rust hounds came out to hunt."]),
 '09':('P',["Hour fifteen.","The gnomes.","Every time I looked away...","they got closer."]),
 '10':('P',["Hour eighteen.","I found an old TV.","It had a message from the owner."]),
 '11':('O',["If you are watching this...","leave before hour twenty-four.","That's when the server cleans itself up."]),
 '12':('P',["Hour twenty-three.","The cleanup started.","Everything abandoned got collected.","Including me."]),
 '13':('P',["The gate was closing!"]),
 '14':('P',["Five.","Four.","Three.","Two.","One!"]),
 '15':('P',["I made it out.","Twenty-four hours.","But when I checked my friends list..."]),
 '16':('P',["The janitor sent me a friend request.","Should I accept it?","Tell me in the comments."]),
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
