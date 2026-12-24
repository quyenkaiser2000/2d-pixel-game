"""Bộ soạn nhạc: ghi giai điệu bằng số (1 2 3 5 6), dựng bằng nhạc cụ thu thật FluidR3 (MIT), trộn và ghi mp3."""
import mido,numpy as np,subprocess,os,re,sys,wave,random
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100; SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'
HERE=os.path.dirname(os.path.abspath(__file__)); TMP=HERE+'/tmp'; os.makedirs(TMP,exist_ok=True)
PG=dict(koto=107,shaku=77,flute=73,pan=75,sitar=104,shami=106,dulci=15,harp=46,strings=48,trem=44,cello=42,violin=40,fiddle=110,
 choir=52,pad=89,warm=91,bow=92,bells=14,glock=9,vib=11,kalim=108,marim=12,tinkle=112,taiko=116,timp=47,horn=60,brass=61,trom=57,
 pizz=45,contra=43,guitar=24,oboe=68,wood=115,synthv=54,celesta=8,ocarina=79,revc=119,ice=96,space=88)
BASE={'1':0,'2':2,'3':4,'4':5,'5':7,'6':9,'7':11}
def deg(t):
    m=re.match(r"([b#]?)([1-7])([,']*)$",t); a,n,o=m.groups()
    return BASE[n]+{'b':-1,'#':1,'':0}[a]+12*(o.count("'")-o.count(','))
def parse(s,d=1.0):
    out=[]
    for tok in s.replace('|',' ').split():
        p,_,l=tok.partition(':'); l=float(l) if l else d
        orn=''.join(re.findall(r"[~^v/*!]",p)); p=re.sub(r"[~^v/*!]",'',p)
        out.append((None if p in('0','.') else deg(p),l,orn))
    return out
CH={'1':'1, 5, 1 3 5 1\'','6':'6,, 3, 6, 1 3 6','5':'5,, 2, 5, 2 5 6','4':'4,, 1, 4, 1 5 6','2':'2, 6, 2 5 6 2\'','3':'3,, 7,, 3, 5, 7, 3',
    'b7':'b7,, 4, b7, 2 4 b7','b6':'b6,, b3, b6, 1 b3 b6','b2':'b2, b6, b2 4 b6 b2\'','1m':'1, 5, 1 b3 5 1\'','4m':'4,, 1, 4, b6, 1 4','1o':'1, 5, 1 4 5 1\'',
    '6o':'6,, 3, 6, 7, 3 6','b3':'b3, b7, b3 5 b7 b3\'','3M':'3,, 7,, 3, #5, 7, 3','5m':'5,, 2, 5, b7, 2 5'}
CH['6d']='6,, b3, 6, 1 b3 6'
MAJ='6 1 2 5 4 3 3M 6o'.split(); HO='1o b2 b6 4m b7'.split()
def fit(text,chords):
    # giữ hợp âm đã chọn, chỉ đổi ô nào nghịch với nốt ngân của giai điệu
    toks=parse(text); L=sum(l for _,l,_ in toks)/len(chords); out=[]
    cands=HO if any(c in('1o','b2','b6','4m') for c in chords) else MAJ+(['6d'] if 'b3' in text else [])
    def cost(c,i):
        t=0; k=0; pcs={deg(x)%12 for x in CH[c].split()}
        for p,l,_ in toks:
            w=max(0,min(t+l,(i+1)*L)-max(t,i*L)); t+=l
            if p is None or w<.4: continue
            d=[(p-q)%12 for q in pcs]
            k+=w*(3*any(x in(1,11) for x in d)+.8*(6 in d)-(1 if p%12 in pcs else 0))
        return k
    for i,c in enumerate(chords):
        if '/' in c: out.append(c); continue
        t=0; has=False
        for p,l,_ in toks:
            if p is not None and p%12==8 and i*L<=t<(i+1)*L: has=True
            t+=l
        if has and cands is not HO: out.append('3M'); continue
        base=cost(c,i); best=min(cands,key=lambda x:cost(x,i)+(.6 if out and out[-1]==x else 0)+(.5 if x in('3','3M','6o') else 0))
        out.append(best if base>cost(best,i)+1.5 and base>0 else c)
    return out
