import json, os, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
os.chdir(os.path.dirname(os.path.abspath(__file__)))
K=Kokoro('../kokoro/kokoro-v1.0.onnx','../kokoro/voices-v1.0.bin')
VOICE={'P':('am_puck',1.0),'N':('af_heart',.97)}
L={
 '01':('P',["I only logged in to say goodbye.","Five minutes... that's all.","Server deletion?!","Wait... what about me?","That's when I realized...","this world was disappearing.","And I was disappearing with it."]),
 '02':('P',["At first... it was kind of awesome.","No lag.","No lines.","Nobody stealing my spot at the fountain.","I tried to buy every hot dog in Sunny Town.","But the hot dog guy just stood there.","Frozen.","Still smiling.","Waiting for customers who were never coming back."]),
 '03':('P',["The longer I walked, the quieter it got.","Swings moving with no wind.","A car parked in the middle of the road.","The chat was still frozen on the last goodbye.","Then the sky changed.","Twenty hours left."]),
 '04':('P',["That's when I saw the edge.","The world just... stopped.","A gray grid, eating the map, block by block.","The school. Gone.","The park. Gone.","My house... the one I built when I was nine...","gone."]),
 '05':('P',["Under a bench, I found a note.","If anyone is still here: there is a last door.","Past the old levels.","It only opens once.","Signed, the Devs.","A last door.","A way out."]),
 '06':('P',["Twelve hours left.","I didn't know where the old levels were.","I just knew I was not going to disappear in a game about hot dogs and fountains.","And then...","I heard footsteps."]),
 '07a':('N',["You're new.","Nobody's been new in a long time."]),
 '07b':('P',["Wait, you're a real player?!","How long have you been here?"]),
 '07c':('N',["One year.","Since the last update.","You get used to the quiet.","Mostly."]),
 '08a':('N',["The door is real.","But the teleporter to the old levels is broken.","We need three power cores.","One in the school ruins.","One on the water tower.","And one... in the void."]),
 '08b':('P',["In the void?!"]),
 '08c':('N',["Relax.","Only mostly in the void."]),
 '09':('P',["Core one: the school ruins, guarded by a janitor bot stuck on a loop.","Core two: the top of the water tower.","Which was fine...","until the stairs got deleted while I was on them.","Core three.","We held hands...","and jumped into the gray.","And somehow...","we came back."]),
 '10a':('P',["Two hours left.","Nova plugged in the last core.","The teleporter coughed...","sparked...","and opened."]),
 '10b':('N',["Hold on to your hat."]),
 '11':('P',["The old levels were weird.","Missing textures.","Buildings upside down.","Stairs going nowhere.","A whole map that just said: to do.","Nova knew every shortcut.","I mostly knew how to scream."]),
 '12a':('P',["Ten minutes left.","And there it was.","The last door, floating over nothing.","Under the handle, a sign:","One player only."]),
 '12b':('N',["Go.","You've got people waiting for you out there."]),
 '12c':('P',["So do you."]),
 '13a':('P',["I looked at the timer.","I looked at her.","And I pushed her through."]),
 '13b':('N',["Pixel, no!"]),
 '13c':('P',["See you on the other side."]),
 '14a':('P',["Zero.","Zero.","Zero."]),
 '14b':('P',["I woke up at my desk.","Three A.M.","The screen said: Server closed.","So it was all a dream.","Right?"]),
 '14c':('P',["Then my computer pinged.","One new friend request.","From a player named...","Nova."]),
 '15':('P',["Want part two?","You know what to do."]),
}
SR=24000
def trim(x,th=.01):
    idx=np.where(np.abs(x)>th)[0]
    if len(idx)==0:return x
    return x[max(0,idx[0]-int(.03*SR)):idx[-1]+int(.06*SR)]
out={}
os.makedirs('vo2',exist_ok=True)
for k,(sp,sents) in L.items():
    v,spd=VOICE[sp];parts=[];words=[];t=0.0;ss=[]
    for i,se in enumerate(sents):
        s,sr=K.create(se,voice=v,speed=spd,lang='en-us');s=trim(np.asarray(s,dtype=np.float32));d=len(s)/SR
        ss.append(round(t,3));ws=se.split();tot=sum(len(w)+1 for w in ws);acc=0
        for w in ws:
            words.append([w.upper(),round(t+.03+(d-.12)*acc/tot,3)]);acc+=len(w)+1
        parts.append(s);t+=d
        if i<len(sents)-1:
            gap=.42 if se.endswith(('.','?','!',':')) and not se.endswith('...') else .28
            parts.append(np.zeros(int(gap*SR),np.float32));t+=gap
    a=np.concatenate(parts);a=a/max(1e-6,np.max(np.abs(a)))*.89
    f=f'vo2/{k}.wav';sf.write(f,a,SR)
    out[k]={'sp':sp,'file':f,'dur':round(len(a)/SR,3),'words':words,'sents':ss}
json.dump(out,open('vo.json','w'))
for k in out:print(k,out[k]['sp'],out[k]['dur'],end=' | ')
print('\nTOTAL',round(sum(v['dur'] for v in out.values()),1))
