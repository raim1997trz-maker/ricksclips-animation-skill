import json, subprocess, numpy as np, math
SR=48000
tl=json.load(open('timeline.json'))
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
    put(vo,a_,c['start'],1.0 if c['sp']=='P' else 1.05)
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

SC={s['id']:s for s in tl['scenes']}
def T0(s): return SC[s]['start']
def TE(s): return SC[s]['start']+SC[s]['dur']
def A(s,c,i): return T0(s)+SC[s]['clips'][c][2][i]
def AE(s,c): x=SC[s]['clips'][c];return T0(s)+x[0]+x[1]
E=[]
def ev(t,sig,g=1.0): E.append((t,sig,g))
def pop(): t=tt(.35);return (np.sin(2*np.pi*np.cumsum(900*np.exp(-t*9)+120)/SR)*np.exp(-t*9)*.3+bp(noise(.35),1500,6000)*np.exp(-t*25)*.15).astype(np.float32)
def chatblip(): return blip(1500)*.6
def tapestop(d=1.4):
    t=tt(d);f=np.maximum(0,1-t/d)**1.5;ph=np.cumsum(f)/SR
    return f
# --- schedule
CROWD_LEAVE=[A('s0','02',2)+.3+i*.38 for i in range(9)]
CLOUD_T=[A('s2','04',1)+.4+i*.22 for i in range(10)]
TREE0=A('s3','05',0)+.5;TREE1=A('s3','05',2)-.3;NEAR=A('s3','05',2)+.9
MUSIC_STOP=A('s4','06',0)+1.3
HOUSE_T=[A('s6','08',0)+.5+i*.32 for i in range(10)]
TOWER_T=A('s6','08',1)-.4;ROAD_T0=A('s6','08',1)+.3
RESTORE0=A('s10','17',0)-.2;RESTORE1=A('s10','17',1)+1.2
A15=[A('s9','15',i) for i in range(5)];FLASH=A15[4]+.95
# chat + leave
for t0 in [.4,1.3,2.6,4.2,A('s0','02',0)+.6,A('s0','02',1)+.4,A('s0','02',1)+1.8]: ev(t0,chatblip(),.8)
for t0 in CROWD_LEAVE: ev(t0,pop(),.9);ev(t0,beep(660,.08),.35)
ev(0.1,shimmer(),.9);ev(.3,chime(),.5)
J=A('s0','02',1)+1.6;ev(J,whoosh(1.2),1.0);ev(J+1.2,boom(1.0),.5);ev(J+1.2,clunk(),.6)
# s1 quiet: wind starts
ev(T0('s1')+.5,sting(),.35)
# clouds, sky
for t0 in CLOUD_T: ev(t0,pop(),.45)
ev(A('s2','04',2),down(2.0),.8);ev(A('s2','04',2)+.4,sting(),.5)
# trees
for k in range(25): ev(TREE0+k*(TREE1-TREE0)/25,pop(),.35)
ev(NEAR,pop(),1.2);ev(NEAR,glitch(.35),.8);ev(NEAR+.05,boom(1.2),.35)
# music stop
ev(MUSIC_STOP,down(1.0),.7);ev(MUSIC_STOP+.9,sting(),.4)
# s5 footsteps
steps(T0('s5'),A('s5','07',2),.42,.28)
# houses/tower/roads
for t0 in HOUSE_T: ev(t0,pop(),.7);ev(t0,glitch(.2),.35)
ev(TOWER_T,rumble(1.8),1.2);ev(TOWER_T+.6,boom(2.0),.9);ev(TOWER_T+.6,crunch(),.8)
for k in range(14): ev(ROAD_T0+k*.35,glitch(.12),.25)
ev(A('s6','08',3),wind(TE('s6')-A('s6','08',3)),.5)
# s7 meet
k0=A('s7','09',1)+.5;steps(k0,A('s7','10',0)-.3,.45,.3);ev(A('s7','09',3),sting(),.7)
for t0 in [A('s7','09',0),A('s8','13',0)]: ev(t0,rumble(2.5),.5)
# s8/s9 heartbeat + countdown
ev(T0('s9'),heartbeat(FLASH-T0('s9')),1.2)
for i,t0 in enumerate(A15): ev(t0,beep(880 if i<4 else 1320,.15),1.0);ev(t0,clunk(),.4)
ev(FLASH-.3,whoosh(.6,800,6000),1.2);ev(FLASH,boom(3.0),1.2);ev(FLASH,sting(),.8)
# backup
ev(A('s10','16',2)-.1,ding(),1.0);ev(A('s10','16',2),shimmer(),1.2)
ev(RESTORE0,grow(2.0),1.0);ev(RESTORE0+.1,whoosh(1.5),.8);ev(RESTORE0+.3,shimmer(),1.2)
for k in range(10): ev(RESTORE0+.2+k*(RESTORE1-RESTORE0-.4)/10,pop(),.3)
gh=A('s10','17',2)
for k in range(8): ev(gh+k*.08,shimmer(),.25)
ev(gh,chime(),.7)
ev(A('s11','19',1)-.2,blip(900),1.0);ev(A('s11','19',1)-.1,beep(1200,.08),.6)
for t0,sig,g in E: put(sfx,sig,t0,g)
t=np.arange(N)/SR
def gcurve(spec):
    g=np.zeros(N,np.float32)
    for a_,b_,v in spec: g[int(a_*SR):int(b_*SR)]=v
    return lowp(g,1.0)
