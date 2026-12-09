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
import noisereduce as nr
for c in tl['clips']:
    a_=load(c['file']);a_=nr.reduce_noise(y=a_,sr=SR,stationary=True,prop_decrease=.85).astype(np.float32)
    put(vo,a_,HOOK+c['start'],1.0)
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
    t=tt(d);e=np.sin(np.pi*t/d)**2;return bp(noise(d),min(lo,300),min(hi,1800))*e*0.35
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
def paper(): t=tt(.5);return bp(noise(.5),600,2500)*np.exp(-t*8)*.25
def blip(f=1200): t=tt(.18);return (np.sin(2*np.pi*(f+f*t*3)*t)*np.exp(-t*20)*.25).astype(np.float32)
def sting():
    t=tt(2.5);s=sum(np.sin(2*np.pi*f*t) for f in [220,277.2,329.6,440]);return (s*np.exp(-t*1.2)*np.minimum(1,t/.02)*.12).astype(np.float32)



SC={s['id']:s for s in tl['scenes']}
def T0(sc): return SC[sc]['start']
def Ss(sc,cid,i): return T0(sc)+SC[sc]['clips'][cid][2][i]
def Ee(sc,cid): c=SC[sc]['clips'][cid];return T0(sc)+c[0]+c[1]
E=[]
def ev(t,sig,g=1.0): E.append((t,sig,g))
def ding():
    t=tt(1.8);a=sum(np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,k in [(880,2.5),(1760,4),(2640,6)])*.2
    b=np.zeros_like(a);i=int(.35*SR);t2=t[:len(a)-i];b[i:]=sum(np.sin(2*np.pi*f*t2)*np.exp(-t2*k) for f,k in [(698.5,2.5),(1397,4),(2095,6)])*.2
    return (a+b).astype(np.float32)
def slide(d=.9): t=tt(d);return (bp(noise(d),150,900)*np.sin(np.pi*t/d)**2*.6+np.sin(2*np.pi*60*t)*.05).astype(np.float32)
def slam(): return (boom(1.2)*.6+clunk()[:int(1.2*SR)].tolist().__len__()*0).astype(np.float32) if False else (np.concatenate([clunk(),np.zeros(int(.9*SR),np.float32)])+boom(1.2)*.5).astype(np.float32)
def heartbeat(d):
    out=np.zeros(int(d*SR),np.float32);k=(np.sin(2*np.pi*50*tt(.18))*np.exp(-tt(.18)*25)*.8).astype(np.float32)
    x=0.0
    while x<d-.5:
        i=int(x*SR);out[i:i+len(k)]+=k;j=int((x+.28)*SR);out[j:j+len(k)]+=k*.7;x+=.85
    return out
def bubble(d):
    out=lowp(noise(d),300)*.15
    for _ in range(int(d*6)):
        i=rng.integers(0,int(d*SR)-3000);f=rng.uniform(200,600);tb=tt(.06);out[i:i+len(tb)]+=np.sin(2*np.pi*f*(1+tb*8)*tb)*np.exp(-tb*40)*.25
    return out.astype(np.float32)
def splash(): t=tt(.9);return (bp(noise(.9),300,4000)*np.exp(-t*5)*.8).astype(np.float32)
def creak(): t=tt(.8);return (np.sin(2*np.pi*(180+60*np.sin(2*np.pi*3*t))*t)*.12*np.sin(np.pi*t/.8)+bp(noise(.8),600,1500)*.1).astype(np.float32)
def shimmer(): t=tt(1.6);return (sum(np.sin(2*np.pi*f*t)*np.exp(-t*2) for f in [2093,2637,3136,3951])*.06*np.minimum(1,t/.3)).astype(np.float32)
def glitch(d):
    t=tt(d);f=300+200*np.sign(np.sin(2*np.pi*7*t));sq=np.sin(2*np.pi*f*t)*(np.sin(2*np.pi*11*t)>0)
    return (lowp((sq*.07).astype(np.float32),2500)*np.minimum(1,(d-t)/.05)*np.minimum(1,t/.02)).astype(np.float32)
def steps(t0,t1,dt,g=.6):
    x=t0
    while x<t1: ev(x,step(),g); x+=dt
def knock(): 
    out=np.zeros(int(.8*SR),np.float32);k=(np.sin(2*np.pi*95*tt(.12))*np.exp(-tt(.12)*30)*.9+lowp(noise(.12),1500)*np.exp(-tt(.12)*45)*.5).astype(np.float32)
    for i in range(3): j=int(i*.27*SR);out[j:j+len(k)]+=k
    return out
def stomp(): return (boom(1.0)*.45).astype(np.float32)

def tweet():
    d=.25;t=tt(d);f=2400+900*np.sin(2*np.pi*12*t);return (np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*t/d)**2*.05).astype(np.float32)
