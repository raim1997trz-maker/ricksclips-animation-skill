import subprocess, json, os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def dur(f): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]).decode())
VOICE={'P':('mb-us2','150','52'),'N':('mb-us1','150','62')}
# ElevenLabs clips with word timings (start seconds)
EL={
 '02':('P','02_empty_city_pixel.mp3',[("At",.206),("first...",.32),("it",1.16),("was",1.32),("kind",1.52),("of",1.68),("awesome.",2.0),("No",2.64),("lag.",2.88),("No",3.6),("lines.",3.84),("Nobody",4.64),("stealing",4.96),("my",5.28),("spot",5.56),("at",5.72),("the",5.84),("fountain.",6.0),("I",7.16),("tried",7.28),("to",7.48),("buy",7.6),("every",7.92),("hot",8.32),("dog",8.56),("in",8.76),("Sunny",8.88),("Town.",9.2),("But",10.288),("the",10.36),("hot",10.48),("dog",10.72),("guy",10.96),("just",11.2),("stood",11.44),("there.",11.76),("Frozen.",12.56),("Still",13.6),("smiling.",13.92),("Waiting",14.96),("for",15.28),("customers",15.44),("who",16.0),("were",16.2),("never",16.4),("coming",16.72),("back.",17.04)]),
 '07a':('N','07a_nova.mp3',[("You're",.16),("new.",.4),("Nobody's",1.28),("been",1.84),("new",2.0),("in",2.2),("a",2.32),("long",2.48),("time.",3.0)]),
 '07b':('P','07b_pixel.mp3',[("Wait,",.16),("you're",.72),("a",.96),("real",1.2),("player?!",1.72),("How",2.48),("long",2.64),("have",2.8),("you",2.96),("been",3.16),("here?",3.36)]),
}
ROBO={
 '03':('P',["The longer I walked, the quieter it got.","Swings moving with no wind.","A car parked in the middle of the road.","The chat was still frozen on the last goodbye.","Then the sky changed.","Twenty hours left."]),
 '04':('P',["That's when I saw the edge.","The world just... stopped.","A gray grid, eating the map, block by block.","The school. Gone.","The park. Gone.","My house... the one I built when I was nine...","gone."]),
 '05':('P',["Under a bench, I found a note.","If anyone is still here: there is a last door.","Past the old levels.","It only opens once.","Signed, the Devs.","A last door.","A way out."]),
 '06':('P',["Twelve hours left.","I didn't know where the old levels were.","I just knew I was not going to disappear in a game about hot dogs and fountains.","And then...","I heard footsteps."]),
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
 '14b':('P',["I woke up at my desk.","Three A M.","The screen said: Server closed.","So it was all a dream.","Right?"]),
 '14c':('P',["Then my computer pinged.","One new friend request.","From a player named...","Nova."]),
 '15':('P',["Want part two?","You know what to do."]),
}
out={}
for k,(sp,f,words) in EL.items():
    wav=f'vo/{k}.wav'; subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'vo/{f}','-ar','48000','-ac','1',wav],check=True)
    out[k]={'sp':sp,'file':wav,'dur':dur(wav),'words':[[w.upper(),t] for w,t in words]}
for k,(sp,sents) in ROBO.items():
    v,s,p=VOICE[sp];parts=[];words=[];t=0.0
    for i,se in enumerate(sents):
        fn=f'vo/_{k}_{i}.wav'
        subprocess.run(['espeak-ng','-v',v,'-s',s,'-p',p,'-w',fn,se.replace('...',',')],check=True)
        d=dur(fn)
        # trim leading/trailing silence estimate: keep as is
        ws=se.split();tot=sum(len(w) for w in ws)+len(ws);acc=0
        for w in ws:
            words.append([w.upper(),round(t+0.08+(d-0.2)*acc/tot,3)]);acc+=len(w)+1
        parts.append(fn);t+=d
        gap=0.45 if se.endswith(('.','?','!')) else 0.2
        if i<len(sents)-1:
            g=f'vo/_gap{int(gap*100)}.wav'
            if not os.path.exists(g):subprocess.run(['ffmpeg','-loglevel','error','-y','-f','lavfi','-i',f'anullsrc=r=16000:cl=mono','-t',str(gap),g],check=True)
            parts.append(g);t+=gap
    lst=f'vo/_{k}.txt';open(lst,'w').write(''.join(f"file '{os.path.basename(p)}'\n" for p in parts))
    wav=f'vo/{k}.wav'
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',lst,'-ar','48000','-ac','1',
      '-af','aresample=48000,highpass=f=90,lowpass=f=7500,acompressor=threshold=-18dB:ratio=3,volume=1.6' + (',aresample=48000,asetrate=49920,aresample=48000,atempo=0.96' if sp=='N' else ''),wav],check=True)
    out[k]={'sp':sp,'file':wav,'dur':dur(wav),'words':words}
json.dump(out,open('vo.json','w'),indent=0)
for k in sorted(out):print(k,out[k]['sp'],round(out[k]['dur'],2))
print('total',round(sum(v['dur'] for v in out.values()),1))
