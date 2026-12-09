import json, os, numpy as np, soundfile as sf
from scipy.signal import resample
from kokoro_onnx import Kokoro
os.chdir(os.path.dirname(os.path.abspath(__file__)))
K=Kokoro('../kokoro/kokoro-v1.0.onnx','../kokoro/voices-v1.0.bin')
# speaker: (voice, speed, lang, pitch-factor)  pitch<1 = deeper+slower
VOICE={'P':('am_puck',1.0,'en-us',1.0),'B':('bm_fable',1.0,'en-gb',1.06),'K':('bm_fable',.9,'en-gb',.97),'M':('bm_george',.82,'en-gb',.8)}
L={
 '01':('P',["Last time, I asked you: should I press it?","You said yes.","A lot of you said yes.","So...","I pressed it."]),
 '02':('P',["The game had fourteen visits now.","Thirteen of them were me.","And the lobby... was different.","No music.","No Bell.","Just a sign on the front desk:","Back in five minutes.","It was dated one year ago.","And under it, in tiny letters, someone had written:","Don't let him promote you."]),
 '03':('P',["The elevator was already waiting.","Doors open.","Like it knew I'd come back."]),
 '04':('P',["Floor two was a hallway.","Rooms two hundred and one... to two hundred and ninety nine.","Soft carpet. Warm lights.","Honestly? The nicest floor so far.","Every door had the same sign:","Do not answer the knock.","I walked about ten doors...","before the first knock."]),
 '05':('K',["Guest? Guest, is that you?","It's me! It's Bell!","Please, open the door.","I'm stuck in here."]),
 '06':('P',["It sounded exactly like him.","Same voice.","Same accent.","But Bell never says please."]),
 '07':('P',["I looked through the peephole.","Someone was looking back.","So I did what the sign said.","I didn't answer.","I just walked."]),
 '08':('P',["Then the knocking moved to the next door.","And the next one.","And the next one.","Following me.","I made it to the elevator with one door to spare."]),
 '08b':('K',["Guest...","you forgot to say goodbye."]),
 '08c':('P',["Door two ninety nine was open.","Just a crack.","I didn't wait to see what was inside."]),
 '09':('P',["The elevator didn't go back down.","It went sideways.","Staff only.","A laundry room the size of a stadium.","Sheets. Thousands of them.","And one rule on a clipboard:","Staff must never be seen without a name tag."]),
 '09b':('P',["Something was moving between the sheets.","Folding them.","Hundreds of little hands.","Housekeeping.","They didn't look at me.","Not yet."]),
 '10':('P',["I didn't have a name tag.","But on a hook by the door, there was a spare uniform.","And a tag that said...","Bell. Number two."]),
 '11':('P',["That's when I heard footsteps.","Slow ones.","Very... tall ones."]),
 '11b':('P',["I stood up straight.","Smiled.","Like a real employee."]),
 '12':('M',["Name."]),
 '13':('P',["Bell!","Number two."]),
 '14':('M',["Hmm.","You're early.","Your shift starts tomorrow."]),
 '15':('P',["He walked right past me.","And left his office door open."]),
 '16':('P',["The wall was covered with photos.","Every guest who ever visited.","Crossed out.","Promoted.","Promoted.","And right in the middle...","Bell.","Guest number one.","Twenty nineteen."]),
 '17':('P',["Bell wasn't an NPC.","He was a player.","Just like me.","He pressed the button... and never logged off."]),
 '18':('P',["And next to him, there was one more photo.","Mine.","With a date.","Tomorrow."]),
 '18b':('P',["Under my photo, someone had written one word:","Trainee."]),
 '19':('M',["Bell number two.","Why are you in my office?"]),
 '20':('P',["So I ran."]),
 '20b':('P',["He didn't run.","He didn't have to.","Every step he took was five of mine."]),
 '21':('B',["Oh. Hello, guest.","So... you met the manager."]),
 '22':('P',["Bell...","you're a player."]),
 '23':('B',["I was.","A long, long time ago.","Now I just... work here.","Go home, guest.","Before your shift starts."]),
 '24':('P',["I logged off.","Then I checked my avatar.","Same hoodie.","Same hair.","Except for one thing I couldn't remove."]),
 '25':('P',["A tiny golden name tag.","My shift starts tomorrow."]),
 '26':('P',["So what do I do?","Show up for work...","or find a way to get Bell out?","Tell me in the comments."]),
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
