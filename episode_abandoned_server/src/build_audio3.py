import json, subprocess, numpy as np, math
SR=48000
import os,math
os.chdir(os.path.dirname(os.path.abspath(__file__)))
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
from scipy.signal import lfilter, butter
def vfx(a,sp):
    t=np.arange(len(a))/SR
    if sp=='J':
        a=a*(.75+.25*np.sign(np.sin(2*np.pi*30*t))); return (np.tanh(a*1.6)/np.tanh(1.6)*.85).astype(np.float32)
    if sp=='O':
        b,a2=butter(2,[300/(SR/2),3400/(SR/2)],btype='band'); y=lfilter(b,a2,a).astype(np.float32); return (y*1.6+np.random.default_rng(3).standard_normal(len(y)).astype(np.float32)*.01).astype(np.float32)
    if sp=='A':
        a=a*(.6+.4*np.sin(2*np.pi*55*t)); a=np.tanh(a*2.2)/np.tanh(2.2)
        out=a.copy(); d=int(.09*SR); out[d:]+=a[:-d]*.35; d2=int(.17*SR); out[d2:]+=a[:-d2]*.2; return (out*.8).astype(np.float32)
    if sp=='C':
        out=a.copy()
        for k,g in [(.06,.4),(.13,.25),(.21,.15)]:
            d=int(k*SR); out[d:]+=a[:-d]*g
        return (out*.8).astype(np.float32)
    return a
for c in tl['clips']:
    a_=load(c['file']);a_=nr.reduce_noise(y=a_,sr=SR,stationary=True,prop_decrease=.85).astype(np.float32)
    a_=vfx(a_,c['sp']);put(vo,a_,c['start'],1.0)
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
def T0(s): return SC[s]['start']
E=[]
def ev(t,sig,g=1.0): E.append((t,sig,g))
def ding():
    t=tt(1.8);a=sum(np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,k in [(880,2.5),(1760,4),(2640,6)])*.2
    b=np.zeros_like(a);i=int(.35*SR);t2=t[:len(a)-i];b[i:]=sum(np.sin(2*np.pi*f*t2)*np.exp(-t2*k) for f,k in [(698.5,2.5),(1397,4),(2095,6)])*.2
    return (a+b).astype(np.float32)
def heartbeat(d):
    out=np.zeros(int(d*SR),np.float32);k=(np.sin(2*np.pi*50*tt(.18))*np.exp(-tt(.18)*25)*.8).astype(np.float32)
    x=0.0
    while x<d-.5:
        i=int(x*SR);out[i:i+len(k)]+=k;j=int((x+.28)*SR);out[j:j+len(k)]+=k*.7;x+=.85
    return out
def creak(): t=tt(.8);return (np.sin(2*np.pi*(180+60*np.sin(2*np.pi*3*t))*t)*.12*np.sin(np.pi*t/.8)+bp(noise(.8),600,1500)*.1).astype(np.float32)
def shimmer(): t=tt(1.6);return (sum(np.sin(2*np.pi*f*t)*np.exp(-t*2) for f in [2093,2637,3136,3951])*.06*np.minimum(1,t/.3)).astype(np.float32)
def glitch(d):
    t=tt(d);f=300+200*np.sign(np.sin(2*np.pi*7*t));sq=np.sin(2*np.pi*f*t)*(np.sin(2*np.pi*11*t)>0)
    return (lowp((sq*.07).astype(np.float32),2500)*np.minimum(1,(d-t)/.05)*np.minimum(1,t/.02)).astype(np.float32)
def steps(t0,t1,dt,g=.6):
    x=t0
    while x<t1: ev(x,step(),g); x+=dt
def tweet():
    d=.25;t=tt(d);f=2400+900*np.sin(2*np.pi*12*t);return (np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*t/d)**2*.05).astype(np.float32)
def birds(a,b,rate=1.2):
    x=a
    while x<b-.5:
        for k in range(int(rng.integers(2,4))): ev(x+k*.18,tweet(),rng.uniform(.5,1))
        x+=rng.uniform(.6,1.6)/rate
