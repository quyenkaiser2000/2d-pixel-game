"""Bộ tiếng: mỗi tiếng ghép nhiều lớp (gió vung, kim loại rung, cú nện trầm, mảnh vỡ, vọng) để có sức nặng."""
import numpy as np,subprocess,os,sys,json,mido,re
from scipy.signal import butter,sosfilt,fftconvolve,lfilter
from soan import SR,SF,load,save,HERE
rng=np.random.default_rng(7)
N=lambda s:int(s*SR)
T=lambda s:np.arange(N(s))/SR
def bp(x,a,b,o=2): return sosfilt(butter(o,[max(20,a),min(b,SR*.49)],'bp',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,min(f,SR*.49),'lp',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'hp',fs=SR,output='sos'),x)
def noise(s): return rng.standard_normal(N(s))
def env(s,a=.002,d=None,p=4.6,h=0): # tấn nhanh, tắt theo hàm mũ
    t=T(s); d=d or s; e=np.where(t<a,(t/max(a,1e-4))**.7,np.exp(-p*np.maximum(0,t-a-h)/d)); k=min(len(e),N(.008)); e[-k:]*=np.linspace(1,0,k); return e
def bell(s,c=.45,w=.22): t=T(s)/s; return np.exp(-((t-c)/w)**2)*np.minimum(1,np.minimum(t,1-t)*18)
def mix(s,*L):
    o=np.zeros(N(s))
    for at,g,x in L:
        i=N(at); n=min(len(x),len(o)-i)
        if n>0: o[i:i+n]+=x[:n]*g
    return o
