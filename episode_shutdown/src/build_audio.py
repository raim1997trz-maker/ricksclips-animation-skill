import json, subprocess, numpy as np
SR=48000
tl=json.load(open('timeline.json'))
HOOK=18.5
def load(f):
    raw=subprocess.check_output(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'])
    return np.frombuffer(raw,dtype=np.float32).copy()
hook=load('/home/user/ricksclips-animation-skill/teaser_out/shut_down_game_hook_EN.mp4')
total=HOOK+tl['total']+.2
N=int(total*SR)
vo=np.zeros(N,np.float32);sfx=np.zeros(N,np.float32)
def put(buf,sig,t,g=1.0):
    i=int(t*SR);j=min(N,i+len(sig))
    if i<N: buf[i:j]+=sig[:j-i]*g
for c in tl['clips']:
    put(vo,load(c['file']),HOOK+c['start'],1.0)
rng=np.random.default_rng(1)
def tt(d): return np.arange(int(d*SR))/SR
def env(d,a=.005,r=None):
    t=tt(d);e=np.minimum(1,t/a)
    if r: e*=np.exp(-t/r)
    return e
def lp(x,k):  # one-pole lowpass, k in (0,1)
    y=np.empty_like(x);acc=0.0
    # vectorized approx via cumulative filter
    from scipy.signal import lfilter
    return lfilter([k],[1,k-1],x).astype(np.float32)
try:
    import scipy  # noqa
except ImportError:
    subprocess.run(['pip','install','-q','scipy'],check=True)
from scipy.signal import lfilter, butter
def bp(x,lo,hi):
    b,a=butter(2,[lo/(SR/2),hi/(SR/2)],btype='band');return lfilter(b,a,x).astype(np.float32)
def lowp(x,f):
    b,a=butter(2,f/(SR/2));return lfilter(b,a,x).astype(np.float32)
def noise(d): return rng.standard_normal(int(d*SR)).astype(np.float32)
def boom(d=2.5): t=tt(d);return (np.sin(2*np.pi*(38+50*np.exp(-t*6))*t)*np.exp(-t*2)*0.9+lowp(noise(d),200)*np.exp(-t*3)*0.4).astype(np.float32)
def whoosh(d=1.5,lo=400,hi=3000):
    t=tt(d);e=np.sin(np.pi*t/d)**2;return bp(noise(d),lo,hi)*e*0.5
def tick(): t=tt(.15);return (np.sin(2*np.pi*1400*t)*np.exp(-t*50)*0.45).astype(np.float32)
def beep(f=880,d=.12): t=tt(d);return (np.sin(2*np.pi*f*t)*env(d,.003)*np.minimum(1,(d-t)/.02)*0.3).astype(np.float32)
def chime():
    t=tt(1.4);s=sum(np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,k in [(1319,3),(1760,4),(2637,6)]);return (s*0.18).astype(np.float32)
def step(): t=tt(.12);return (lowp(noise(.12),900)*np.exp(-t*40)*0.8).astype(np.float32)
def crackle(d):
    out=np.zeros(int(d*SR),np.float32)
    for _ in range(int(d*25)):
        i=rng.integers(0,len(out)-2000);out[i:i+1500]+=bp(noise(1500/SR),2000,8000)*np.exp(-np.arange(1500)/200)*rng.uniform(.2,.6)
    return out
def rumble(d): t=tt(d);return lowp(noise(d),120)*np.minimum(1,t/1)*np.minimum(1,(d-t)/1)*1.2
def clunk(): t=tt(.3);return (np.sin(2*np.pi*120*t)*np.exp(-t*25)*0.7+bp(noise(.3),800,3000)*np.exp(-t*40)*.3).astype(np.float32)
def ping(): return np.concatenate([beep(988,.12),np.zeros(int(.04*SR),np.float32),beep(1319,.22)])*1.4
def paper(): t=tt(.5);return bp(noise(.5),2000,7000)*np.exp(-t*6)*.35
def blip(f=1200): t=tt(.18);return (np.sin(2*np.pi*(f+f*t*3)*t)*np.exp(-t*20)*.25).astype(np.float32)
def sting():
    t=tt(2.5);s=sum(np.sin(2*np.pi*f*t) for f in [220,277.2,329.6,440]);return (s*np.exp(-t*1.2)*np.minimum(1,t/.02)*.12).astype(np.float32)
S={s['id']:HOOK+s['start'] for s in tl['scenes']}
E=[]
def ev(sc,lt,sig,g=1.0): E.append((S[sc]+lt,sig,g))
ev('s03',14.49,boom())
ev('s04',2.0,rumble(13),.5);[ev('s04',x,whoosh(1.4,300,2500),.9) for x in (9.6,11.7,13.9)]
ev('s05',1.5,paper())
ev('s06',.1,tick());[ev('s06',3.2+i*.29,step(),.5) for i in range(int((12.6-3.2)/.29))];[ev('s06',13.0+i*.5,step(),1.0) for i in range(3)]
[ev('s07',.2+i*.42,step(),.7) for i in range(5)]
ev('s08',4.9,blip(900));[ev('s08',x,blip(1300)) for x in (7.4,9.3,11.8)]
ev('s09',4.6,chime());ev('s09',10.5,rumble(1.6),.8);ev('s09',10.6,whoosh(.8,600,4000));ev('s09',12.6,chime());ev('s09',16.8,whoosh(1.4,200,2000),1.2);ev('s09',18.0,boom(),.8);ev('s09',20.3,chime())
ev('s10',.1,tick());ev('s10',6.2,clunk());ev('s10',7.2,crackle(2.9),.8);ev('s10',10.1,whoosh(2.5,150,1800),1.3);ev('s10',12.4,whoosh(.6,1000,5000),.6);ev('s10',14.8,whoosh(1.2,300,3000))
ev('s11',0,whoosh(1.0,300,3000))
ev('s12',.1,tick())
ev('s13',4.4,whoosh(.8,400,3000),1.2);ev('s13',5.2,boom(1.8),.7)
ev('s14',.68,tick());ev('s14',1.88,tick());ev('s14',3.09,boom(),1.1);ev('s14',16.0,ping())
ev('s15',3.6,sting())
for t0,sig,g in E: put(sfx,sig,t0,g)
# ambience wind for city/edge scenes
wind=lowp(noise(total),500)*.05
amb=np.zeros(N,np.float32)
for sc in ['s02','s03','s04','s05','s06','s07','s08']:
    s=[x for x in tl['scenes'] if x['id']==sc][0];i=int((HOOK+s['start'])*SR);j=int((HOOK+s['start']+s['dur'])*SR);amb[i:j]=wind[i:j]
# ---- music bed ----
CH={'A':[220,261.6,329.6],'F':[174.6,220,261.6],'C':[196,261.6,329.6],'G':[196,246.9,293.7],'Dm':[146.8,220,293.7],'E':[164.8,207.7,246.9]}
prog=['A','F','C','G']
mood={'hook':.45,'s02':.9,'s03':.6,'s04':.55,'s05':.65,'s06':.85,'s07':.6,'s08':.7,'s09':1.0,'s10':.8,'s11':1.0,'s12':.55,'s13':.5,'s14':.55,'s15':.9}
t=np.arange(N)/SR;music=np.zeros(N,np.float32);beat=4.0
for k in range(int(total/beat)+1):
    c=CH[prog[k%4]];i0=int(k*beat*SR);i1=min(N,int((k+1)*beat*SR+SR));tt_=t[i0:i1]-k*beat
    e=np.minimum(1,tt_/.8)*np.minimum(1,np.maximum(0,(beat+1-tt_))/1.0)
    s=np.zeros_like(tt_)
    for f in c:
        s+=np.sin(2*np.pi*f*tt_+0.3*np.sin(2*np.pi*5*tt_))+.35*np.sin(2*np.pi*2*f*tt_)+.12*np.sin(2*np.pi*3*f*tt_)
    s+=.6*np.sin(2*np.pi*c[0]/2*tt_)
    music[i0:i1]+=(s*e*.03).astype(np.float32)
music=lowp(music,2500)
# pulse for energetic scenes
pulse=np.zeros(N,np.float32);kick=(np.sin(2*np.pi*(55+60*np.exp(-tt(.3)*25))*tt(.3))*np.exp(-tt(.3)*10)*.35).astype(np.float32)
# mood gain curve
gain=np.full(N,mood['hook'],np.float32)
for s in tl['scenes']:
    i=int((HOOK+s['start'])*SR);j=int((HOOK+s['start']+s['dur'])*SR);gain[i:j]=mood[s['id']]
    if s['id'] in ('s09','s11'):
        for b in np.arange(0,s['dur'],.5):put(pulse,kick,HOOK+s['start']+b,1)
# silence music during "zero" + wake moment
s14=[x for x in tl['scenes'] if x['id']=='s14'][0];a=int((HOOK+s14['start']+2.9)*SR);b=int((HOOK+s14['start']+6.2)*SR);gain[a:b]=0
gain=lowp(gain,1.5)
# duck under VO
vo_env=lowp(np.abs(vo),4);duck=1-.55*np.minimum(1,vo_env*12)
music=music*gain*duck;pulse=pulse*duck
# hook part: keep original mix for 0..HOOK
mix=vo*1.15+sfx+amb+music+pulse*.6
mix[:len(hook)][:int(HOOK*SR)]+=hook[:int(HOOK*SR)]
peak=np.max(np.abs(mix));print('peak',peak)
mix=np.tanh(mix*1.1/max(1,peak*0.9)).astype(np.float32)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ac','2','full_mix.wav'],input=mix.tobytes(),check=True)
print('wrote full_mix.wav',round(len(mix)/SR,2),'s')