def birds(a,b,rate=1.2):
    x=a
    while x<b-.5:
        for k in range(int(rng.integers(2,4))): ev(x+k*.18,tweet(),rng.uniform(.5,1))
        x+=rng.uniform(.6,1.6)/rate
def wind(d): t=tt(d);return (bp(noise(d),150,600)*(.6+.4*np.sin(2*np.pi*.15*t))*np.minimum(1,t/1.5)*np.minimum(1,(d-t)/1.5)*.25).astype(np.float32)
def murmur(d): t=tt(d);return (bp(noise(d),250,900)*(.7+.3*np.sin(2*np.pi*.4*t))*np.minimum(1,t/1)*np.minimum(1,(d-t)/1)*.12).astype(np.float32)
def grow(d=1.2): t=tt(d);return (np.sin(2*np.pi*np.cumsum(90+260*t/d)/SR)*np.sin(np.pi*t/d)*.25).astype(np.float32)
def down(d=1.2): t=tt(d);return (np.sin(2*np.pi*np.cumsum(600*np.exp(-t*3)+40)/SR)*np.exp(-t*1.5)*.25).astype(np.float32)
def crunch():
    out=np.zeros(int(.6*SR),np.float32)
    for k in range(5):
        i=int(k*.11*SR);s=bp(noise(.06),900,1800)*np.exp(-tt(.06)*60)*.6;out[i:i+len(s)]+=s
    return out
def tickb(): return blip(900)
def sc(i): return 'c%d'%i
# intro
ev(0,lowp(noise(13.5),120)*np.float32(.3),1.0)
s0=lambda i:Ss('s00','01',i)
for i in [0,1,3,4]: ev(s0(i),blip(700+i*120),.9)
tt0=Ee('s00','01')+.4;ev(tt0,boom(),1.1);ev(tt0+.05,sting(),1.0)
t1=T0('s01');ev(t1+.3,chime(),.8);ev(t1+3.1,whoosh(.8),.6);steps(t1+3.4,Ss('s01','02',2)+1.2,.5,.25)
ev(Ss('s01','03',0),paper(),1.0);ev(Ss('s01','03',3),sting(),.6);ev(Ss('s01','03',5),sting(),1.0);ev(Ss('s01','03',5),glitch(1.2),.6)
# book intro + door travel for every creature
for i in range(1,9):
    a=Ss(sc(i),'%da'%i,0);e=Ee(sc(i),'%da'%i);ev(a-.5,paper(),1.0);ev(e+.05,whoosh(1.0),1.0);ev(e+.9,boom(1.4),.5);ev(e+.95,shimmer(),1.0)
