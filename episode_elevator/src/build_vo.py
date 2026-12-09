import json, os, numpy as np, soundfile as sf
from scipy.signal import resample
from kokoro_onnx import Kokoro
os.chdir(os.path.dirname(os.path.abspath(__file__)))
K=Kokoro('../kokoro/kokoro-v1.0.onnx','../kokoro/voices-v1.0.bin')
# speaker: (voice, speed, lang, pitch-factor)  pitch<1 = deeper+slower
VOICE={'P':('am_puck',1.0,'en-us',1.0),'B':('bm_fable',1.0,'en-gb',1.06),'C':('am_onyx',.95,'en-us',.78),'O':('am_puck',.95,'en-us',.9)}
L={
 '01':('P',["There were only two buttons.","One... and a question mark.","Everyone said: never press the question mark.","So obviously...","I pressed it."]),
 '02':('P',["I found the game at two A.M.","Twelve visits.","No thumbnail.","No description.","Just a hotel.","The lobby was huge... and completely empty.","A chandelier.","A front desk.","Plants nobody had watered in years.","Except for him."]),
 '03a':('B',["Welcome, guest!","Going up?","Everyone's going up."]),
 '03b':('P',["Where does the question mark go?"]),
 '03c':('B',["Somewhere... special."]),
 '03d':('B',["Just remember, guest.","Every floor has one rule.","Find the rule... and the doors will open.","Break the rule...","and you'll stay with us. Forever."]),
 '03e':('P',["Cool.","Totally normal hotel."]),
 '04a':('P',["The first floor looked normal.","An office.","Desks, a printer, and a sign that said: exit.","I followed it.","Left.","Right.","Left again.","And I ended up... at the same water cooler.","Same desk.","Same coffee cup.","Same sticky note:","Don't follow the signs."]),
 '04b':('P',["So I walked the other way.","Away from the exit.","And the elevator was waiting for me."]),
 '04c':('B',["Very good!","Most guests never figure that out."]),
 '05a':('P',["Floor two smelled like soup.","Really good soup.","Then I saw the cook.","He was three times my size.","And the soup... had little hats floating in it.","Little hats.","Like mine."]),
 '05b':('C',["Fresh... guest."]),
 '05c':('P',["I hid in a cupboard.","Under a table.","But he could smell me.","He opened every door.","One by one.","So I gave him the only thing I had."]),
 '05d':('P',["I lost my favorite cap that day.","Worth it."]),
 'BA':('P',["Floor three was a ballroom.","Music. Lights. And guests.","Dozens of them.","Dancing.","Except none of them had faces.","When the music played, they danced.","When it stopped...","everyone froze.","And they all turned to look at whoever was still moving."]),
 'BB':('P',["I froze with one leg in the air.","For forty seconds.","Worst game of musical statues ever."]),
 'BC':('P',["So I danced.","Badly.","All the way to the elevator."]),
 '06a':('P',["Floor four had one rule, written on the wall:","Shhh.","The thing that lived there had no eyes.","Just... ears.","Every step, it turned.","Every breath, it came closer.","Twenty one steps to the elevator.","I counted every single one."]),
 '06b':('P',["Then my phone...","got a notification."]),
 '07a':('P',["The last floor was mirrors.","Hundreds of me.","But one of them was late.","When I waved... he waved a second later."]),
 '07b':('O',["Hey.","Nice hoodie.","I've been stuck here a really long time.","The elevator only takes one of us back."]),
 '07e':('P',["Who... are you?"]),
 '07f':('O',["I'm you.","The first you.","The one who pressed the button a year ago."]),
 '07c':('P',["We both ran for the elevator.","He was faster than me.","So I did the one thing he didn't expect.","I stopped running."]),
 '07d':('P',["The doors don't open for whoever runs first.","They open for whoever figured it out.","Just like the office."]),
 '08a':('B',["Welcome back, guest!","You're the first one to make it in a long, long time."]),
 '08b':('P',["Cool.","I'm logging off now."]),
 '08d':('B',["Before you go...","please, sign the guest book."]),
 '08e':('P',["The book was full of names.","Every single one of them... crossed out.","Except one, at the very bottom.","Mine."]),
 '08c':('B',["Of course.","But you'll be back.","They always come back."]),
 '09a':('P',["When I logged off, the game said: thirteen visits.","I deleted the game.","Cleared my history.","Went to bed.","In the morning, there was a new game on my homepage.","The Grand Stay Hotel.","Two buttons."]),
 '09b':('P',["Floor two."]),
 '09c':('P',["The game had a new description.","It said:","Welcome back, Pixel."]),
 '10':('P',["Should I press it?","Tell me in the comments.","And if this video gets enough likes...","I'm pressing it."]),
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