def wind(d): t=tt(d);return (bp(noise(d),150,600)*(.6+.4*np.sin(2*np.pi*.15*t))*np.minimum(1,t/1.5)*np.minimum(1,(d-t)/1.5)*.25).astype(np.float32)
def crunch():
    out=np.zeros(int(.6*SR),np.float32)
    for k in range(5):
        i=int(k*.11*SR);s=bp(noise(.06),900,1800)*np.exp(-tt(.06)*60)*.6;out[i:i+len(s)]+=s
    return out
def pop(): t=tt(.35);return (np.sin(2*np.pi*np.cumsum(900*np.exp(-t*9)+120)/SR)*np.exp(-t*9)*.3+bp(noise(.35),1500,6000)*np.exp(-t*25)*.15).astype(np.float32)
def down(d=1.2): t=tt(d);return (np.sin(2*np.pi*np.cumsum(600*np.exp(-t*3)+40)/SR)*np.exp(-t*1.5)*.25).astype(np.float32)
# ---------------- extra sounds ----------------
def tt2(d): return np.arange(int(d*SR))/SR
def zap(d):  # laser buzz
    t=tt2(d);s=np.sign(np.sin(2*np.pi*110*t))*.5+np.sin(2*np.pi*880*t+3*np.sin(2*np.pi*30*t))*.5
    return (lowp(s.astype(np.float32),3000)*np.minimum(1,t/.05)*np.minimum(1,(d-t)/.05)*.12).astype(np.float32)
def growl(d=1.2,f0=70):
    t=tt2(d);s=np.sin(2*np.pi*np.cumsum(f0+20*np.sin(2*np.pi*6*t))/SR)+.6*bp(noise(d),80,400)
    return (np.tanh(s*1.5)*np.sin(np.pi*t/d)*.35).astype(np.float32)
def hiss(d=.8): t=tt2(d);return (bp(noise(d),2500,8000)*np.sin(np.pi*t/d)*.35).astype(np.float32)
def skitter(d):
    out=np.zeros(int(d*SR),np.float32)
    for k in range(int(d*16)):
        i=int(k/16*SR)+int(rng.integers(0,800));s=bp(noise(.03),1500,5000)*np.exp(-tt2(.03)*120)*.35
        if i+len(s)<len(out): out[i:i+len(s)]+=s
    return out
def boing(): t=tt2(.3);return (np.sin(2*np.pi*np.cumsum(300+900*t/.3)/SR)*np.exp(-t*8)*.2).astype(np.float32)
def flame(): t=tt2(.6);return (bp(noise(.6),300,2000)*np.exp(-t*4)*.4).astype(np.float32)
def stompH(): t=tt2(1.0);return (np.sin(2*np.pi*(32+30*np.exp(-t*8))*t)*np.exp(-t*3.5)*1.0+lowp(noise(1.0),150)*np.exp(-t*6)*.5).astype(np.float32)
def run_steps(a,b,dt=.19,g=.5):
    x=a
    while x<b: ev(x,step(),g); x+=dt
def gl(t0,d=.25,g=.7): ev(t0,glitch(d),g); ev(t0,blip(int(rng.integers(300,1600))),.4)
def chord(fs,d,g=.05):
    t=tt2(d);return (sum(np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t) for f in fs)*np.minimum(1,t/.4)*np.minimum(1,(d-t)/1.0)*g).astype(np.float32)