# c1
b=lambda k:Ss('c1','1b',k);c=lambda k:Ss('c1','1c',k);d=lambda k:Ss('c1','1d',k);e_=lambda k:Ss('c1','1e',k)
t0=Ee('c1','1a')+1;steps(t0,b(1)+1.5,.5,.35)
FZ=[[b(2)+1.0,c(0)+.5],[d(0)+.7,d(0)+1.3],[d(1)+.2,d(1)+.8],[d(2)-.7,d(2)-.1],[d(3)+.9,d(3)+1.5]]
for k,(a,z) in enumerate(FZ): ev(a,glitch(z-a),.7);ev(z,boom(1.2),.35+.12*k);ev(z,sting(),.3+.15*k)
steps(e_(1),T0('c1')+SC['c1']['dur']-.5,.6,.15)
# c2
T2=T0('c2');birds(Ee('c2','2a')+1,T2+SC['c2']['dur'],1.2)
b=lambda k:Ss('c2','2b',k);steps(Ee('c2','2a')+1,b(2),.5,.35);ev(Ss('c2','2d',0),sting(),.5)
ev(Ss('c2','2e',2)+.3,blip(1000),.9);ev(Ss('c2','2f',0),blip(1100),.9);ev(Ss('c2','2g',0),blip(1100),.9);ev(Ss('c2','2g',0)+.3,sting(),1.1);ev(Ss('c2','2g',0)+.3,boom(1.5),.6)
h0=Ss('c2','2h',0);steps(h0,T2+SC['c2']['dur']-.3,.2,.8)
# c3
T3=T0('c3');ev(Ee('c3','3a')+1,wind(SC['c3']['dur']-Ee('c3','3a')+T3-1),1.0);ev(Ss('c3','3b',3),sting(),.5)
ev(Ss('c3','3c',0)-.1,shimmer(),.6);ev(Ss('c3','3d',1),sting(),.7);steps(Ss('c3','3d',2),Ee('c3','3d'),.5,.35)
# c4
T4=T0('c4');b=lambda k:Ss('c4','4b',k);c=lambda k:Ss('c4','4c',k);d=lambda k:Ss('c4','4d',k);e_=lambda k:Ss('c4','4e',k)
x=Ee('c4','4a')+1.2
while x<c(0): ev(x,glitch(.25),.5); x+=rng.uniform(.9,2.0)
x=c(0)
while x<c(2): ev(x,stomp(),.9); x+=.8
ev(c(3),sting(),.8)
for k in range(5): ev(d(0)+.3+k*.12,clunk(),.6)
ev(d(0)+.2,shimmer(),1.0);ev(d(1)+.1,slide(.8),1.0);ev(d(1)+.8,clunk(),.8);x=d(2)
while x<d(3): ev(x,stomp(),.7); x+=.8
ev(d(3)+.1,glitch(.5),.8);ev(d(3)+.1,boom(1.2),.5);ev(e_(1),sting(),.6);steps(e_(2),T4+SC['c4']['dur']-.6,.75,.35)
# c5
T5=T0('c5');c=lambda k:Ss('c5','5c',k);d=lambda k:Ss('c5','5d',k);e_=lambda k:Ss('c5','5e',k);b=lambda k:Ss('c5','5b',k)
birds(Ee('c5','5a')+1,c(2),1.0);ev(Ee('c5','5a')+1,wind(SC['c5']['dur']-6),.7)
for x in [b(3),c(0),c(1),c(2)+.8,d(0),d(1)+.5,e_(1)]: ev(x,tickb(),1.2)
ev(c(3),boom(2.0),1.0);ev(c(3),sting(),1.0);ev(d(0),sting(),.8)
ev(e_(0)+.05,whoosh(.7),1.0);ev(e_(0)+.85,whoosh(.7),1.0);ev(e_(2),whoosh(.6,200,1200),1.2);ev(e_(3),ding(),.8)
# c6
T6=T0('c6');c=lambda k:Ss('c6','6c',k);d=lambda k:Ss('c6','6d',k);e_=lambda k:Ss('c6','6e',k)
ev(Ee('c6','6a')+1,lowp(noise(SC['c6']['dur']-5),90)*np.float32(.5),1.0);steps(Ee('c6','6a')+1,Ss('c6','6b',2),.6,.15)
x=c(0)
while x<e_(1)+3: ev(x,glitch(.15),.18); x+=rng.uniform(.3,.8)
ev(c(3)-.2,sting(),.9);ev(c(3)-.2,boom(1.5),.6)
ev(d(3),heartbeat(e_(1)+1.5-d(3)),1.4);ev(e_(0),sting(),.6)
# c7
T7=T0('c7');ev(Ee('c7','7a')+1,murmur(SC['c7']['dur']-6),1.0);c=lambda k:Ss('c7','7c',k);d=lambda k:Ss('c7','7d',k);e_=lambda k:Ss('c7','7e',k)
ev(c(1)+.3,blip(800),.7)
ev(c(2)-.1,blip(1200),1.0);ev(c(2),shimmer(),1.2);ev(c(2),clunk(),.6)
ev(c(3)-.1,blip(1200),1.0);ev(c(3),whoosh(.6),1.0)
ev(c(4)-.1,blip(1200),1.0);ev(c(4),glitch(.6),.9);ev(c(4),boom(1.2),.5)
steps(d(1),d(2)-.2,.2,.7);ev(d(3)+.3,clunk(),1.0);ev(d(3)+.35,down(),1.2)
ev(e_(0)+.1,chime(),.6);ev(e_(0)+.75,clunk(),.6);ev(Ee('c7','7e')+.3,blip(900),.9)
# c8
T8=T0('c8');birds(Ee('c8','8a')+1,T8+SC['c8']['dur'],1.3);b=lambda k:Ss('c8','8b',k);d=lambda k:Ss('c8','8d',k);f=lambda k:Ss('c8','8f',k)
steps(b(0),f(1),.5,.3);ev(d(2),grow(),.8);ev(d(3),grow(),1.0);ev(Ee('c8','8e')+.2,grow(2.0),1.3);ev(Ee('c8','8e')+.2,rumble(2),.6)
x=f(0)
while x<f(1): ev(x,stomp(),1.0); x+=1.0
ev(Ss('c8','8g',0)+.1,crunch(),1.2)
# outro
T9=T0('s9');ev(Ss('s9','9a',1)+1,paper(),1.0);ev(Ss('s9','9b',0),sting(),.8);ev(Ss('s9','9b',1),boom(1.5),.6)
on=Ss('s9','9d',2)-.2
for i in range(8): ev(on+i*.18,clunk(),.5)
ev(on,sting(),1.0);ev(Ee('s9','9d')+.3,boom(),1.0)
for t0,sig,g in E: put(sfx,sig,t0,g)
amb=np.zeros(N,np.float32)
t=np.arange(N)/SR
def pad(chords,beat,amp):
    m=np.zeros(N,np.float32)
    for k in range(int(total/beat)+1):
        cc=chords[k%len(chords)];i0=int(k*beat*SR);i1=min(N,int((k+1)*beat*SR+SR));tt_=t[i0:i1]-k*beat
        e=np.minimum(1,tt_/.6)*np.minimum(1,np.maximum(0,(beat+1-tt_))/1.0);s=np.zeros_like(tt_)
        for f_ in cc: s+=np.sin(2*np.pi*f_*tt_+0.3*np.sin(2*np.pi*5*tt_))+.3*np.sin(2*np.pi*2*f_*tt_)
        m[i0:i1]+=(s*e*amp).astype(np.float32)
    return lowp(m,2500)