def chord(c): return [deg(x) for x in CH[c].split()]
class Part:
    def __init__(s,name,inst,gain=1,pan=0,rev=.25,hp=0,lp=0,delay=0): s.name=name;s.inst=inst;s.gain=gain;s.pan=pan;s.rev=rev;s.hp=hp;s.lp=lp;s.ev=[];s.delay=delay
class Song:
    def __init__(s,id,bpm,key,beats=4,seed=1): s.id=id;s.bpm=bpm;s.key=key;s.beats=beats;s.parts={};s.r=random.Random(seed)
    def part(s,name,inst,**k): s.parts[name]=Part(name,inst,**k);return s
    def note(s,p,t,dur,pitch,vel,cc=()): s.parts[p].ev.append((t,dur,pitch,vel,cc))
    def lead(s,p,bar,text,vel=84,shift=0,d=1.0,legato=.97,swell=True):
        t=bar*s.beats; toks=parse(text,d)
        total=sum(l for _,l,_ in toks); t0=t
        for pitch,l,orn in toks:
            if pitch is not None:
                q=s.key+shift+pitch; pos=(t-t0)/max(total,1)
                v=vel+8*np.sin(np.pi*min(1,pos*1.1))+(6 if (t%s.beats)<.01 else 0)+s.r.uniform(-4,4)
                j=s.r.uniform(-.012,.02)
                if '^' in orn: s.note(p,t+j-.0,.11,q+2,v*.8); s.note(p,t+j+.11,l*legato-.11,q,v,('sw',) if swell else ())
                elif 'v' in orn: s.note(p,t+j,.12,q-2,v*.75); s.note(p,t+j+.12,l*legato-.12,q,v,('sw',) if swell else ())
                elif '*' in orn:
                    n=max(3,int(l*s.r.choice([7,8])/ (s.bpm/76)));
                    for i in range(n): s.note(p,t+j+i*l/n,l/n*.95,q,v*(.62+.38*(i/n)) if i else v)
                else: s.note(p,t+j,l*legato,q,v,tuple(x for x in(('sw' if swell and l>=1 else ''),('sl' if '/' in orn else ''),('vb' if '~' in orn or (swell and l>=2) else '')) if x))
            t+=l
        return t
    def arp(s,p,bar,chords,pat,step=.5,vel=62,shift=0,ring=2.2,hum=.012):
        pat=pat.split()
        for i,c in enumerate(chords):
            cs=c.split('/'); t0=(bar+i)*s.beats; n=int(round(s.beats/step))
            for k in range(n):
                x=pat[(k+i*n)%len(pat)]
                if x=='.': continue
                cc=chord(cs[min(len(cs)-1,k*len(cs)//n)])
                for y in x.split('+'):
                    ix=int(y); q=cc[ix%6]+12*(ix//6)
                    s.note(p,t0+k*step+s.r.uniform(0,hum*2),step*ring,s.key+shift+q,vel+(9 if k==0 else 0)+s.r.uniform(-7,7))
    def pad(s,p,bar,chords,vox='2 3 4',vel=58,shift=0):
        for i,c in enumerate(chords):
            cs=c.split('/')
            for j,x in enumerate(cs):
                cc=chord(x); L=s.beats/len(cs)
                for v in vox.split(): s.note(p,(bar+i)*s.beats+j*L,L*1.02,s.key+shift+cc[int(v)],vel+s.r.uniform(-3,3),('pd',))
    def drum(s,p,bar,bars,pat,step=.25,pitch=60,vel=96,dur=.9):
        pat=pat.replace(' ','').replace('|',''); n=int(round(s.beats/step))
        for i in range(bars*n):
            c=pat[i%len(pat)]
            if c=='.': continue
            v={'X':1.12,'x':.86,'o':.62,'-':.4}[c]
            s.note(p,bar*s.beats+i*step+s.r.uniform(-.006,.01),dur,pitch,min(127,vel*v+s.r.uniform(-5,5)))
    def render(s,tail=3.5,lufs=-19,out=None):
        end=max(e[0]+e[1] for p in s.parts.values() for e in p.ev)*60/s.bpm; N=int((end+tail)*SR)
        dry=np.zeros((N,2)); wet=np.zeros((N,2))
        for p in s.parts.values():
            if not p.ev: continue
            x=s.stem(p,N)
            if p.hp: x=sosfilt(butter(2,p.hp,'hp',fs=SR,output='sos'),x,axis=0)
            if p.lp: x=sosfilt(butter(2,p.lp,'lp',fs=SR,output='sos'),x,axis=0)
            rms=np.sqrt(np.mean(x[np.abs(x).max(1)>1e-3]**2)+1e-12); x=x*(.09/rms)*p.gain
            a=(p.pan+1)*np.pi/4; m=x.mean(1); w=.45
            st=np.stack([(m*(1-w)+x[:,0]*w)*np.cos(a)*1.41,(m*(1-w)+x[:,1]*w)*np.sin(a)*1.41],1)
            if p.delay:
                for k,g in ((1,.32),(2,.15)):
                    D=int(p.delay*60/s.bpm*SR*k); st[D:]+=st[:-D][:, ::(-1 if k%2 else 1)]*g*(.8 if k==1 else 1)
            dry+=st*(1-p.rev*.35); wet+=st*p.rev
        ir=hall(); w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:N] for c in(0,1)],1)
        mix=dry+w; mix=sosfilt(butter(2,32,'hp',fs=SR,output='sos'),mix,axis=0)
        mix=tone(mix)
        f=int(2.6*SR); mix[-f:]*=np.linspace(1,0,f)[:,None]**1.4; mix[:int(.02*SR)]*=np.linspace(0,1,int(.02*SR))[:,None]
        return save(mix,out or f'{HERE}/nhac/{s.id}.mp3',lufs)
    def stem(s,p,N):
        mf=mido.MidiFile(ticks_per_beat=480); tr=mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))
        E=[]; drum=p.inst=='drums'; ch=9 if drum else 0
        if not drum: E.append((0,0,mido.Message('program_change',channel=ch,program=PG[p.inst])))
        else: E.append((0,0,mido.Message('program_change',channel=9,program=48)))
        bend=lambda x:mido.Message('pitchwheel',channel=ch,pitch=int(max(-8191,min(8191,x*4096))))
        for t,d,q,v,cc in p.ev:
            t=max(0,t); d=max(d,.05); v=int(max(8,min(127,v)))
            if 'sl' in cc:
                for k in range(9): E.append((t+k*.022,1,bend(-1.6*(1-k/8)**1.5)))
            if 'vb' in cc:
                w=min(.55,d*.35)
                for k in np.arange(w,d*.95,.045): E.append((t+k,1,bend(.17*min(1,(k-w)/.5)*np.sin(2*np.pi*5.2*(k*60/s.bpm)))))
                E.append((t+d*.96,1,bend(0)))
            if 'sw' in cc:
                for k in np.linspace(0,1,9): E.append((t+k*d*.95,1,mido.Message('control_change',channel=ch,control=11,value=int(72+50*np.sin(np.pi*min(1,.18+.72*k))))))
            if 'pd' in cc:
                for k in np.linspace(0,1,7): E.append((t+k*d*.9,1,mido.Message('control_change',channel=ch,control=11,value=int(88+26*np.sin(np.pi*k)))))
            E.append((t,2,mido.Message('note_on',channel=ch,note=int(q),velocity=v))); E.append((t+d,0,mido.Message('note_off',channel=ch,note=int(q),velocity=30)))
        E.sort(key=lambda e:(e[0],e[1])); last=0
        for t,_,m in E:
            k=int(t*480); tr.append(m.copy(time=k-last)); last=k
        f=f'{TMP}/{s.id}-{p.name}'; mf.save(f+'.mid')
        subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','.6','-r',str(SR),'-F',f+'.wav',SF,f+'.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        x=load(f+'.wav'); os.remove(f+'.wav'); os.remove(f+'.mid'); y=np.zeros((N,2)); n=min(N,len(x)); y[:n]=x[:n]; return y