def Ss(s,c,i): return T0(s)+SC[s]['clips'][c][2][i]
def Ee(s,c): x=SC[s]['clips'][c];return T0(s)+x[0]+x[1]
def TE(s): return T0(s)+SC[s]['dur']
def L(s,c,i): return SC[s]['clips'][c][2][i]
# ---------------- schedule ----------------
def creakd(d=1.6): t=tt2(d);return (np.sin(2*np.pi*np.cumsum(140+50*np.sin(2*np.pi*2.5*t)+30*t)/SR)*.14*np.sin(np.pi*t/d)+bp(noise(d),500,1400)*.12*np.sin(np.pi*t/d)).astype(np.float32)
def sweepsnd(): t=tt2(.5);return (bp(noise(.5),1500,6000)*np.sin(np.pi*t/.5)**2*.25).astype(np.float32)
def howl(d=1.8): t=tt2(d);f=380+180*np.sin(np.pi*t/d);return (np.sin(2*np.pi*np.cumsum(f+8*np.sin(2*np.pi*6*t))/SR)*np.sin(np.pi*t/d)*.18+np.sin(2*np.pi*np.cumsum(f*1.5)/SR)*np.sin(np.pi*t/d)*.05).astype(np.float32)
def bark(): t=tt2(.25);return (np.tanh(np.sin(2*np.pi*np.cumsum(500*np.exp(-t*6)+150)/SR)*3)*np.exp(-t*10)*.3+bp(noise(.25),300,2000)*np.exp(-t*12)*.2).astype(np.float32)
def squish(): t=tt2(.35);return (lowp(noise(.35),600)*np.exp(-t*10)*.6+np.sin(2*np.pi*np.cumsum(200-150*t)/SR)*np.exp(-t*8)*.15).astype(np.float32)
def clank(): t=tt2(.6);return (sum(np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,k in [(523,6),(1187,9),(2093,12)])*.12+bp(noise(.6),2000,7000)*np.exp(-t*25)*.2).astype(np.float32)
def servo(d=.6): t=tt2(d);return (np.sin(2*np.pi*np.cumsum(900+300*np.sin(2*np.pi*3*t))/SR)*.05*np.sin(np.pi*t/d)).astype(np.float32)
def staticn(d): t=tt2(d);return (bp(noise(d),800,9000)*.18*np.minimum(1,t/.05)*np.minimum(1,(d-t)/.05)).astype(np.float32)
def zip_(): t=tt2(.12);return (np.sin(2*np.pi*np.cumsum(2000-12000*t)/SR)*np.exp(-t*20)*.15).astype(np.float32)
TOT=tl['total']
s0=T0('s0'); ev(.2,wind(9),1.0)
for k in range(6): ev(4.6+k*.5,sweepsnd(),.5)
ev(L('s0','01',1)+.1,staticn(1.4),.6); ev(L('s0','01',1)+.3,servo(),.8)
ev(6.0,boom(3),1.2); ev(6.0,sting(),.9); ev(6.35,glitch(.4),.8)
# cards
for s_ in ['s1','s2','s3','s4','s5','s6','s7']: ev(T0(s_)+.15,boom(2.0),.9); ev(T0(s_)+.1,whoosh(.4,600,5000),.7); ev(T0(s_)+.15,clunk(),.5)
for t0 in [Ss('s2','04',2)+.3,Ss('s3','07',3)+.6,Ss('s4','08',3)+.4,Ss('s5','09',1)+.3,Ss('s7','12',2)+.8]: ev(t0,whoosh(.5,500,4000),.9); ev(t0+.05,clunk(),.5)
# s1 gate
s1=T0('s1'); go=L('s1','02',3); ev(s1+go,creakd(1.8),1.2); ev(s1+go+1.6,clank(),.8)
steps(s1+.2,s1+go-.5,.45,.35); steps(s1+go+1.2,s1+SC['s1']['dur']-1.2,.45,.35)
E2=len(E); birds(s1,TE('s1'),.6)
# s2 janitor
s2=T0('s2'); md=L('s2','05',0); ch0=Ee('s2','06')-s2+.1
x=0
while x<md: ev(s2+x,sweepsnd(),.55); x+=math.pi/5*2
ev(s2+md-.1,servo(.4),1.0); ev(s2+md+.1,sting(),.7); ev(s2+md+.05,glitch(.2),.5)
run_steps(s2+ch0,s2+SC['s2']['dur']-.4,.19,.5); ev(s2+ch0,rumble(SC['s2']['dur']-ch0-1.6),.5)
ev(s2+SC['s2']['dur']-1.6,sweepsnd(),.7)
# s3 cameras & crawlers
s3=T0('s3'); em=L('s3','07',3); rs=em+1.4
for k in range(3): ev(s3+L('s3','07',1)+k*.6,servo(.4),.7)
ev(s3+L('s3','07',2)+.1,beep(1500,.1),.6); ev(s3+L('s3','07',2)+.3,beep(1500,.1),.6)
for i in range(6): ev(s3+em+i*.18,squish(),.9); ev(s3+em+i*.18,rumble(.6),.4)
run_steps(s3+rs,s3+rs+2.4,.19,.5)
for k in range(10): ev(s3+rs+k*.25,squish(),.35)
ev(s3+rs+2.4,clunk(),.8)
# s4 hounds
s4=T0('s4'); li=L('s4','08',2); hu=L('s4','08',3); rs4=hu+1.0
for i in range(7): ev(s4+li+i*.25,clunk(),.5); ev(s4+li+i*.25+.05,blip(200),.3)
ev(s4+hu+.6,howl(1.8),1.0); ev(s4+hu+.8,howl(1.6),.7)
run_steps(s4+rs4,s4+rs4+3.6,.19,.5)
for k in range(14): ev(s4+rs4+.3+k*.27,bark() if k%3==0 else step(),.6)
ev(s4+rs4+3.0,clank(),1.0); ev(s4+rs4+3.0,boom(1.0),.5)
# s5 gnomes
s5=T0('s5')
for x in [L('s5','09',2)+.8,L('s5','09',3)+.4,7.4]: ev(s5+x,tick(),1.0); ev(s5+x,clunk(),.4)
ev(s5+7.4,sting(),1.0); ev(s5+7.4,glitch(.25),.6); run_steps(s5+7.9,s5+SC['s5']['dur'],.18,.5)
# s6 TV
s6=T0('s6'); ev(s6+.3,staticn(L('s6','10',2)-.3),.6); ev(s6+L('s6','10',2),zip_(),.8)
ev(s6+Ee('s6','11')-s6-.6,sting(),.7); ev(s6+Ee('s6','11')-s6-.3,rumble(1.8),.8)
# s7 collector
s7=T0('s7'); a0=L('s7','12',1)+.2; a1=L('s7','12',3); c0=Ee('s7','12')-s7+.3
ev(s7+a0-.3,rumble(a1-a0+2),1.4)
for i in range(22): ev(s7+a0+(a1-a0)*i/22*.8+.4,clank() if i%2 else clunk(),.6); ev(s7+a0+(a1-a0)*i/22*.8,whoosh(.4,300,3000),.3)
ev(s7+a1+.2,growl(2.0,45),1.0); ev(s7+a1+.4,glitch(.3),.6)
x=c0
while x<SC['s7']['dur']+SC['s8']['dur']-1: ev(s7+x,stompH(),.9); ev(s7+x+.05,clank(),.4); x+=math.pi/3.2
run_steps(s7+c0,s7+SC['s7']['dur'],.19,.5); ev(s7+L('s7','13',0)-.3,creakd(2.5),1.0)
# s8 countdown
s8=T0('s8'); slam=L('s8','14',4)+.35
ev(s8,heartbeat(slam),1.2); run_steps(s8,s8+slam,.18,.55)
for i in range(5): ev(s8+L('s8','14',i),beep(880 if i<4 else 1320,.15),1.0)
ev(s8+slam-.3,whoosh(.5,500,5000),1.0); ev(s8+slam,clank(),1.4); ev(s8+slam,boom(3),1.3); ev(s8+slam+.3,crunch(),1.0); ev(s8+slam+.4,rumble(2),.8)
for k in range(8): ev(s8+slam+.4+k*.12,clunk(),.5)
# s9
s9=T0('s9'); ev(s9+.2,chime(),.6); ev(s9+L('s9','15',2),blip(900),.6); ev(s9+L('s9','16',0),ding(),1.0)
ev(s9+L('s9','16',1)+1.0,glitch(.15),.4)
for t0,sig,g in E: put(sfx,sig,t0,g)
# ---------------- music ----------------
t=np.arange(N)/SR
def gcurve(spec,sm=1.0):
    g=np.zeros(N,np.float32)
    for a_,b_,v in spec: g[int(a_*SR):int(b_*SR)]=v
    return lowp(g,sm)