eerie=pad([[220,261.6,329.6],[174.6,220,261.6],[146.8,174.6,220],[164.8,207.7,246.9]],5.0,.028)
mz=np.zeros(N,np.float32);beat=.42;prog=[[261.6,329.6,392,493.9],[220,261.6,329.6,392],[293.7,349.2,440,523.3],[196,246.9,293.7,349.2]]
for k in range(int(total/beat)):
    cc=prog[(k//8)%4];f_=cc[[0,2,1,3,2,1,3,2][k%8]]*2;i0=int(k*beat*SR);tb=tt(.4)
    n=(np.sin(2*np.pi*f_*tb)+.3*np.sin(2*np.pi*2*f_*tb))*np.exp(-tb*6)*.05
    if k%2==0:n+=np.sin(2*np.pi*cc[0]/2*tb)*np.exp(-tb*4)*.07
    j=min(N,i0+len(n));mz[i0:j]+=n[:j-i0]
chase=np.zeros(N,np.float32);kick=(np.sin(2*np.pi*(55+60*np.exp(-tt(.3)*25))*tt(.3))*np.exp(-tt(.3)*10)*.35).astype(np.float32)
for a_,b_ in [(h0,T2+SC['c2']['dur']),(Ss('c4','4c',0),Ss('c4','4c',2)),(Ss('c7','7d',1),Ss('c7','7d',3))]:
    x=a_
    while x<b_: put(chase,kick,x,1); x+=.3
def gcurve(spec):
    g=np.zeros(N,np.float32)
    for a_,b_,v in spec: g[int(a_*SR):int(b_*SR)]=v
    return lowp(g,1.2)

SE=lambda s:(T0(s)+(Ee(s,s[1]+'a')+1 if s.startswith('c') else 0),T0(s)+SC[s]['dur'])
gm=gcurve([(SE('c2')[0],Ss('c2','2g',0),.45),(SE('c5')[0],Ss('c5','5c',2),.4),(Ss('c5','5e',3),SE('c5')[1],.35),(SE('c8')[0],Ss('c8','8f',0),.45)])
ge=gcurve([(0,T0('c2'),.8),(Ss('c2','2g',0),T0('c5'),.8),(Ss('c5','5c',2),Ss('c5','5e',3),.9),(T0('c6'),T0('c6')+6,.6),(Ss('c6','6c',0),T0('c8'),.5),(Ss('c8','8f',0),N/SR,.9)])
FZ=[[Ss('c1','1b',2)+1.0,Ss('c1','1c',0)+.5],[Ss('c1','1d',0)+.7,Ss('c1','1d',0)+1.3],[Ss('c1','1d',1)+.2,Ss('c1','1d',1)+.8],[Ss('c1','1d',2)-.7,Ss('c1','1d',2)-.1],[Ss('c1','1d',3)+.9,Ss('c1','1d',3)+1.5]]
fzg=np.ones(N,np.float32)
for a_,z_ in FZ: fzg[int(a_*SR):int(z_*SR)]=0
vo_env=lowp(np.abs(vo),4);duck=1-.55*np.minimum(1,vo_env*12)
music=(mz*gm+eerie*ge)*duck*fzg;chase=chase*duck
mix=vo*1.15+sfx+amb+music+chase*.6
peak=np.max(np.abs(mix));print('peak',peak)
from scipy.ndimage import maximum_filter1d
env_=maximum_filter1d(np.abs(mix),size=int(.01*SR));thr=.6;g=np.minimum(1,thr/np.maximum(env_,1e-6))
g=lfilter([1-np.exp(-1/(.08*SR))],[1,-np.exp(-1/(.08*SR))],g).astype(np.float32);g=np.minimum(g,np.minimum(1,thr/np.maximum(env_,1e-6))*1.0+0)
mix=(mix*g);mix=lowp(mix,13000);mix=(mix/np.max(np.abs(mix))*.95).astype(np.float32)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ac','2','full_mix.wav'],input=mix.tobytes(),check=True)
print('wrote full_mix.wav',round(len(mix)/SR,2),'s')
