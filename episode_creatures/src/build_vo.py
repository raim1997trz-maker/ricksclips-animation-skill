import json, os, numpy as np, soundfile as sf
from scipy.signal import resample
from kokoro_onnx import Kokoro
os.chdir(os.path.dirname(os.path.abspath(__file__)))
K=Kokoro('../kokoro/kokoro-v1.0.onnx','../kokoro/voices-v1.0.bin')
VOICE={'P':('am_puck',1.0,'en-us',1.0),'N':('bm_lewis',.86,'en-gb',.86),'L':('af_sky',1.05,'en-us',1.08),'X':('af_sky',.92,'en-us',.9),
 'H':('am_liam',.92,'en-us',1.2),'S':('af_nicole',1.05,'en-us',1.3)}
L={
 '01':('P',["I found a game that wasn't finished.","No thumbnail. No description. Zero visits.","Just a name:","Creature Test Place.","Do not publish."]),
 '02':('P',["Inside, there was nothing but a gray baseplate.","Eight glowing doors.","And in the middle... a book."]),
 '03':('P',["It was a bestiary.","Every creature the developer was working on.","Creatures that aren't in the game...","yet.","And on the first page, someone had written:","If you can read this, they already know you're here."]),
 '1a':('N',["Creature number one.","The Loading Man."]),
 '1b':('P',["Door one opened into a world that hadn't loaded yet.","Gray blocks. No textures.","And then my game froze."]),
 '1c':('P',["Just for a second.","When it came back, someone was standing in the distance.","Gray. No face.","Just a little loading circle, spinning where his eyes should be."]),
 '1d':('P',["Every time I lagged, he got closer.","The book said one thing:","Don't move.","He only hunts players who have finished loading."]),
 '1e':('P',["So I stood still for four minutes.","Until he walked away.","Still loading."]),
 '2a':('N',["Creature number two.","Copypaste."]),
 '2b':('P',["Door two was a park.","And my friend Lily was already there.","Which was weird.","Because Lily never plays this early."]),
 '2c':('L',["Hey Pixel! Come play!"]),
 '2d':('P',["Then a second Lily walked out from behind the tree.","Same hair. Same clothes.","Moving exactly the same...","half a second late."]),
 '2e':('P',["The book said it copies whoever is next to you.","But it can only repeat what's already in the chat.","So I asked them both for our secret word."]),
 '2f':('L',["Pancakes!"]),
 '2g':('X',["Hey Pixel! Come play!"]),
 '2h':('P',["I didn't stay to find out what it does when it gets caught."]),
 '3a':('N',["Creature number three.","The Hollow Noob."]),
 '3b':('P',["Door three was a spawn point.","Just one player standing on it.","Brand new account. Default clothes.","And I could see the sky... right through his body."]),
 '3c':('H',["Hi. Can you help me?","I don't know how to play.","Please. Can you help me?"]),
 '3d':('P',["The book said: ignore him.","Everyone who said yes became hollow too.","Honestly?","It was the hardest thing I've ever done.","He was so polite."]),
 '3e':('H',["Okay.","Maybe next time."]),
 '4a':('N',["Creature number four.","Mister Patch."]),
 '4b':('P',["Door four was broken.","Floating trees. Stairs going into the ground.","A player stuck inside a wall.","Bugs everywhere."]),
 '4c':('P',["Then something tall stepped out of the fog.","He was made of pieces of other maps.","Grass. Bricks. Water.","He's the update.","He fixes bugs."]),
 '4d':('P',["The trees snapped back into the ground.","The stairs fixed themselves.","And the player in the wall...","got fixed too."]),
 '4e':('P',["I was about to wall-jump to the exit.","Which is a bug.","So I took the stairs.","Like a normal player.","Very... slowly."]),
 '5a':('N',["Creature number five.","The Spectator."]),
 '5b':('P',["Door five was a beautiful field.","Blue sky. Fluffy clouds.","And a message in the chat:","One spectator watching."]),
 '5c':('P',["Then two.","Then five.","There was something behind the clouds.","An eye.","As big as the whole map."]),
 '5d':('P',["At ten, it takes someone.","And it always takes the boring players first.","So I did what any YouTuber would do.","I put on a show."]),
 '5e':('P',["Backflips. Dancing. The worst jokes I know.","At nine spectators...","the eye blinked.","And the counter went back to zero."]),
 '6a':('N',["Creature number six.","Glitchmouth."]),
 '6b':('P',["Door six was dark.","And this page had only one line.","Stay quiet."]),
 '6c':('P',["Glitchmouth eats sound.","Footsteps. Voice chat. Even button clicks.","It's made of broken polygons...","and its mouth stretches across the whole screen."]),
 '6d':('P',["I crouched. I walked slow.","It went right past me.","And then, out of habit...","I almost opened the menu."]),
 '6e':('P',["The menu makes a click.","I have never moved my hand so slowly in my life."]),
 '7a':('N',["Creature number seven.","The Last Admin."]),
 '7b':('P',["Door seven was a busy server.","Twelve players.","And one of them had a golden crown.","His face was scribbled out."]),
 '7c':('P',["He didn't talk.","He just typed.","Freeze.","Kick.","Delete.","Every command hit a random player."]),
 '7d':('P',["The book said: find out who gave him admin.","Behind the spawn, there was a glowing pad.","Admin giver.","So I pulled the plug."]),
 '7e':('P',["The crown fell off.","And for the first time, he typed something normal."]),
 '8a':('N',["Creature number eight.","Shelly, from spawn."]),
 '8b':('P',["The last door was the cutest one.","A tiny turtle pet.","She followed me everywhere."]),
 '8c':('S',["Snack?"]),
 '8d':('P',["The book said: never feed her.","But every minute, she got a little bigger.","Knee height.","Shoulder height."]),
 '8e':('S',["Snack? Please?","Snack?"]),
 '8f':('P',["By the time I reached the exit, she was the size of a house.","Still saying please.","I didn't feed her."]),
 '8g':('P',["I think."]),
 '9a':('P',["Eight creatures. Eight pages.","But the book had one more page."]),
 '9b':('N',["Creature number nine.","PixelPlayz."]),
 '9c':('P',["It was a picture of me.","Status: in testing.","Release date: tomorrow."]),
 '9d':('P',["So which one should get its own episode?","Tell me in the comments.","And if you ever find a gray place with eight doors...","don't open the book."]),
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
