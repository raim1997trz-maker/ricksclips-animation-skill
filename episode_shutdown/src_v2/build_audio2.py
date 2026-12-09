import json, subprocess, numpy as np
SR=48000
tl=json.load(open('timeline.json'))
HOOK=0.0
def load(f):
    raw=subprocess.check_output(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'])
    return np.frombuffer(raw,dtype=np.float32).copy()
total=tl['total']+.3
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

SC={s['id']:s for s in tl['scenes']}
CL={c['id']:c for c in tl['clips']}
def T0(sc): return SC[sc]['start']
def Ss(sc,cid,i): return T0(sc)+SC[sc]['clips'][cid][2][i]
import re
def Wd(cid,word,n=0):
    c=CL[cid];k=0
    for w,t in c['words']:
        if re.sub('[^A-Z0-9]','',w)==word:
            if k==n: return c['start']+t
            k+=1
    raise Exception(cid+word)
E=[]
def ev(t,sig,g=1.0): E.append((t,sig,g))
def arp():
    out=np.zeros(int(2.2*SR),np.float32)
    for i,f in enumerate([523.3,659.3,784,1046.5]):
        s=chime()*.9;i0=int(i*.14*SR);out[i0:i0+len(s)]+=s[:len(out)-i0] if i0+len(s)>len(out) else s
    return out
def glitch(d):
    t=tt(d);sq=np.sign(np.sin(2*np.pi*90*t))*(np.sin(2*np.pi*13*t)>0)
    return (bp(noise(d),1500,6000)*.3+sq*.08).astype(np.float32)*np.minimum(1,(d-t)/.05)
# s00 loading + flyover
ev(.3,arp(),.9);ev(2.9,whoosh(2.4,200,2000),1.0)
# s01 hook
h=T0('s01')
ev(h+.1,chime(),.9);ev(h+.1,whoosh(.6,800,5000),.6)
for x in (2.2,2.75,3.3): ev(h+x,blip(700),1.2);ev(h+x,whoosh(.4,1500,6000),.5)
dl=Wd('01','DELETION');ev(dl-.25,beep(660,.18),1.4);ev(dl-.05,beep(660,.18),1.4);ev(dl+.05,boom(1.5),.6)
ev(Ss('s01','01',3),glitch(1.5),1.0)
yS=h+SC['s01']['clips']['01'][2][4]+.4;ev(yS,rumble(4),.7);ev(yS+.2,crackle(3.5),.6)
ev(Ss('s01','01',6),glitch(1.4),1.0);ev(h+12.3,boom(),1.2);ev(h+12.9,sting(),1.0)
# s02
ev(Ss('s02','02',1)+.45,whoosh(.5,600,3000),.7)
for i in range(10): ev(Ss('s02','02',4)+.4+i*.25,blip(900+i*60),.5)
ev(Wd('02','FROZEN'),tick(),1.0)
# s03
ev(Ss('s03','03',5)+.05,boom())
# s04
ev(Ss('s04','04',0),rumble(14),.5)
for k in range(3): ev(Wd('04','GONE',k)-.1,whoosh(1.4,300,2500),.9)
# s05
ev(Ss('s05','05',0)+.2,paper());ev(Ss('s05','05',1),paper(),.7)
# s06 run + footsteps
t6=T0('s06');ev(t6+.1,tick())
st=Ss('s06','06',3)
x=t6+3.4
while x<st: ev(x,step(),.5); x+=.29
ft=Ss('s06','06',4)
for i in range(4): ev(ft-.6+i*.45,step(),1.0)
t7=T0('s07')
for i in range(5): ev(t7+.2+i*.42,step(),.7)
# s08 map
ev(Ss('s08','08a',2),blip(900))
for i in range(3): ev(Ss('s08','08a',3+i),blip(1300))
# s09
c9=lambda i:Ss('s09','09',i)
ev(c9(0)+2.7,chime());ev(c9(3)+.3,rumble(1.6),.8);ev(c9(3)+.4,whoosh(.8,600,4000));ev(c9(3)+2.0,chime())
ev(c9(6),whoosh(1.4,200,2000),1.2);ev(c9(7)-.2,boom(),.8);ev(c9(8)-.4,chime())
# s10
t10=T0('s10');a=lambda i:Ss('s10','10a',i)
ev(t10+.1,tick());ev(a(1)+.6,clunk());ev(a(2),crackle(a(4)-a(2)),.8);ev(a(4),whoosh(2.5,150,1800),1.3);ev(Ss('s10','10b',0)+.9,whoosh(.6,1000,5000),.6);ev(t10+SC['s10']['dur']-1.2,whoosh(1.2,300,3000))
ev(T0('s11'),whoosh(1.0,300,3000))
ev(T0('s12')+.1,tick())
ps=Ss('s13','13a',2)+.2;ev(ps+.2,whoosh(.8,400,3000),1.2);ev(ps+1.0,boom(1.8),.7)
for i in range(3): ev(Ss('s14','14a',i),tick(),1.3)
ev(Ss('s14','14a',2)+.4,boom(),1.1);ev(Ss('s14','14c',0)-.2,ping())
ev(Ss('s15','15',1),sting())
for t0,sig,g in E: put(sfx,sig,t0,g)
wind=lowp(noise(total),500)*.05
amb=np.zeros(N,np.float32)
for sc in ['s01','s02','s03','s04','s05','s06','s07','s08']:
    s=SC[sc];i=int(s['start']*SR);j=int((s['start']+s['dur'])*SR);amb[i:j]=wind[i:j]
# town chatter-less birds for day scenes
def birds(d):
    out=np.zeros(int(d*SR),np.float32)
    for _ in range(int(d*1.2)):
        i=rng.integers(0,len(out)-SR);f=rng.uniform(2500,4200);tb=tt(.12)
        out[i:i+len(tb)]+=np.sin(2*np.pi*(f+800*np.sin(2*np.pi*18*tb))*tb)*np.exp(-tb*25)*.05
    return out
for sc in ['s00','s01','s02']:
    s=SC[sc];put(amb,birds(s['dur']),s['start'],1.0)
CH={'A':[220,261.6,329.6],'F':[174.6,220,261.6],'C':[196,261.6,329.6],'G':[196,246.9,293.7]}
prog=['A','F','C','G']
mood={'s00':1.0,'s01':.45,'s02':.9,'s03':.6,'s04':.55,'s05':.65,'s06':.85,'s07':.6,'s08':.7,'s09':1.0,'s10':.8,'s11':1.0,'s12':.55,'s13':.5,'s14':.55,'s15':.9}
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
pulse=np.zeros(N,np.float32);kick=(np.sin(2*np.pi*(55+60*np.exp(-tt(.3)*25))*tt(.3))*np.exp(-tt(.3)*10)*.35).astype(np.float32)
gain=np.zeros(N,np.float32)
for s in tl['scenes']:
    i=int(s['start']*SR);j=int((s['start']+s['dur'])*SR);gain[i:j]=mood[s['id']]
    if s['id'] in ('s09','s11'):
        for b in np.arange(0,s['dur'],.5):put(pulse,kick,s['start']+b,1)
# music drops out on the deletion message and on the zero/wake moment
a=int((dl-.3)*SR);b=int((dl+1.5)*SR);gain[a:b]=.1
a=int(Ss('s14','14a',2)*SR);b=int(Ss('s14','14b',0)*SR);gain[a:b]=0
gain=lowp(gain,1.5)
vo_env=lowp(np.abs(vo),4);duck=1-.55*np.minimum(1,vo_env*12)
music=music*gain*duck;pulse=pulse*duck
mix=vo*1.15+sfx+amb+music+pulse*.6
peak=np.max(np.abs(mix));print('peak',peak)
mix=np.tanh(mix*1.1/max(1,peak*0.9)).astype(np.float32)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ac','2','full_mix.wav'],input=mix.tobytes(),check=True)
print('wrote full_mix.wav',round(len(mix)/SR,2),'s')