def load(f):
    w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,w.getnchannels()).astype(float)/32768
_ir=None
def hall(sec=2.9):
    global _ir
    if _ir is None:
        r=np.random.default_rng(5); n=int(sec*SR); t=np.arange(n)/SR; o=np.zeros((n,2))
        for c in(0,1):
            z=r.standard_normal(n)
            for lo,hi,T in((90,500,2.7),(500,2200,2.2),(2200,7500,1.15)): o[:,c]+=sosfilt(butter(2,[lo,hi],'bp',fs=SR,output='sos'),z)*np.exp(-6.9*t/T)
            o[:,c]*=1-np.exp(-t/.018)
            for d,g in((.013+c*.004,.5),(.029-c*.005,.4),(.047+c*.006,.3)): o[int(d*SR),c]+=g*o[:,c].std()*22
        _ir=o/np.sqrt((o**2).sum(0))*.75
    return _ir
TARGET=((30,-20),(60,-11),(100,-7.5),(200,-6.5),(400,-6),(800,-7),(1600,-10),(3200,-14),(6400,-20),(12000,-30))
def tone(x,k=.62,lim=7):
    # kéo cân bằng âm sắc về một đường chung, để bản nào cũng rõ trên loa nhỏ
    n=4096; m=x.mean(1); F=(np.abs(np.fft.rfft(m[:len(m)//n*n].reshape(-1,n)*np.hanning(n),axis=1))**2).mean(0); fr=np.fft.rfftfreq(n,1/SR)
    c=[p[0] for p in TARGET]; e=[10*np.log10(F[(fr>=f/1.41)&(fr<f*1.41)].sum()+1e-20) for f in c]; tot=10*np.log10(F.sum()); d=np.array([t-(v-tot) for v,(_,t) in zip(e,TARGET)])
    d=np.clip((d-np.median(d))*k,-lim,lim); f2=np.fft.rfftfreq(8192,1/SR); g=10**(np.interp(np.log(np.maximum(f2,20)),np.log(c),d)/20)
    ir=np.roll(np.fft.irfft(g),4096)*np.hanning(8192); y=np.stack([fftconvolve(x[:,i],ir)[4096:4096+len(x)] for i in(0,1)],1)
    y/=np.percentile(np.abs(y),99.95)*1.3; return np.tanh(y*1.05)/1.05
def save(x,f,lufs=-19,kbps=96,mono=False):
    os.makedirs(os.path.dirname(f),exist_ok=True); w=f[:-4]+'.wav'; y=(np.clip(x,-1,1)*32767).astype('<i2')
    o=wave.open(w,'wb'); o.setnchannels(1 if y.ndim==1 else 2); o.setsampwidth(2); o.setframerate(SR); o.writeframes(y.tobytes()); o.close()
    af=[]
    if lufs:
        import json
        r=subprocess.run(['ffmpeg','-hide_banner','-i',w,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
        I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1]); g=10**((lufs-I)/20)
        z=np.clip(x,-1,1)*g; k=.62; a=np.abs(z); z=np.where(a>k,np.sign(z)*(k+(.84-k)*np.tanh((a-k)/(.84-k))),z)
        o=wave.open(w,'wb'); o.setnchannels(1 if y.ndim==1 else 2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((z*32767).astype('<i2').tobytes()); o.close()
    subprocess.run(['ffmpeg','-y','-v','error','-i',w,*af,'-ar',str(SR),'-c:a','libmp3lame','-b:a',f'{kbps}k','-joint_stereo','1',f],check=True); os.remove(w); return f
