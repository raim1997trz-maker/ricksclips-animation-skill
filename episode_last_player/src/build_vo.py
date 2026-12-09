import json, os, numpy as np, soundfile as sf
from scipy.signal import resample
from kokoro_onnx import Kokoro
os.chdir(os.path.dirname(os.path.abspath(__file__)))
K=Kokoro('../kokoro/kokoro-v1.0.onnx','../kokoro/voices-v1.0.bin')
VOICE={'P':('am_puck',1.0,'en-us',1.0),'G':('bm_george',.86,'en-gb',.9)}
L={
 '01':('P',["This game is shutting down tonight.","Eleven years online.","And in ten minutes... it's gone forever."]),
 '02':('P',["Everyone came to say goodbye.","Screenshots. Hugs. One last jump off the clock tower.","Then, one by one... they left."]),
 '03':('P',["Nine minutes.","I decided to stay.","Somebody has to be the last player."]),
 '04':('P',["Eight minutes.","The first thing to go was the sky.","No clouds. No sun.","Just... gray."]),
 '05':('P',["Seven minutes. The trees.","They didn't fall. They just... stopped existing.","Like someone pressed delete."]),
 '06':('P',["Six minutes. The music.","I never noticed how much I loved that song...","until it was gone."]),
 '07':('P',["Five minutes.","I went to all my favorite places.","The shop where I bought my first hat.","The roof where I met my best friend.","The obby I never finished."]),
 '08':('P',["Four minutes. The houses.","Three minutes. The roads.","The world was getting smaller...","and quieter."]),
 '09':('P',["Two minutes.","And that's when I saw him.","Another player.","Standing on the very last piece of ground."]),
 '10':('G',["You stayed.","Nobody ever stays."]),
 '11':('P',["Who are you?"]),
 '12':('G',["I was here on day one.","I was the first player.","So I wanted to be the last one too."]),
 '13':('P',["One minute.","We just sat there.","Watching the edge of the world come closer."]),
 '14':('G',["Hey. Want to know a secret?","When a game dies...","it doesn't really disappear."]),
 '15':('P',["Ten seconds.","Five.","Three.","Two.","One."]),
 '16':('P',["Everything went white.","And then, a message:","Welcome to the backup server."]),
 '17':('P',["Everything was back.","The sky. The trees. The music.","But the players...","they weren't players anymore.","They were everyone who ever stayed."]),
 '18':('G',["Welcome home."]),
 '19':('P',["So... should I log out?","Or stay forever?","Tell me in the comments."]),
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
        if pf!=1.0: s=resample(s,int(len(s)/pf)).astype(np.float32)
        d=len(s)/SR
        ss.append(round(t,3));ws=se.split();tot=sum(len(w)+1 for w in ws);acc=0
        for w in ws:
            words.append([w.upper(),round(t+.03+(d-.12)*acc/tot,3)]);acc+=len(w)+1
        parts.append(s);t+=d
        if i<len(sents)-1:
            gap=.42 if se.endswith(('.','?','!',':')) and not se.endswith('...') else .28
            parts.append(np.zeros(int(gap*SR),np.float32));t+=gap
    a=np.concatenate(parts);a=a/max(1e-6,np.max(np.abs(a)))*.89
    f=f'vo/{k}.wav';sf.write(f,a,SR)
    out[k]={'sp':sp,'file':f,'dur':round(len(a)/SR,3),'words':words,'sents':ss}
json.dump(out,open('vo.json','w'))
for k in out:print(k,out[k]['sp'],out[k]['dur'],end=' | ')
print('\nTOTAL',round(sum(v['dur'] for v in out.values()),1))
