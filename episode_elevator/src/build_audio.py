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
        i=rng.integers(0,len(out)-2000);out[i:i+1500]+=bp(noise(1500/SR),500,2500)*np.exp(-np.arange(1500)/200)*rng.uniform(.2,.6)
    return out
def rumble(d): t=tt(d);return lowp(noise(d),120)*np.minimum(1,t/1)*np.minimum(1,(d-t)/1)*1.2
def clunk(): t=tt(.3);return (np.sin(2*np.pi*120*t)*np.exp(-t*25)*0.7+bp(noise(.3),800,3000)*np.exp(-t*40)*.3).astype(np.float32)
def ping(): return np.concatenate([beep(988,.12),np.zeros(int(.04*SR),np.float32),beep(1319,.22)])*1.4
def paper(): t=tt(.5);return bp(noise(.5),600,2500)*np.exp(-t*8)*.25
def blip(f=1200): t=tt(.18);return (np.sin(2*np.pi*(f+f*t*3)*t)*np.exp(-t*20)*.25).astype(np.float32)
def sting():
    t=tt(2.5);s=sum(np.sin(2*np.pi*f*t) for f in [220,277.2,329.6,440]);return (s*np.exp(-t*1.2)*np.minimum(1,t/.02)*.12).astype(np.float32)


SC={s['id']:s for s in tl['scenes']}
CL={c['id']:c for c in tl['clips']}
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
def splash(): t=tt(.9);return (bp(noise(.9),200,1800)*np.exp(-t*5)*.8).astype(np.float32)
def creak(): t=tt(.8);return (np.sin(2*np.pi*(180+60*np.sin(2*np.pi*3*t))*t)*.12*np.sin(np.pi*t/.8)+bp(noise(.8),600,1500)*.1).astype(np.float32)
def shimmer(): t=tt(1.6);return (sum(np.sin(2*np.pi*f*t)*np.exp(-t*2) for f in [2093,2637,3136,3951])*.06*np.minimum(1,t/.3)).astype(np.float32)
def glitch(d):
    t=tt(d);f=300+200*np.sign(np.sin(2*np.pi*7*t));sq=np.sin(2*np.pi*f*t)*(np.sin(2*np.pi*11*t)>0)
    return (lowp((sq*.07).astype(np.float32),2500)*np.minimum(1,(d-t)/.05)*np.minimum(1,t/.02)).astype(np.float32)
def steps(t0,t1,dt,g=.6):
    x=t0
    while x<t1: ev(x,step(),g); x+=dt