# music box (village tune)
beat=.4;prog=[[261.6,329.6,392,493.9],[220,261.6,329.6,392],[174.6,220,261.6,329.6],[196,246.9,293.7,349.2]]
def musicbox(t0,t1,rate=1.0):
    m=np.zeros(N,np.float32);k=0
    while True:
        x=t0+k*beat
        if x>=t1: break
        cc=prog[(k//8)%4];f_=cc[[0,2,1,3,2,1,3,2][k%8]]*2*rate;i0=int(x*SR);tb=tt(.6)
        n=(np.sin(2*np.pi*f_*tb)+.25*np.sin(2*np.pi*3*f_*tb))*np.exp(-tb*5)*.05
        if k%2==0: n+=np.sin(2*np.pi*cc[0]/2*rate*tb)*np.exp(-tb*3)*.06
        j=min(N,i0+len(n));m[i0:j]+=n[:j-i0];k+=1
    return m
mb=musicbox(0,MUSIC_STOP)
# tape-stop: render the last 1.2 s slowing down
ts=int(1.2*SR);i0=int(MUSIC_STOP*SR)-ts;seg=mb[i0:i0+ts].copy();rate=np.linspace(1,.2,ts);pos=np.cumsum(rate);pos=pos[pos<ts-1]
mb[i0:i0+ts]=0;mb[i0:i0+len(pos)]=np.interp(pos,np.arange(ts),seg)*np.linspace(1,0,len(pos))
mb2=musicbox(RESTORE0+.8,total)
eerie=np.zeros(N,np.float32)
for k in range(int(total/5)+1):
    cc=[[220,261.6,329.6],[174.6,220,261.6],[146.8,174.6,220],[164.8,207.7,246.9]][k%4];i0=int(k*5*SR);i1=min(N,int((k+1)*5*SR+SR));tt_=t[i0:i1]-k*5
    e=np.minimum(1,tt_/.6)*np.minimum(1,np.maximum(0,(6-tt_))/1.0);s=sum(np.sin(2*np.pi*f_*tt_+.3*np.sin(2*np.pi*5*tt_)) for f_ in cc)
    eerie[i0:i1]+=(s*e*.028).astype(np.float32)
eerie=lowp(eerie,2500)
warm=np.zeros(N,np.float32)
for k in range(int(total/4)+1):
    cc=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7]][k%4];i0=int(k*4*SR);i1=min(N,int((k+1)*4*SR+SR));tt_=t[i0:i1]-k*4
    e=np.minimum(1,tt_/.8)*np.minimum(1,np.maximum(0,(5-tt_))/1.0);s=sum(np.sin(2*np.pi*f_*tt_) for f_ in cc)
    warm[i0:i1]+=(s*e*.022).astype(np.float32)
warm=lowp(warm,2000)
ge=gcurve([(T0('s2'),T0('s6'),.5),(T0('s6'),T0('s9'),.8),(T0('s9'),FLASH,1.0)])
gw=gcurve([(A('s7','12',0),TE('s8'),.5),(RESTORE0,total,.9)])
# ambience
amb=np.zeros(N,np.float32)
put(amb,murmur(T0('s1')+1),0,1.0)
put(amb,wind(RESTORE0-T0('s1')),T0('s1'),1.0)
put(amb,wind(RESTORE0-T0('s4'))*1.6,T0('s4'),1.0)
birds(0,A('s2','04',1),1.2);birds(RESTORE0+1,total,1.0)
for t0,sig,g in E[len(E):]: pass
E2=E[:];E.clear();birds(0,A('s2','04',1),1.2);birds(RESTORE0+1,total,1.0)
for t0,sig,g in E: put(amb,sig,t0,g)
silence=gcurve([(FLASH,RESTORE0-.5,0)]);sil=np.ones(N,np.float32);sil[int(FLASH*SR):int((RESTORE0-.3)*SR)]=0;sil=lowp(sil,3)
vo_env=lowp(np.abs(vo),4);duck=1-.5*np.minimum(1,vo_env*12)
music=(mb*1.0+mb2*.9+eerie*ge+warm*gw)*duck
mix=vo*1.15+sfx+(amb+music)*sil
from scipy.ndimage import maximum_filter1d
env_=maximum_filter1d(np.abs(mix),size=int(.01*SR));thr=.6;g=np.minimum(1,thr/np.maximum(env_,1e-6))
g=lfilter([1-np.exp(-1/(.08*SR))],[1,-np.exp(-1/(.08*SR))],g).astype(np.float32);g=np.minimum(g,np.minimum(1,thr/np.maximum(env_,1e-6)))
mix=mix*g;mix=lowp(mix,13000);mix=(mix/np.max(np.abs(mix))*.95).astype(np.float32)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ac','2','full_mix.wav'],input=mix.tobytes(),check=True)
print('wrote full_mix.wav',round(len(mix)/SR,2),'s')