beat=.45;prog=[[261.6,311.1,392,466.2],[207.7,261.6,311.1,392],[174.6,207.7,261.6,311.1],[196,233.1,293.7,349.2]]
def musicbox(t0,t1,rate=1.0,detune=0.0):
    m=np.zeros(N,np.float32);k=0
    while True:
        x=t0+k*beat
        if x>=t1: break
        cc=prog[(k//8)%4];f_=cc[[0,2,1,3,2,1,3,2][k%8]]*2*rate*(1+detune*math.sin(k*1.7));i0=int(x*SR);tb=tt(.7)
        n=(np.sin(2*np.pi*f_*tb)+.25*np.sin(2*np.pi*3*f_*tb))*np.exp(-tb*4)*.05
        j=min(N,i0+len(n));m[i0:j]+=n[:j-i0];k+=1
    return m
box_=musicbox(0,TE('s1'),1.0,.012)+musicbox(T0('s6'),TE('s6'),.5,.02)+musicbox(T0('s9')+.3,TOT-.5,1.0,0)
drone=np.zeros(N,np.float32)
for k in range(int(TOT/6)+1):
    cc=[[110,130.8,164.8],[98,116.5,146.8],[87.3,103.8,130.8],[103.8,123.5,155.6]][k%4];i0=int(k*6*SR);i1=min(N,int((k+1)*6*SR+SR));tt_=t[i0:i1]-k*6
    e=np.minimum(1,tt_/1.0)*np.minimum(1,np.maximum(0,(7-tt_))/1.0);s_=sum(np.sin(2*np.pi*f_*tt_)+.4*np.sin(2*np.pi*2.01*f_*tt_) for f_ in cc)
    drone[i0:i1]+=(s_*e*.03).astype(np.float32)
drone=lowp(drone,1800)
def chase(t0,t1,heavy=1.0):
    m=np.zeros(N,np.float32);b=60/140;k=0
    kick=(np.sin(2*np.pi*(45+90*np.exp(-tt(.3)*30))*tt(.3))*np.exp(-tt(.3)*9)*.55).astype(np.float32)
    hat=(bp(noise(.05),6000,12000)*np.exp(-tt(.05)*80)*.12).astype(np.float32)
    sn=(bp(noise(.2),800,5000)*np.exp(-tt(.2)*18)*.3+np.sin(2*np.pi*190*tt(.2))*np.exp(-tt(.2)*25)*.2).astype(np.float32)
    bassn=[55,55,65.4,49]
    while t0+k*b/2<t1:
        x=t0+k*b/2;i=int(x*SR)
        def add(sig,g=1):
            j=min(N,i+len(sig));m[i:j]+=sig[:j-i]*g
        if k%2==0: add(kick,heavy)
        if k%4==2: add(sn,heavy)
        add(hat)
        f=bassn[(k//8)%4]; bs=(np.sign(np.sin(2*np.pi*f*tt(b/2)))*np.exp(-tt(b/2)*6)*.09).astype(np.float32); add(lowp(bs,600))
        k+=1
    return m
ch=np.zeros(N,np.float32)
for a_,b_,h in [(s2+ch0,TE('s2')-1.2,.9),(s3+rs,s3+rs+2.6,.9),(s4+rs4,TE('s4')-.5,1.0),(s5+7.9,TE('s5'),.8),(s7+c0,s8+slam,1.2)]: ch+=chase(a_,b_,h)
gd=gcurve([(T0('s2'),T0('s9'),1.0),(0,T0('s1'),.6)],1.5)
end=np.zeros(N,np.float32); put(end,chord([261.6,329.6,392,523.2],4.0,.05),s9+.1,1.0)
amb=np.zeros(N,np.float32); put(amb,wind(TOT),0,.7)
E.clear(); birds(T0('s9')+.5,TOT-.5,1.0); birds(T0('s1'),TE('s3'),.5)
for t0,sig,g in E: put(amb,sig,t0,g)
vo_env=lowp(np.abs(vo),4);duck=1-.45*np.minimum(1,vo_env*12)
music=(box_*1.0+drone*gd*1.1+ch*.8+end)*duck
mix=vo*1.15+sfx*.85+amb+music
from scipy.ndimage import maximum_filter1d
env_=maximum_filter1d(np.abs(mix),size=int(.01*SR));thr=.6;g=np.minimum(1,thr/np.maximum(env_,1e-6))
g=lfilter([1-np.exp(-1/(.08*SR))],[1,-np.exp(-1/(.08*SR))],g).astype(np.float32);g=np.minimum(g,np.minimum(1,thr/np.maximum(env_,1e-6)))
mix=mix*g;mix=lowp(mix,13000);mix=(mix/np.max(np.abs(mix))*.95).astype(np.float32)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ac','2','full_mix.wav'],input=mix.tobytes(),check=True)
print('wrote full_mix.wav',round(len(mix)/SR,2),'s')