# ---- s00 hook
h=T0('s00');s0=lambda i:Ss('s00','01',i)
ev(h,lowp(noise(14),120)*np.float32(.3),1.0)
pr=s0(4)+.25;spin=pr+.5
ev(pr,blip(1600),1.6);ev(pr+.02,clunk(),.8);ev(spin,rumble(3.5),1.0);ev(spin,glitch(2.2),.8)
for i in range(6): ev(spin+i*.33,beep(520 if i%2 else 440,.15),1.3)
for a in [.35,.75,1.15,1.55]: ev(spin+a,whoosh(.3,800,5000),.8)
ev(spin+2,boom(),1.2);ev(spin+2.1,sting(),1.0)
# ---- s01 lobby
t1=T0('s01');ev(t1+.3,chime(),.8);ev(t1+3.6,whoosh(.8,800,5000),.6)
ev(Ss('s01','02',8)+.3,chime(),.5)
ev(Ss('s01','03c',0)+.4,glitch(.8),.7)
ev(Ss('s01','03d',3),sting(),.7);ev(Ss('s01','03d',4)+.3,glitch(1.6),.6);ev(Ss('s01','03d',4)+.3,boom(2),.6)
ev(T0('s01')+SC['s01']['dur']-1.5,ding(),1.0);ev(T0('s01')+SC['s01']['dur']-1.4,slide(),1.0)
# ---- s02 office
t2=T0('s02');ev(t2+2.0,ding());ev(t2+2.2,slide())
steps(Ss('s02','02' if False else '04a',0),Ss('s02','04a',3),.45,.4);steps(Ss('s02','04a',3),Ss('s02','04a',7),.36,.5)
ev(Ss('s02','04a',7),sting(),.6);ev(Ss('s02','04a',11),boom(1.5),.5)
steps(Ss('s02','04b',0)+.5,Ss('s02','04b',2)+1.5,.42,.45)
ev(Ss('s02','04b',2),ding(),.9);ev(Ss('s02','04c',0)-.2,crackle(4),.25)
ev(T0('s02')+SC['s02']['dur']-1.2,slide(),.8)
# ---- s03 kitchen
t3=T0('s03');ev(t3+1.4,ding());ev(t3+1.6,slide())
ev(t3,bubble(SC['s03']['dur']),.7)
ev(Ss('s03','05a',4),sting(),.6);ev(Ss('s03','05b',0)-.1,boom(2),.9)
c=lambda i:Ss('s03','05c',i)
steps(c(0),c(0)+.9,.2,.8);steps(c(1),c(1)+.9,.2,.8)
for k in range(4): ev(c(2)+k*.9,step(),1.6)
ev(c(3)+.8,creak(),1.0)
thr=Ee('s03','05c');ev(thr,whoosh(.8,500,4000),1.0);ev(thr+1.35,splash(),1.0)
dash=thr+1.6;shut=dash+1.8;steps(dash,shut,.2,.8);ev(shut,slide(),1.0);ev(shut+.6,clunk(),.8)
# ---- ballroom
tB0=T0('sB');bS=lambda cid,i:Ss('sB',cid,i)
stopB=bS('BA',6)+.5;lookB=bS('BA',8)+.2;restartB=Ee('sB','BB')+1.6;lopenB=bS('BC',2)-.2;inTB=bS('BC',2)+2.9;shutB=inTB+.8
ev(tB0+1.4,ding(),.8);ev(tB0+1.6,slide(),.8);ev(tB0+6.5,slide(),.6)
def scratch(): t=tt(.45);return (bp(noise(.45),800,5000)*np.exp(-t*6)*.7+np.sin(2*np.pi*(900-1500*t)*t)*np.exp(-t*8)*.25).astype(np.float32)
ev(stopB-.05,scratch(),1.2);ev(stopB+.9,boom(1.6),.7);ev(lookB,sting(),1.0);ev(lookB,creak(),1.2);ev(lookB+.4,creak(),.9)
ev(lookB+.5,heartbeat(restartB-lookB-.5),.9)
ev(restartB-.6,clunk(),.5);ev(lopenB,ding(),1.0);ev(lopenB+.1,slide(),.9);ev(shutB,slide(),.9);ev(shutB+.7,clunk(),.8)
steps(tB0+2.4,stopB+2.5,.55,.35);steps(bS('BC',0),inTB,.3,.5)
# ---- s04 library
t4=T0('s04');ev(t4+1.4,ding(),.6);ev(t4+1.6,slide(),.7)
ev(Ss('s04','06a',1),whoosh(1.2,2500,7000),.5)
run0=Ee('s04','06b')+.1;ev(Ss('s04','06a',4),heartbeat(run0-Ss('s04','06a',4)),1.0)
for k in range(5): ev(Ss('s04','06a',4)+[0,.6,1.2][k] if k<3 else Ss('s04','06a',5)+(k-3)*.6,step(),.25)
bk=Ee('s04','06a')+.4;ev(bk+.4,clunk(),1.3)
pg=Ss('s04','06b',1)+.6;ev(pg,ping(),1.4);ev(pg+.3,sting(),1.0)
steps(run0,run0+2.2,.2,.9);ev(run0+2.4,slide(.7),1.0);ev(run0+3.1,clunk(),1.2)
# ---- s05 mirror
t5=T0('s05');ev(t5+.9,ding(),.8);ev(t5+1.0,slide(),.8)
st=Ee('s05','07a')+.1;ev(st,shimmer(),1.4);ev(st,glitch(1.2),.4)
c7=lambda i:Ss('s05','07c',i);crash=Ee('s05','07c')+.6
steps(c7(0)+.2,crash,.19,.8);ev(Ss('s05','07f',2),glitch(1.5),.6);ev(Ss('s05','07f',2),sting(),.7);ev(crash,clunk(),1.6);ev(crash,boom(1.2),.6)
bOpen=crash+1.2;ev(bOpen-.2,ding(),1.0);ev(bOpen,slide(),.9)
steps(Ss('s05','07d',1),Ss('s05','07d',2)+.6,.42,.45);ev(Ee('s05','07d'),slide(),.8)
# ---- s06 lobby
t6=T0('s06');ev(t6+.1,ding(),.9);ev(t6+.2,slide(),.8)
lo=Ss('s06','08c',1);ev(Ss('s06','08e',0),paper(),1.2);ev(Ss('s06','08e',1),paper(),.8);ev(Ss('s06','08e',3),sting(),1.0);ev(Ss('s06','08e',3),boom(1.5),.5);ev(lo,blip(700),1.2);ev(lo,whoosh(.4,1500,6000),.5)
ev(Ss('s06','08c',1),glitch(3),.6)
# ---- s07 room / s08
ev(Ss('s07','09a',0)+.6,ping(),1.0);ev(Ss('s07','09a',1),blip(500),1.0)
ev(Ss('s07','09a',5),sting(),.7);ev(Ss('s07','09b',0)-.2,boom(),.9)
ev(Ss('s08','10',1),sting())
w2=Ss('s07','09c',2)
for k in range(20): ev(w2+k*.05,tick(),.5)
ev(w2+1.1,glitch(1.2),.6);ev(w2+1.1,sting(),.9)
ev(Ss('s08','10',3),boom(1.5),.7);ev(Ss('s08','10',3),chime(),1.0)
for t0,sig,g in E: put(sfx,sig,t0,g)
amb=np.zeros(N,np.float32)
# ---- music: muzak (lobby, rides) + eerie bed + chase pulse
t=np.arange(N)/SR
def pad(chords,beat,amp):
    m=np.zeros(N,np.float32)
    for k in range(int(total/beat)+1):
        cc=chords[k%len(chords)];i0=int(k*beat*SR);i1=min(N,int((k+1)*beat*SR+SR));tt_=t[i0:i1]-k*beat
        e=np.minimum(1,tt_/.6)*np.minimum(1,np.maximum(0,(beat+1-tt_))/1.0);s=np.zeros_like(tt_)
        for f in cc: s+=np.sin(2*np.pi*f*tt_+0.3*np.sin(2*np.pi*5*tt_))+.3*np.sin(2*np.pi*2*f*tt_)
        m[i0:i1]+=(s*e*amp).astype(np.float32)
    return lowp(m,2500)
