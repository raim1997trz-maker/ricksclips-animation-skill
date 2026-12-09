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
# ---- s00 hook
h=T0('s00');s0=lambda i:Ss('s00','01',i)
ev(h,lowp(noise(12),120)*np.float32(.3),1.0)
pr=s0(4)+.25;spin=pr+.5
ev(pr,blip(1600),1.6);ev(pr+.02,clunk(),.8);ev(spin,rumble(3.5),1.0);ev(spin,glitch(2.2),.8)
for i in range(6): ev(spin+i*.33,beep(520 if i%2 else 440,.15),1.3)
for a_ in [.35,.75,1.15,1.55]: ev(spin+a_,whoosh(.3,800,5000),.8)
ev(spin+.35,knock(),1.2)
ev(spin+2,boom(),1.2);ev(spin+2.1,sting(),1.0)
# ---- s01 lobby
t1=T0('s01');ev(t1+.3,chime(),.8);ev(t1+3.6,whoosh(.8,800,5000),.6)
ev(Ss('s01','02',4),creak(),.6);ev(Ss('s01','02',7),sting(),.5);ev(Ss('s01','02',9),glitch(.8),.5)
ev(Ss('s01','03',0),ding(),.8)
# ---- s02 corridor
t2=T0('s02');Q=lambda c,i:Ss('s02',c,i)
ev(t2+1.4,ding());ev(t2+1.6,slide())
steps(t2+2.4,Q('04',7)+.4,.5,.25)
for t0 in [Q('04',7)+.3,Q('05',0)-.9,Q('05',1)-.4,Q('05',2)+1.5,Q('05',3)+.5]: ev(t0,knock(),1.3)
ev(Q('04',7)+.3,sting(),.6)
ev(Q('07',1),sting(),1.1);ev(Q('07',1),boom(1.5),.6)
steps(Q('07',2)+.3,Q('08',0),.5,.3)
for t0 in [Q('08',0)+.3,Q('08',1),Q('08',2),Q('08',3)-.3]: ev(t0,knock(),1.5)
run0=Q('08',3)+.4;inT=Q('08',4)+1.6
x=run0
while x<inT: ev(x,knock()[:int(.3*SR)],1.0); x+=.25
steps(run0,inT,.2,.8)
ev(Q('08b',0),glitch(1.0),.4);ev(Q('08c',0)-.3,creak(),1.3);ev(Q('08c',1),sting(),.9)
shut=Q('08c',2)+.3;ev(shut,slide(),1.0);ev(shut+.8,clunk(),1.0)
# ---- s03 laundry
t3=T0('s03');W_=lambda c,i:Ss('s03',c,i)
ev(t3,rumble(SC['s03']['dur']),.35)
ev(W_('09',1),whoosh(1.5,200,1200),.8);ev(W_('09',2)-.8,ding(),.9);ev(W_('09',2)-.7,slide(),.8)
ev(W_('09b',5),sting(),.8)
ev(W_('10',3)+.4,shimmer(),1.4);ev(W_('10',3)+.4,paper(),1.0)
mgIn=W_('11',0)-.4
x=mgIn
while x<W_('11b',2)+.5: ev(x,stomp(),1.0); x+=1/1.3
ev(W_('12',0)-.2,boom(1.5),.6)
leave=W_('15',0);x=leave
while x<leave+2.6: ev(x,stomp(),.7); x+=.77
ev(leave+1,creak(),1.0)
# ---- s04 office + chase
t4=T0('s04');F_=lambda c,i:Ss('s04',c,i)
ev(t4+.5,creak(),.8)
for c,i in [('16',2),('16',3),('16',4)]: ev(F_(c,i),paper(),.8)
ev(F_('16',6),sting(),.7);ev(F_('18',1),sting(),.9);ev(F_('18b',1),boom(1.5),.7)
ev(F_('19',0)-.3,creak(),1.2);ev(F_('19',0),sting(),1.1)
rn=F_('20',0);outT=rn+1.4;inT4=F_('20b',2)+1.0;ev(rn+.2,whoosh(.8),1.0)
steps(outT,inT4,.18,.9);x=outT+.6
while x<inT4+.6: ev(x,stomp(),1.1); x+=1/1.1
ev(inT4+.5,slide(.6),1.0);ev(inT4+1.1,slam(),1.0)
# ---- s05 lobby
t5=T0('s05');ev(t5+.3,ding(),.8);ev(t5+.4,slide(),.7)
lo=Ee('s05','23')+.3;ev(lo,blip(700),1.2);ev(lo,whoosh(.4,1500,6000),.5)
# ---- s06/s07 room
ev(Ss('s06','24',1),blip(500),1.0);ev(Ss('s06','24',4),beep(300,.3),1.2);ev(Ss('s06','24',4)+.5,sting(),.8)
ev(Ss('s06','25',1),boom(1.5),.6)
ev(Ss('s07','26',1),sting(),.6);ev(Ss('s07','26',2),sting(),.8)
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
chase=np.zeros(N,np.float32);kick=(np.sin(2*np.pi*(55+60*np.exp(-tt(.3)*25))*tt(.3))*np.exp(-tt(.3)*10)*.35).astype(np.float32)
for a_,b_ in [(run0,inT+.3),(outT,inT4+.6),(T0('s00')+spin-h,T0('s00')+spin+2)]:
    x=a_
    while x<b_: put(chase,kick,x,1); x+=.3
def gcurve(spec):
    g=np.zeros(N,np.float32)
    for a_,b_,v in spec: g[int(a_*SR):int(b_*SR)]=v
    return lowp(g,1.2)
SE=lambda sc:(T0(sc),T0(sc)+SC[sc]['dur'])
gm=gcurve([(SE('s02')[0]+2,Q('04',7)+.2,.5),(SE('s05')[0],SE('s05')[1],.6)])
ge=gcurve([(0,spin+h,.7),(SE('s01')[0],SE('s01')[1],.9),(Q('04',7),SE('s04')[1],.9),(SE('s05')[0],SE('s05')[1],.5),(SE('s06')[0],SE('s07')[1],.9)])
vo_env=lowp(np.abs(vo),4);duck=1-.55*np.minimum(1,vo_env*12)
music=(mz*gm+eerie*ge)*duck;chase=chase*duck
mix=vo*1.15+sfx+amb+music+chase*.6
peak=np.max(np.abs(mix));print('peak',peak)
from scipy.ndimage import maximum_filter1d
env_=maximum_filter1d(np.abs(mix),size=int(.01*SR));thr=.6;g=np.minimum(1,thr/np.maximum(env_,1e-6))
g=lfilter([1-np.exp(-1/(.08*SR))],[1,-np.exp(-1/(.08*SR))],g).astype(np.float32);g=np.minimum(g,np.minimum(1,thr/np.maximum(env_,1e-6))*1.0+0)
mix=(mix*g);mix=lowp(mix,13000);mix=(mix/np.max(np.abs(mix))*.95).astype(np.float32)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ac','2','full_mix.wav'],input=mix.tobytes(),check=True)
print('wrote full_mix.wav',round(len(mix)/SR,2),'s')