def nrm(x,p=1.): return x/(np.abs(x).max()+1e-9)*p
def sat(x,k=2.): return np.tanh(x*k)/np.tanh(k)
def sweepnoise(s,f,w=.5,e=None): # gió có tần số trượt theo đường f(t)
    x=noise(s); n=512; o=np.zeros(len(x)+n); win=np.hanning(n); f=np.asarray(f,float)
    fr=np.fft.rfftfreq(n,1/SR); lf=np.log2(np.maximum(fr,20)); xs=np.linspace(0,1,len(f))
    for i in range(0,len(x)-n,n//4):
        c=np.exp(np.interp(i/len(x),xs,np.log(f))); m=np.exp(-((lf-np.log2(c))/w)**2)
        o[i:i+n]+=np.fft.irfft(np.fft.rfft(x[i:i+n]*win)*m)*win
    o=nrm(o[:len(x)]); return o*(bell(s) if e is None else e)
def tone(s,f0,f1,shape=0,curve=3): # âm trượt
    t=T(s)/s; f=f1+(f0-f1)*np.exp(-curve*t); ph=2*np.pi*np.cumsum(f)/SR; x=np.sin(ph)
    return x if not shape else np.tanh(x*shape)/np.tanh(shape)
def metal(s,f,decay=.5,bright=1.,n=11,strike=.0): # kiếm rung: các bậc âm lệch của thanh thép
    R=[1,2.76,5.40,8.93,1.51,3.9,6.7,11.3,2.05,4.6,7.9][:n]; o=np.zeros(N(s)); t=T(s)
    for i,r in enumerate(R):
        q=f*r*(1+rng.uniform(-.006,.006))
        if q>17000: continue
        g=(1/(1+.55*i))*bright**(i*.35); d=decay/(1+.28*r**.8)
        o+=g*np.sin(2*np.pi*q*t+rng.uniform(0,6.28))*np.exp(-t/d)*(1+.35*np.sin(2*np.pi*rng.uniform(5,19)*t))
    o[:N(.0015)]*=np.linspace(0,1,N(.0015)); return nrm(o)
def thump(s,f0=130,f1=42,k=2.6,curve=9): return sat(tone(s,f0,f1,0,curve)*env(s,.002,s*.8,4.2),k)
def crack(s=.03,a=1500,b=12000): return nrm(bp(noise(s),a,b)*env(s,.0005,s*.5,5))
def grit(s,dens=220,a=700,b=6000,p=4): # đá vụn, mảnh băng
    o=np.zeros(N(s)); t=0
    while t<s-.02:
        t+=rng.exponential(1/dens*(1+3*t/s)); i=N(t)
        if i+200<len(o): L=rng.integers(40,260); o[i:i+L]+=rng.standard_normal(L)[:len(o)-i]*np.exp(-np.arange(L)/(L*.25))[:len(o)-i]*rng.uniform(.2,1)*np.exp(-p*t/s)
    return nrm(bp(o,a,b))
def body(s=.12,f=210): return nrm(bp(noise(s),f*.5,f*2.2)*env(s,.001,s*.55,5)) # lớp thịt, da
_r={}
def room(x,wet=.2,sec=.9,tail=None,bright=5200):
    k=(sec,bright)
    if k not in _r:
        t=T(sec); z=rng.standard_normal(len(t)); z=lp(z,bright)*np.exp(-6.9*t/sec); z=hp(z,140); z[:N(.006)]=0; _r[k]=z/np.sqrt((z**2).sum())
    n=len(x)+N(tail if tail is not None else sec*.7); y=np.zeros(n); y[:len(x)]=x; w=fftconvolve(y,_r[k])[:n]; w=w/(np.abs(w).max()+1e-9)*np.abs(x).max(); y+=w*wet; k=N(.03); y[-k:]*=np.linspace(1,0,k); return y
_g={}
def gm(prog,pitch,dur=1.5,vel=110,drum=False,rate=1.): # nhạc cụ thu thật
    k=(prog,str(pitch),dur,vel,drum)
    if k not in _g:
        m=mido.MidiFile(ticks_per_beat=480); tr=mido.MidiTrack(); m.tracks.append(tr); c=9 if drum else 0; tr.append(mido.Message('program_change',channel=c,program=prog))
        ps=pitch if isinstance(pitch,(list,tuple)) else [pitch]
        for q in ps: tr.append(mido.Message('note_on',channel=c,note=q,velocity=vel))
        for j,q in enumerate(ps): tr.append(mido.Message('note_off',channel=c,note=q,time=int(dur*960) if j==0 else 0))
        f=f'{HERE}/tmp/g{os.getpid()}'; m.save(f+'.mid'); subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','.7','-r',str(SR),'-F',f+'.wav',SF,f+'.mid'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        x=load(f+'.wav').mean(1); i=np.argmax(np.abs(x)>.004); _g[k]=nrm(x[i:i+N(dur+1.2)])
    x=_g[k]
    if rate!=1: x=np.interp(np.arange(0,len(x)-1,rate),np.arange(len(x)),x)
    return x
taiko=lambda p=45,r=1.: gm(116,p,1.2,120,rate=r)
def whoosh(s=.28,lo=500,hi=3800,w=.55,c=.45): return sweepnoise(s,[lo,hi,lo*.8],w,bell(s,c,.2))
def growl(s,f0,f1,rough=32,formants=((330,1),(780,.7),(1500,.35)),breath=.35,curve=2.2): # gầm: dây thanh rung thô qua họng
    t=T(s); jit=1+.05*lp(noise(s),18)*6; f=(f1+(f0-f1)*np.exp(-curve*t/s))*jit; ph=np.cumsum(f)/SR
    saw=2*(ph%1)-1; sub=2*((ph*.5)%1)-1; am=.55+.45*np.sin(2*np.pi*rough*t+4*lp(noise(s),9)*8)
    src=(saw+.7*sub)*am+breath*noise(s)*(.4+.6*am); o=sum(g*bp(src,q*.72,q*1.35) for q,g in formants)+.25*lp(src,180)
    e=np.minimum(1,t/.07)*np.minimum(1,(s-t)/(s*.45))**1.2; return nrm(sat(nrm(o*e),2.4))
def shimmer(s,f=2400,n=14,up=1.): # chuỗi leng keng nhiều thanh kiếm
    o=np.zeros(N(s))
    for i in range(n):
        at=(i/n)**.8*s*.62; x=metal(min(.5,s-at),f*(1+up*.5*i/n)*rng.uniform(.88,1.14),.12,1.1,7); j=N(at); o[j:j+len(x)]+=x[:len(o)-j]*rng.uniform(.4,1)*(.5+.5*i/n)
    return nrm(o)
S={}
def make(f): S[f.__name__.rstrip('_').replace('_','-')]=f; return f
def var(n):
    def w(f):
        for i in range(n): S[f"{f.__name__.replace('_','-')}{i+1}"]=(lambda i:lambda:f(i))(i)
        return f
    return w
# ---- đòn cơ bản ----
@var(3)
def vung(i): return nrm(mix(.26,(0,1,whoosh(.24+.02*i,340+60*i,2300+330*i,.75)),(.03,.12,metal(.2,3100+260*i,.07))),.62)
@make
def dam_kiem(): return nrm(mix(.3,(0,1,sweepnoise(.2,[900,6200,2500],.45,bell(.2,.3,.16))),(.02,.3,metal(.28,3600,.1))),.68)
@make
def vung_nang(): return nrm(mix(.42,(0,1,whoosh(.4,260,2300,.7,.5)),(.08,.5,whoosh(.3,900,5200,.45)),(.12,.2,metal(.3,2300,.12))),.8)
@var(4)
def chem(i):
    f=[2150,2480,1920,2700][i]
    return room(sat(mix(.36,(0,.75,crack(.028,1800,13000)),(0,.8,thump(.16,190-12*i,62,2.6)),(.002,.7,body(.1,300+40*i)),(.004,.34,metal(.32,f,.12,1.1)),(.012,.4,sweepnoise(.13,[5200,1500],.7,env(.13,.002,.1)))),1.5),.12,.35,.1)
@var(3)
def nang(i):
    return room(sat(mix(.62,(0,.9,crack(.035,900,11000)),(0,1.1,thump(.34,165-14*i,40,3.4,7)),(0,.75,taiko(45-2*i)),(.004,.8,body(.17,180)),(.008,.42,metal(.5,1480+170*i,.22,1.15)),(.03,.34,grit(.4,150,500,5200)),(.0,.35,sweepnoise(.24,[3800,500],.8,env(.24,.002,.18)))),1.9),.2,.6,.25)
@var(2)
def chi_mang(i):
    return room(sat(mix(.95,(0,1,crack(.045,1400,15000)),(0,1.1,thump(.46,210,36,3.6,6)),(0,.8,taiko(41)),(.005,.75,metal(.85,2750+330*i,.42,1.35)),(.006,.4,metal(.8,4120+200*i,.3,1.3)),(.02,.5,grit(.5,240,2200,12000)),(0,.45,sweepnoise(.34,[7800,600],.7,env(.34,.002,.25)))),1.8),.26,.8,.35)
@var(3)
def bi_dau(i):
    return room(sat(mix(.44,(0,1.2,thump(.3,150-10*i,48,3.4,8)),(0,1,body(.16,160+20*i)),(0,.5,crack(.02,700,5200)),(.01,.35,lp(metal(.3,900+90*i,.12),3000)),(.0,.4,taiko(48-i))),1.8),.1,.4,.12)
@var(3)
def do(i):
    f=[1650,1890,1430][i]
    return room(sat(mix(.75,(0,1,crack(.02,2500,14000)),(0,.95,metal(.75,f,.34,1.45)),(.003,.6,metal(.7,f*1.47,.26,1.3)),(0,.55,thump(.16,240,90,2.4)),(.01,.3,grit(.28,300,4500,14000,5))),1.5),.2,.6,.25)
@make
def vo_ho_the(): return room(sat(mix(1.0,(0,1,crack(.05,1500,14000)),(0,1,thump(.4,180,42,3,7)),(0,.9,grit(.85,420,2600,14000,3.2)),(.004,.6,metal(.9,1980,.4,1.4)),(.03,.45,metal(.8,3170,.3,1.3)),(0,.5,sweepnoise(.5,[6500,900],.8,env(.5,.003,.4)))),1.6),.28,.9,.4)
@make
def ne(): return nrm(mix(.26,(0,1,sweepnoise(.24,[700,3400,1500],.6,bell(.24,.35,.2)))),.55)
@make
def ne_dep(): return room(mix(.7,(0,.9,sweepnoise(.4,[500,5200,2600],.5,bell(.4,.3,.18))),(.05,.5,metal(.6,2640,.4,1.1)),(.11,.42,metal(.55,3955,.35,1.1))),.3,.9,.3)
@make
def luot(): return nrm(mix(.3,(0,1,sweepnoise(.28,[350,2300,700],.75,bell(.28,.32,.2))),(0,.5,thump(.12,110,55,1.6))),.6)
@make
def guc(): return room(sat(mix(1.2,(0,1,thump(.8,120,30,3,4)),(0,.9,taiko(38)),(.02,.6,body(.25,120)),(.18,.6,thump(.35,90,36,2.4)),(.05,.35,nrm(tone(1.1,392,196,0,2.4)*env(1.1,.03,.9))),(.1,.25,sweepnoise(1,[900,160],.9,env(1.,.05,.9)))),1.6),.35,1.3,.5)
@make
def ha_guc(): return room(sat(mix(2.0,(0,1,crack(.05,1200,14000)),(0,1.2,thump(.8,190,32,3.6,5)),(0,1,taiko(36)),(.14,.75,taiko(41)),(.01,.65,metal(1.6,1320,.95,1.2)),(.02,.4,metal(1.5,1980,.75,1.2)),(.0,.55,gm(0,49,1.8,110,True)),(.02,.4,gm(48,[50,57,62],1.0,110)*np.exp(-T(2.2)[:len(gm(48,[50,57,62],1.0,110))]*1.6))),1.7),.32,1.6,.7)
@var(2)
def quai_guc(i): return room(mix(.8,(0,1,sat(thump(.3,150-20*i,40,3),1.4)),(0,.5,body(.18,170)),(.06,.55,sweepnoise(.62,[500,2600,5200],.7,bell(.62,.4,.28))),(.1,.2,metal(.6,1760+400*i,.35))),.25,.8,.3)
# ---- chiêu ----
@make
def phi_kiem(): return room(mix(1.35,(0,.9,shimmer(1.2,2300,18,.8)),(0,.6,sweepnoise(1.2,[300,1400,3600],.7,bell(1.2,.62,.3))),(0,.4,thump(.3,140,60,2))),.3,1.1,.4)
@var(3)
def kiem_cam(i): return room(sat(mix(.24,(0,.8,crack(.018,2200,12000)),(0,.8,thump(.12,210,80,2.4)),(.002,.5,metal(.22,2500+350*i,.09))),1.4),.14,.35,.08)
@make
def phi_kiem_no(): return room(sat(mix(1.5,(0,1,crack(.06,900,13000)),(0,1.25,thump(.8,170,30,3.8,5)),(0,1,taiko(38)),(.01,.6,shimmer(1.0,2900,16,-.5)),(.03,.55,grit(.9,260,900,9000)),(0,.7,sweepnoise(.8,[5200,260],1.,env(.8,.004,.6)))),1.9),.32,1.3,.6)
@make
def kiem_vuc(): return room(mix(1.9,(0,.8,sweepnoise(1.5,[180,900,4200],.7,bell(1.5,.72,.28))),(0,.55,gm(52,[50,57,62,69],1.3,110)*np.minimum(1,np.arange(len(gm(52,[50,57,62,69],1.3,110)))/SR/.5)),(.2,.5,shimmer(1.4,1900,20,1.)),(1.18,.7,taiko(41)),(1.18,.5,metal(.7,1480,.4,1.2))),.35,1.5,.6)
@make
def kiem_vuc_mua():
    o=np.zeros(N(3.2))
    for k in range(34):
        at=.02+k*.088+rng.uniform(-.03,.03); x=mix(.24,(0,.7,sweepnoise(.13,[6800,2200],.5,env(.13,.004,.1))),(.05,.7,crack(.02,1800,11000)),(.05,.6,thump(.1,190,85,2)),(.05,.32,metal(.18,rng.uniform(2200,3700),.07))); j=N(max(0,at)); o[j:j+len(x)]+=x[:len(o)-j]*rng.uniform(.45,1)
    return room(nrm(o),.22,.8,.2)
@make
def kiem_vuc_no(): return room(sat(mix(2.1,(0,.7,sweepnoise(.32,[600,6000],.7,bell(.32,.8,.25))),(.26,1.2,crack(.07,700,14000)),(.26,1.35,thump(1.1,185,27,4,4)),(.26,1,taiko(35)),(.27,.7,metal(1.4,990,.8,1.35)),(.28,.55,shimmer(1.3,2600,22,-.6)),(.3,.6,grit(1.2,280,700,9000)),(.26,.5,gm(0,49,1.6,115,True)),(.26,.7,sweepnoise(1.,[6200,200],1.,env(1.,.004,.7)))),2),.36,1.7,.8)
@make
def ho_the(): return room(mix(1.05,(0,.7,sweepnoise(.7,[500,2600,1500],.6,bell(.7,.35,.25))),(.03,.75,metal(1.,740,.7,.8)),(.05,.5,metal(.95,1108,.6,.8)),(.1,.35,nrm(tone(.9,392,587,0,3)*bell(.9,.4,.3)))),.35,1.2,.4)
@make
def thien_kiem_tu(): return room(mix(1.2,(0,.9,sweepnoise(1.15,[220,700,4800],.75,bell(1.15,.78,.3))),(0,.7,shimmer(1.15,1800,26,1.3)),(0,.5,nrm(tone(1.15,70,150,2,-1.2)*bell(1.15,.75,.3)))),.25,1,.25)
@make
def thien_kiem_chem(): return room(sat(mix(1.9,(0,1.2,crack(.06,800,14000)),(0,1.4,thump(1.0,200,28,4.2,4.5)),(0,1,taiko(36)),(.09,.7,taiko(40)),(.004,.75,metal(1.3,860,.7,1.3)),(.01,.4,metal(1.2,2140,.5,1.3)),(.03,.8,grit(1.2,320,350,6500,3)),(0,.8,sweepnoise(.9,[6800,170],1.,env(.9,.003,.6)))),2.1),.34,1.6,.7)
@make
def luong_nghi():
    a=sweepnoise(.85,[600,2600,900,3000,800],.45,bell(.85,.45,.33))*(.6+.4*np.sin(2*np.pi*6.5*T(.85))); return room(mix(.95,(0,1,a[:N(.85)]),(.04,.4,metal(.8,1865,.35,1.1)),(.2,.35,metal(.6,2490,.3,1.1))),.28,1,.35)
@make
def luong_nghi_ve(): return room(sat(mix(.7,(0,.8,sweepnoise(.3,[900,5200],.55,bell(.3,.7,.25))),(.2,.9,crack(.03,1500,12000)),(.2,1,thump(.34,175,48,3)),(.2,.6,metal(.5,1990,.25,1.2))),1.5),.24,.8,.3)
@make
def liet_dia(): return room(mix(1.05,(0,.8,sweepnoise(1.,[4200,1400,260],.8,bell(1.,.6,.35))),(0,.7,nrm(tone(1.,240,55,2.4,2)*bell(1.,.6,.35))),(.1,.5,metal(.9,620,.6,1.1)),(0,.3,shimmer(1.,1600,12,-.4))),.3,1.2,.3)
@make
def liet_dia_no(): return room(sat(mix(2.2,(0,1.2,crack(.08,500,11000)),(0,1.5,thump(1.3,175,25,4.4,3.6)),(0,1.1,taiko(34)),(.12,.8,taiko(38)),(.02,1,grit(1.7,360,180,4200,2.6)),(.004,.55,metal(1.2,540,.7,1.2)),(.05,.6,lp(noise(1.5),240)*env(1.5,.02,1.2)*.35),(0,.7,sweepnoise(1.1,[3800,120],1.1,env(1.1,.003,.8)))),2.2),.34,1.8,.8)
@make
def linh_kiem(): return room(mix(.95,(0,.6,shimmer(.85,2600,6,.5)),(.02,.6,sweepnoise(.7,[600,2800],.6,bell(.7,.45,.28))),(.08,.45,metal(.85,1318,.6,.9))),.35,1.1,.35)
@make
def pha_phong(): return room(mix(.6,(0,1,sweepnoise(.42,[400,5600,1200],.6,bell(.42,.32,.18))),(.02,.5,metal(.5,2350,.2,1.2)),(0,.7,thump(.22,160,58,2.6))),.2,.7,.2)
@make
def hoanh_tao(): return room(sat(mix(.95,(0,1,sweepnoise(.55,[260,3300,500],.8,bell(.55,.42,.22))),(.05,.55,sweepnoise(.4,[1500,7200,2200],.4,bell(.4,.4,.2))),(.12,.55,metal(.8,1240,.4,1.25)),(.14,.9,thump(.4,150,40,3.2)),(.14,.6,taiko(43))),1.5),.28,1,.35)
@make
def van_kiem(): return room(mix(1.75,(0,.7,shimmer(1.6,1700,34,1.4)),(0,.75,sweepnoise(1.6,[200,900,3600],.8,bell(1.6,.7,.32))),(0,.5,gm(52,[45,52,57,64],1.2,110)),(.0,.6,taiko(43))),.36,1.5,.5)
@make
def van_kiem_dot(): return room(sat(mix(.6,(0,.8,sweepnoise(.3,[7200,1900],.55,env(.3,.01,.24))),(.05,.7,crack(.03,1600,12000)),(.05,.9,thump(.24,180,58,3)),(.06,.5,shimmer(.42,2700,8,-.3)),(.05,.4,grit(.35,260,1500,9000))),1.6),.24,.8,.25)
@make
def van_kiem_no(): return room(sat(mix(2.5,(0,.8,sweepnoise(.3,[900,7500],.7,bell(.3,.82,.25))),(.24,1.3,crack(.08,600,14000)),(.24,1.5,thump(1.4,195,25,4.4,3.6)),(.24,1.1,taiko(33)),(.38,.8,taiko(37)),(.25,.8,metal(1.9,740,1.1,1.4)),(.25,.5,metal(1.7,1480,.8,1.3)),(.28,.8,grit(1.7,340,400,8000,2.8)),(.24,.6,gm(0,49,2,120,True)),(.26,.45,shimmer(1.6,2500,26,-.6)),(.24,.8,sweepnoise(1.2,[6500,150],1.1,env(1.2,.003,.8)))),2.2),.38,1.9,.9)
@make
def cach_the_tu(): return nrm(mix(1.25,(0,.8,nrm(tone(1.2,90,320,1.8,-1.6)*bell(1.2,.85,.4))),(0,.7,sweepnoise(1.2,[300,1200,5200],.6,bell(1.2,.85,.35))),(.2,.3,metal(1.,1760,.9,.8)*np.linspace(0,1,N(1.)))),.6)
@make
def cach_the(): return room(sat(mix(.62,(0,1.1,sweepnoise(.3,[1200,9000,2600],.5,bell(.3,.28,.16))),(.01,.8,metal(.55,3100,.24,1.4)),(0,.7,thump(.24,190,56,2.8)),(0,.5,crack(.03,2500,15000))),1.5),.24,.9,.3)
@make
def cach_the_no(): return room(sat(mix(1.2,(0,1,crack(.05,1600,15000)),(0,1.2,thump(.6,200,34,3.8,5)),(.003,.8,metal(1.,2480,.45,1.45)),(.004,.5,metal(.9,3700,.35,1.4)),(.01,.6,grit(.7,340,2400,13000)),(0,.7,taiko(39))),1.8),.3,1.2,.5)
@make
def tinh_ha():
    s=1.9; w=sweepnoise(s,[260,900,1900,3800],.55,bell(s,.68,.36)); w*=.6+.4*np.sin(2*np.pi*np.cumsum(np.linspace(3,14,len(w)))/SR); return room(mix(2.,(0,.9,w),(0,.45,shimmer(s,2900,22,.8)),(0,.6,nrm(tone(s,60,120,1.6,-1.)*bell(s,.7,.35)))),.34,1.4,.3)
@make
def tinh_ha_no(): return room(sat(mix(1.8,(0,1.1,crack(.06,900,14000)),(0,1.35,thump(1.,190,29,4,4.4)),(0,.9,taiko(36)),(.01,.8,shimmer(1.5,3300,28,-.8)),(.02,.4,grit(1.,220,2500,12000)),(0,.7,sweepnoise(.9,[7000,240],1.,env(.9,.003,.6)))),1.9),.38,1.7,.7)
@make
def luu_tinh(): return room(mix(.62,(0,1,sweepnoise(.4,[7200,2200,900],.45,bell(.4,.3,.2))),(.02,.6,metal(.5,2960,.25,1.3)),(.0,.4,crack(.02,3000,14000))),.26,.9,.25)
def _set(s,g=1.): # tia sét: nổ khô rồi rền
    k=noise(s); a=nrm(bp(k,500,9000)*env(s,.0008,.12,4)); r=nrm(lp(noise(s),320)*env(s,.03,s*.8,3.4)*(1+.7*lp(noise(s),9)*14)); z=nrm(bp(noise(s),1800,9000)*(rng.random(N(s))>.985)*env(s,.001,.3,3)); return nrm(sat(mix(s,(0,1.1,a),(0,.9*g,r),(.01,1.2,z),(0,.9,thump(min(s,.6),180,32,3.6,5))),2))
@make
def phong_loi(): return room(mix(.95,(0,.7,sweepnoise(.4,[400,4200,900],.6,bell(.4,.3,.2))),(.04,.9,_set(.85,.7)),(.04,.3,metal(.5,2200,.2,1.3))),.24,1,.3)
@make
def kinh_hong(): return room(mix(.7,(0,1,sweepnoise(.34,[900,10000,3000],.4,bell(.34,.25,.15))),(.02,.7,metal(.6,3520,.35,1.2)),(.06,.45,metal(.55,5280,.25,1.2))),.32,1.1,.3)
@make
def tam_tai(): return room(mix(.75,*[(k*.1,.9,mix(.4,(0,1,sweepnoise(.24,[1100,5200,1600],.5,bell(.24,.3,.2))),(.01,.5,metal(.36,2100*1.19**k,.16,1.2)))) for k in range(3)]),.24,.8,.25)
@make
def truy_tinh(): return room(mix(.75,(0,.9,sweepnoise(.55,[600,3000,6800],.45,bell(.55,.55,.28))),(.03,.55,shimmer(.65,3000,7,.7))),.3,1,.25)
@make
def thien_ha(): return room(mix(1.5,(0,1,sweepnoise(1.35,[320,1800,700,2600],.9,bell(1.35,.5,.34))),(0,.5,lp(noise(1.4),700)*bell(1.4,.55,.3)*.5),(.1,.5,shimmer(1.3,2100,20,.6)),(.0,.6,thump(.5,130,38,2.6))),.34,1.4,.5)
@make
def ban_thach(): return room(sat(mix(.95,(0,1.2,thump(.5,130,36,3.4)),(0,.8,grit(.7,260,250,3200,3.5)),(0,.7,taiko(40)),(.01,.4,metal(.7,420,.35,1.1))),1.7),.22,.9,.3)
@make
def thuy_kinh(): return room(mix(1.05,(0,.6,sweepnoise(.8,[900,2400,1300],.5,bell(.8,.35,.28))),*[(.04+k*.07,.4,nrm(tone(.5,f,f*1.02)*env(.5,.004,.4))) for k,f in enumerate((784,1175,1568,2349))]),.42,1.4,.4)
@make
def kim_cuong(): return room(sat(mix(1.05,(0,.6,crack(.03,1500,11000)),(0,1,metal(1.,392,.8,1.2)),(.004,.6,metal(.95,588,.65,1.2)),(0,1,thump(.45,140,44,3)),(0,.5,taiko(41))),1.4),.3,1.2,.4)
@make
def ngu_hanh(): return room(sat(mix(2.4,*[(k*.14,.55,nrm(gm(14,p,1.2,115))) for k,p in enumerate((62,64,67,69,74))],(0,.6,sweepnoise(.95,[250,1200,5200],.7,bell(.95,.8,.3))),(.86,1.2,crack(.06,800,14000)),(.86,1.4,thump(1.1,180,28,4,4)),(.86,1,taiko(35)),(.88,.6,shimmer(1.3,2400,24,-.5))),1.7),.36,1.6,.7)
# ---- pháp bảo ----
@make
def bao_thanh_lien(): return room(mix(1.4,*[(k*.09,.5,gm(11,p,1.,100)) for k,p in enumerate((62,69,74,78,81))],(0,.4,sweepnoise(1.1,[500,1800,900],.6,bell(1.1,.4,.3)))),.42,1.6,.5)
@make
def bao_huyen_chung(): return room(sat(mix(2.6,(0,1,nrm(sum(a*np.sin(2*np.pi*f*T(2.6)+i)*np.exp(-T(2.6)/d) for i,(f,a,d) in enumerate(((98,.8,1.5),(196,1,1.3),(233,.7,1.1),(294,.6,.9),(392,.55,.8),(523,.4,.55),(784,.3,.35),(1175,.2,.22),(1890,.14,.12)))))),(0,.6,taiko(38)),(0,.4,crack(.03,900,8000))),1.3),.36,1.8,.7)
@make
def bao_xich_ho_lo(): return room(sat(mix(1.5,(0,.8,sweepnoise(1.3,[300,1500,700],1.,bell(1.3,.35,.3))),(0,.8,lp(noise(1.3),500)*bell(1.3,.35,.28)),(.05,.5,grit(1.2,200,900,7000,2)),(0,.8,thump(.5,130,40,2.8))),1.7),.25,1,.4)
@make
def bao_bang_kinh(): return room(mix(1.5,(0,.7,shimmer(1.2,3400,14,-.3)),(.02,.55,metal(1.2,1568,.8,1.)),(0,.6,grit(.8,280,3000,13000,3)),(0,.5,sweepnoise(1.,[5200,1200],.6,env(1.,.02,.8)))),.4,1.6,.5)
@make
def bao_loi_an(): return room(_set(1.6,1.1),.32,1.6,.5)
@make
def bao_nhat_nguyet(): return room(mix(1.6,(0,.8,sweepnoise(1.3,[350,2600,1100,4200],.5,bell(1.3,.5,.34))),(.03,.55,metal(1.4,880,.9,.9)),(.5,.5,metal(1.,1318,.8,.9)),(0,.6,thump(.5,120,42,2.4))),.36,1.5,.5)
# ---- tu luyện, sinh hoạt ----
@make
def nghi_tu(): return room(mix(1.6,(0,.6,sweepnoise(1.4,[250,1100,2600],.7,bell(1.4,.6,.32))),(0,.5,gm(52,[57,64,69],1.1,90))),.4,1.6,.5)
@make
def nghi_chuong(): return room(mix(3.,(0,.9,gm(14,55,2.6,115)),(0,.45,gm(14,67,2.4,95)),(0,.4,taiko(36))),.42,2.2,.7)
@make
def nghi_bao(): return room(sat(mix(2.6,(0,1,_set(2.2,1.3)),(0,.8,sweepnoise(2.2,[200,1400,300],1.,bell(2.2,.4,.3))),(0,.6,taiko(33))),1.4),.34,1.8,.6)
@make
def thang_cap(): return room(mix(2.6,*[(k*.1,.55,gm(107,p,1.4,110)) for k,p in enumerate((62,66,69,74,78,81,86))],(0,.7,taiko(41)),(.62,.8,gm(48,[62,69,74,78],1.4,115)),(.62,.6,gm(0,49,1.6,100,True)),(.62,.7,taiko(38)),(0,.5,sweepnoise(.8,[300,3800],.7,bell(.8,.8,.3)))),.36,1.8,.7)
@make
def bam(): return nrm(mix(.09,(0,1,gm(115,76,.1,90)[:N(.08)]*env(.08,.001,.05)),(0,.3,crack(.01,2000,8000))),.42)
@make
def mo_bang(): return room(mix(.3,(0,.7,sweepnoise(.24,[900,3200],.6,bell(.24,.4,.25))),(.03,.4,gm(107,74,.25,80)[:N(.26)])),.2,.6,.12)*.5
@make
def dong_bang(): return nrm(mix(.2,(0,.8,sweepnoise(.18,[2800,900],.6,bell(.18,.35,.25))),(0,.3,thump(.08,190,110,1.4))),.36)
@make
def nhat_do(): return room(mix(.42,(0,.8,gm(107,81,.3,105)[:N(.4)]),(.06,.7,gm(107,86,.3,100)[:N(.34)]),(0,.3,crack(.012,1800,9000))),.22,.6,.14)*.7
@make
def linh_thach(): return room(mix(.5,*[(k*.055,.7,metal(.34,f,.17,.9,6)) for k,f in enumerate((2637,3136,3951))]),.24,.7,.14)*.62
@make
def do_hiem(): return room(mix(1.6,*[(k*.085,.6,gm(107,p,1.,112)) for k,p in enumerate((74,78,81,86,90))],(.0,.5,shimmer(1.2,3000,12,.6)),(.0,.5,taiko(45))),.36,1.4,.5)*.85
@make
def nhan_thuong(): return room(mix(1.1,*[(k*.09,.7,gm(107,p,.7,108)) for k,p in enumerate((69,74,78))],(.02,.35,metal(.6,3136,.3,.8,6))),.3,1.,.35)*.75
@make
def thong_bao(): return room(mix(.7,(0,.7,gm(11,81,.5,95)),(.12,.6,gm(11,86,.5,95))),.3,.9,.2)*.55
@var(2)
def dap_bua(i): return room(sat(mix(.6,(0,1,crack(.02,1800,12000)),(0,1,metal(.55,1050+180*i,.3,1.35)),(.002,.5,metal(.5,2330+200*i,.2,1.3)),(0,.8,thump(.16,230,80,2.6)),(.01,.35,grit(.3,240,3000,13000,5))),1.4),.18,.6,.2)*.8
@make
def ren_duoc(): return room(mix(1.7,(0,.8,sat(mix(.7,(0,1,crack(.02,1800,12000)),(0,1,metal(.65,1180,.36,1.35)),(0,.8,thump(.2,220,70,2.6))),1.4)),*[(.16+k*.085,.5,gm(107,p,1.,110)) for k,p in enumerate((69,74,78,81,86))],(.16,.4,shimmer(1.1,2800,10,.6))),.34,1.4,.4)*.9
@make
def ren_hong(): return room(sat(mix(1.2,(0,1,crack(.04,900,9000)),(0,.8,metal(.7,520,.22,1.2)),(0,1,thump(.5,140,38,3)),(.05,.7,grit(.7,220,600,6000,3)),(.18,.4,gm(107,57,.6,95)),(.34,.4,gm(107,53,.6,90))),1.4),.24,1.,.3)*.8
@make
def lo_dan():
    o=lp(noise(1.6),420)*bell(1.6,.45,.32)*.5
    for k in range(20): at=rng.uniform(.05,1.4); f=rng.uniform(240,620); x=nrm(tone(.09,f,f*1.9,0,-1.5)*env(.09,.004,.06)); j=N(at); o[j:j+len(x)]+=x*rng.uniform(.1,.35)
    return room(nrm(o),.2,.8,.2)*.6
@make
def dan_thanh(): return room(mix(1.5,(0,.6,sweepnoise(.7,[400,3200],.8,bell(.7,.6,.3))),*[(.2+k*.09,.5,gm(11,p,1.,102)) for k,p in enumerate((69,74,78,81))]),.38,1.4,.4)*.8
@make
def dan_hong(): return room(sat(mix(1.,(0,1,thump(.4,120,40,2.8)),(0,.7,lp(noise(.7),900)*env(.7,.004,.5)),(.02,.4,grit(.6,140,400,3500)),(.2,.35,gm(107,53,.6,90))),1.3),.2,.8,.2)*.7
@var(3)
def buoc(i): return nrm(mix(.12,(0,1,bp(noise(.1),260+40*i,1500+200*i)*env(.1,.004,.06)),(0,.6,thump(.07,130,75,1.2))),.3)
@var(3)
def buoc_tuyet(i): return nrm(mix(.17,(0,1,grit(.16,900,900,5200,2.4)),(0,.35,thump(.07,110,70,1.2))),.28)
@make
def nham_no(): return room(sat(mix(.9,(0,1,lp(noise(.8),700)*env(.8,.01,.5)),(0,.7,thump(.4,140,36,3)),(.02,.5,grit(.7,160,700,6000))),1.6),.2,.9,.2)*.7
@make
def nham_tach(): return grit(.3,120,900,6500,3)*.35
# ---- quái và boss (tải khi cần) ----
B={}
def boss(f): B[f.__name__.replace('_','-')]=f; return f
@boss
def gam_cay(): return room(sat(mix(1.7,(0,1,growl(1.6,95,58,17,((210,1),(520,.8),(1100,.3)),.5)),(0,.5,nrm(bp(noise(1.6),300,1400)*(1+np.sin(2*np.pi*np.cumsum(np.linspace(26,11,N(1.6)))/SR))*bell(1.6,.4,.3))),(.1,.4,grit(1.4,60,300,2600,1.5))),1.4),.36,1.6,.5)
@boss
def gam_vuon(): return room(sat(mix(1.5,(0,1,growl(1.35,190,92,34,((430,1),(920,.9),(1900,.4)),.45,2.6)),(0,.6,thump(.4,120,45,2.6)),(.55,.5,thump(.2,110,60,2.4)),(.75,.5,thump(.2,110,60,2.4))),1.6),.32,1.4,.4)
@boss
def gam_rong(): return room(sat(mix(2.4,(0,1,growl(2.2,150,64,24,((260,1),(640,.9),(1400,.55),(2600,.25)),.6,1.8)),(0,.5,growl(2.,300,150,41,((800,1),(1700,.6)),.4,1.6)),(.1,.5,lp(noise(2.),260)*bell(2.,.4,.3))),1.7),.42,2.2,.8)
@boss
def gam_thu(): return room(sat(mix(1.5,(0,1,growl(1.35,165,80,29,((360,1),(850,.9),(1700,.45)),.55,2.2)),(0,.35,sweepnoise(1.2,[900,2600,700],.8,bell(1.2,.4,.3)))),1.6),.32,1.4,.4)
@boss
def gam_ngu(): return room(sat(mix(2.2,(0,1,nrm(tone(2.,130,62,1.6,1.2)*bell(2.,.4,.32)*(1+.3*np.sin(2*np.pi*7*T(2.))))),(0,.5,growl(1.8,90,50,13,((180,1),(420,.7)),.4)),(0,.4,lp(noise(2.),800)*bell(2.,.5,.3))),1.4),.45,2.4,.8)
@boss
def van_luc(): return nrm(mix(1.1,(0,1,nrm(tone(1.05,48,110,2.6,-1.4)*bell(1.05,.75,.35))),(0,.5,sweepnoise(1.05,[180,500,1500],.9,bell(1.05,.8,.35)))),.75)
@boss
def dap_dat(): return room(sat(mix(1.7,(0,1.2,crack(.06,500,9000)),(0,1.5,thump(1.,165,27,4.2,4.4)),(0,1,taiko(34)),(.02,.9,grit(1.2,320,200,4200,3)),(0,.6,sweepnoise(.7,[2600,130],1.1,env(.7,.004,.5)))),2.),.32,1.5,.5)
@boss
def boss_vo(): return room(sat(mix(.7,(0,.9,whoosh(.32,300,2600,.7,.4)),(.14,1,thump(.34,150,42,3.2)),(.14,.7,body(.18,150)),(.14,.5,crack(.03,800,7000))),1.6),.22,.9,.2)
@boss
def boss_lua(): return room(sat(mix(1.6,(0,1,lp(noise(1.4),900)*env(1.4,.03,1.)),(0,.7,sweepnoise(1.2,[2600,300],1.1,env(1.2,.01,.9))),(0,1,thump(.6,140,34,3.4)),(.04,.6,grit(1.3,220,900,7500,2.4))),1.8),.28,1.3,.4)
@boss
def boss_doc():
    o=lp(noise(1.2),700)*bell(1.2,.25,.25)*.5
    for k in range(26): at=rng.uniform(0,1.0); f=rng.uniform(180,520); x=nrm(tone(.1,f,f*2.1,0,-1.4)*env(.1,.004,.07)); j=N(at); o[j:j+len(x)]+=x*rng.uniform(.15,.5)
    return room(sat(mix(1.3,(0,1,nrm(o)),(0,.8,thump(.3,130,50,2.6)),(0,.5,bp(noise(.9),1800,7000)*env(.9,.02,.6)*.4)),1.3),.24,1,.3)
@boss
def boss_bang(): return room(sat(mix(1.6,(0,1,crack(.05,2000,14000)),(0,.9,grit(1.2,420,2600,14000,2.8)),(0,1.1,thump(.6,170,36,3.4)),(.004,.55,metal(1.1,1760,.6,1.3)),(.02,.4,metal(1.,2793,.5,1.3)),(0,.6,taiko(38))),1.7),.32,1.4,.4)
@boss
def boss_set(): return room(_set(1.8,1.4),.36,1.8,.6)
@boss
def boss_nuoc(): return room(sat(mix(1.9,(0,1,bp(noise(1.7),180,2600)*env(1.7,.05,1.2)),(0,1,thump(.8,120,30,3)),(.1,.6,sweepnoise(1.4,[3600,500],1.,bell(1.4,.3,.3))),(0,.6,taiko(36))),1.6),.34,1.6,.5)
@boss
def boss_guc(): return room(sat(mix(3.2,(0,.9,growl(1.7,150,44,20,((240,1),(560,.8),(1200,.4)),.55,1.4)),(.75,1.2,thump(1.1,150,25,4,3.6)),(.75,1,taiko(33)),(.77,.8,grit(1.6,260,180,3600,2.6)),(1.25,.7,thump(.6,100,28,3)),(.75,.5,gm(0,49,2,100,True))),1.8),.38,2.2,.8)
@boss
def quai_gam1(): return room(growl(.42,260,150,38,((620,1),(1300,.7),(2400,.3)),.4),.18,.6,.1)*.6
@boss
def quai_gam2(): return room(growl(.5,180,105,30,((420,1),(980,.7)),.5),.18,.6,.1)*.6
@boss
def quai_gam3(): return room(nrm(bp(noise(.4),1800,6500)*(np.sin(2*np.pi*46*T(.4))>.1)*bell(.4,.4,.28)),.16,.5,.1)*.45
@boss
def quai_danh(): return room(sat(mix(.36,(0,.8,whoosh(.24,500,3000,.6,.35)),(.09,.9,thump(.18,170,62,2.6)),(.09,.5,crack(.02,900,6500))),1.4),.14,.45,.1)*.75

def loud(x): # to theo tai người: lấy khúc 60 ms to nhất sau khi lọc trầm
    y=hp(x,180); n=N(.06)
    if len(y)<n: y=np.pad(y,(0,n-len(y)))
    return np.sqrt(np.convolve(y**2,np.ones(n)/n,'valid').max())
# Chia sức của từng tiếng vào 4 dải (trầm, thân, giữa, cao). Loa điện thoại không phát được dải trầm,
# nên độ nặng phải nằm ở dải thân, dải trầm chỉ để tai nghe và loa lớn có thêm lực.
GOAL=[(r'chem|kiem-cam|quai-danh',(24,30,24,22)),(r'bi-dau|guc$|quai-guc|ban-thach|dan-hong|ren-hong|nham-no',(34,38,19,9)),
 (r'nang\d|hoanh-tao|luong-nghi-ve|pha-phong|boss-vo|phong-loi',(32,32,20,16)),(r'chi-mang|ha-guc|vo-ho-the|cach-the',(27,28,22,23)),
 (r'-no$|thien-kiem-chem|van-kiem-dot|dap-dat|boss-|ngu-hanh|kim-cuong|bao-loi|nghi-bao|bao-xich',(36,32,18,14)),
 (r'thien-kiem-tu|liet-dia$|tinh-ha$|kiem-vuc$|kiem-vuc-mua|van-kiem$|van-luc|gam-ngu|thien-ha',(24,32,28,16)),
 (r'^vung\d|dam-kiem|luu-tinh|kinh-hong|truy-tinh|tam-tai|^ne|phi-kiem$|linh-kiem',(3,22,45,30)),(r'gam-',(14,48,30,8))]
def balance(k,x):
    g=next((v for r,v in GOAL if re.search(r,k)),None)
    if not g: return x
    pk=np.abs(x).max(); L=[lp(x,150),bp(x,150,600),bp(x,600,2500),hp(x,2500)]; e=np.array([(b**2).sum() for b in L])+1e-9; p=np.array(g)/sum(g)
    a=np.clip((p/(e/e.sum()))**.5,.12,5.5); y=sum(b*c for b,c in zip(L,a)); y=nrm(y); y=np.tanh(y*1.5)/np.tanh(1.5) # dồn thân tiếng cho chắc
    return y*pk
def pack(name,table,target=.2):
    gap=N(.07); out=[np.zeros(N(.1))]; click=np.zeros(N(.12)); click[:24]=np.linspace(.9,.2,24); out.append(click); at=N(.22); idx={}
    for k,f in table.items():
        x=balance(k,np.nan_to_num(f())); i=np.argmax(np.abs(x)>.004*np.abs(x).max()); x=x[max(0,i-20):]; e=len(x)-np.argmax(np.abs(x[::-1])>.0035*np.abs(x).max()); x=x[:e]; pk=np.abs(x).max()
        want=target*(pk if pk<.9 else 1); g=min(want/loud(x),.93/pk); x=x*g; idx[k]=[round(at/SR,4),round(len(x)/SR,4)]; out+= [x,np.zeros(gap)]; at+=len(x)+gap
    y=np.concatenate(out); save(y,f'{HERE}/tieng/{name}.mp3',None,96,True); json.dump(idx,open(f'{HERE}/tieng/{name}.json','w')); print(name,round(len(y)/SR,1),'s',len(idx),os.path.getsize(f'{HERE}/tieng/{name}.mp3')); return y,idx
if __name__=='__main__':
    import warnings; warnings.filterwarnings('ignore')
    pack('chieu',S); pack('quai',B)