eerie=pad([[220,261.6,329.6],[174.6,220,261.6],[146.8,174.6,220],[164.8,207.7,246.9]],5.0,.028)
# muzak: Cmaj7 Am7 Dm7 G7 with plucky bells
mz=np.zeros(N,np.float32);beat=.5;prog=[[261.6,329.6,392,493.9],[220,261.6,329.6,392],[293.7,349.2,440,523.3],[196,246.9,293.7,349.2]]
pl=(lambda d:None)
for k in range(int(total/beat)):
    cc=prog[(k//8)%4];f=cc[[0,2,1,3,2,1,3,2][k%8]]*2;i0=int(k*beat*SR);tb=tt(.45)
    n=(np.sin(2*np.pi*f*tb)+.3*np.sin(2*np.pi*2*f*tb))*np.exp(-tb*6)*.05
    if k%2==0:n+=np.sin(2*np.pi*cc[0]/2*tb)*np.exp(-tb*4)*.07
    j=min(N,i0+len(n));mz[i0:j]+=n[:j-i0]
# waltz (gramophone)
wz=np.zeros(N,np.float32);wb=.42;C=[[130.8,261.6,329.6,392],[98,246.9,293.7,349.2],[98,246.9,293.7,349.2],[130.8,261.6,329.6,392],[174.6,261.6,349.2,440],[130.8,261.6,329.6,392],[98,246.9,293.7,349.2],[130.8,261.6,329.6,392]]
mel=[784,659,523, 587,698,784, 740,698,587, 659,523,523, 698,880,784, 659,784,659, 587,494,587, 523,523,523]
for k in range(int(SC['sB']['dur']/wb)+1):
    bar=k//3;cc=C[bar%8];beat=k%3;i0=int((tB0+k*wb)*SR);tq=tt(.5)
    n=np.zeros_like(tq)
    if beat==0:n+=np.sin(2*np.pi*cc[0]*tq)*np.exp(-tq*5)*.12
    else:n+=sum(np.sin(2*np.pi*f*tq) for f in cc[1:])*np.exp(-tq*9)*.035
    f=mel[k%24];n+=(np.sin(2*np.pi*f*tq)+.4*np.sin(2*np.pi*2*f*tq))*np.exp(-tq*4)*.06
    j=min(N,i0+len(n));wz[i0:j]+=n[:j-i0].astype(np.float32)
wz=bp(wz,250,3500)*1.6+crackle(N/SR)*.08*0
gw=np.zeros(N,np.float32);gw[int(tB0*SR):int(stopB*SR)]=1;gw[int(restartB*SR):int((tB0+SC['sB']['dur']-.8)*SR)]=1
wz=wz*gw;wcr=np.zeros(N,np.float32);put(wcr,crackle(SC['sB']['dur']),tB0,1);wz+=wcr*gw*.15
chase=np.zeros(N,np.float32);kick=(np.sin(2*np.pi*(55+60*np.exp(-tt(.3)*25))*tt(.3))*np.exp(-tt(.3)*10)*.35).astype(np.float32)
for a,b in [(Ss('s03','05c',0),Ee('s03','05c')+3.4),(Ee('s04','06b'),Ee('s04','06b')+3.2),(Ss('s05','07c',0),Ee('s05','07c')+.8),(T0('s00')+spin-h,T0('s00')+spin+2)]:
    x=a
    while x<b: put(chase,kick,x,1); x+=.33
def gcurve(spec):
    g=np.zeros(N,np.float32)
    for a,b,v in spec: g[int(a*SR):int(b*SR)]=v
    return lowp(g,1.2)
SE=lambda sc:(T0(sc),T0(sc)+SC[sc]['dur'])
gm=gcurve([(SE('s01')[0]+3.6,SE('s01')[1]-2,.9),(SE('s02')[0],SE('s02')[0]+3,.6),(SE('s06')[0],Ss('s06','08c',1),.7),(SE('sB')[0],SE('sB')[0]+.01,0)])
ge=gcurve([(0,spin+h,.7),(SE('s01')[1]-2,SE('s01')[1],.8),(SE('s02')[0]+3,SE('s05')[1],.9),(Ss('s06','08c',1),SE('s06')[1],1.0),(SE('s07')[0],SE('s08')[1],.8)])
vo_env=lowp(np.abs(vo),4);duck=1-.55*np.minimum(1,vo_env*12)
music=(mz*gm+eerie*ge*(1-gw*.7)+wz)*duck;chase=chase*duck
mix=vo*1.15+sfx+amb+music+chase*.6
peak=np.max(np.abs(mix));print('peak',peak)
from scipy.ndimage import maximum_filter1d
env_=maximum_filter1d(np.abs(mix),size=int(.01*SR));thr=.6;g=np.minimum(1,thr/np.maximum(env_,1e-6))
g=lfilter([1-np.exp(-1/(.08*SR))],[1,-np.exp(-1/(.08*SR))],g).astype(np.float32);g=np.minimum(g,np.minimum(1,thr/np.maximum(env_,1e-6)))
mix=(mix*g);mix=lowp(mix,13000);mix=(mix/np.max(np.abs(mix))*.95).astype(np.float32)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ac','2','full_mix.wav'],input=mix.tobytes(),check=True)
print('wrote full_mix.wav',round(len(mix)/SR,2),'s')
