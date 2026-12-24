"""Bộ soạn nhạc: ghi giai điệu bằng số (1 2 3 5 6), chơi bằng mẫu nhạc cụ thu thật trong mau.py, trộn và ghi mp3."""
import numpy as np,subprocess,os,re,sys,wave,random,itertools
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100; SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'
HERE=os.path.dirname(os.path.abspath(__file__)); TMP=HERE+'/tmp'; os.makedirs(TMP,exist_ok=True)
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
# ---- cách chơi từng nhạc cụ
NHAY=dict(nhi=dict(att=.075,rel=.11,vib=(15,30),port=.11,scoop=38),tieu=dict(att=.045,rel=.16,vib=(0,7),port=.05,scoop=20),sao=dict(att=.04,rel=.13,vib=(0,0),port=.035,scoop=10),
 vln=dict(att=.09,rel=.28),vla=dict(att=.09,rel=.28),vc=dict(att=.09,rel=.28),cb=dict(att=.07,rel=.22),horn=dict(att=.05,rel=.2),trom=dict(att=.045,rel=.16),ly=dict(att=.5,rel=1.2))
GAY=dict(tranh=.32,hac=.7,ty=.12,chuong=1.6,ong=2.0,go=.25,kal=.5,timp=.8,pizz=.18)
_long={}
def bank(n): import mau; return mau.bank(n)
def layer(B,kind,v,q): # chọn lớp lực theo độ mạnh, nhưng lớp đó phải có mẫu gần nốt cần chơi
    L=B[kind]; k=sorted(L); w=int(np.interp(v,[62,96],[0,len(k)-.01])) if len(k)>1 else 0; far=lambda i:min(abs(p-q) for p,_ in L[k[i]])
    o=sorted(range(len(k)),key=lambda i:(abs(i-w),-i)); return L[k[next((i for i in o if far(i)<=3),min(o,key=far))]]
def near(L,q,r,spread=.9):
    o=sorted(range(len(L)),key=lambda i:abs(L[i][0]-q)+r.uniform(0,spread)); return L[o[0]]
def ring(x,need): # kéo dài đoạn ngân bằng nối vòng chồng mờ
    k=x.__array_interface__['data'][0]; y=_long.get(k)
    if y is None or len(y)<need:
        y=x; a,c=int(.4*len(x)),int(.84*len(x)); f=int(min(.22*SR,(c-a)*.3)); loop=x[a:c]; w=np.linspace(0,1,f)[:,None]
        while len(y)<need or y is x:
            h=y[:c] if y is x else y; y=np.concatenate([h[:-f],h[-f:]*np.sqrt(1-w)+loop[:f]*np.sqrt(w),loop[f:]])
            if len(y)>need+SR: break
        if len(_long)>60: _long.clear()
        _long[k]=y
    return y
def play(x,rate): # đọc mẫu theo tốc độ đổi từng điểm: nhấn, luyến, rung
    pos=np.cumsum(rate)-rate[0]; pos=pos[pos<len(x)-2]; i=pos.astype(np.int64); f=(pos-i)[:,None].astype('f4'); return x[i]*(1-f)+x[i+1]*f
def pluck(inst,ev,N,seed):
    B=bank({'pizz':'vc'}.get(inst,inst)); hi=bank('vln') if inst=='pizz' else None; r=np.random.default_rng(seed); y=np.zeros((N,2),'f4'); rel=GAY[inst]
    for s,d,q,v,cc in ev:
        b=hi if hi and q>62 else B; kind='trem' if 'tr' in cc and 'trem' in b else 'vib' if 'vib' in b and ('vb' in cc or d>1.1) and r.random()<.8 else 'plk'
        p,x=near(layer(b,kind,v,q),q,r,1.6 if inst=='tranh' else .5); n=int(min(len(x),(max(d,.35)+rel*4)*SR)); k=np.arange(n)/SR; rate=np.full(n,2**((q-p+r.normal(0,.02))/12))
        if 'sl' in cc: rate*=2**(-(1.8*np.clip(1-(k-.05)/.13,0,1)**1.5)/12)
        if 'dn' in cc: rate*=2**(-(1.6*np.clip((k-d*.55)/.25,0,1)**1.3)/12) # nhấn nhả cuối nốt
        z=play(x,rate); m=len(z); g=(v/100)**1.7; e=np.ones(m,'f4'); c=int(max(d,.35 if inst!='ty' else .12)*SR)
        if c<m: e[c:]=np.exp(-np.arange(m-c)/(rel*SR))
        t=min(int(.02*SR),m); e[-t:]*=np.linspace(1,0,t)
        j=int(max(0,s)*SR); m=min(m,N-j)
        if m>0: y[j:j+m]+=z[:m]*(e[:m]*g)[:,None].astype('f4')
    return y
def sing(inst,ev,N,seed):
    r=np.random.default_rng(seed); y=np.zeros((N,2),'f4'); prev=None
    for s,d,q,v,cc in ev:
        if inst=='day': sec='vc' if q<53 else 'vla' if q<62 else 'vln'
        else: sec=inst
        B=bank(sec); P=NHAY[sec]; pad='pd' in cc; g=(v/100)**1.6; j=int(max(0,s)*SR)
        if 'stac' in B and (d<.24 or 'st' in cc):
            p,x=near(layer(B,'stac',v,q),q,r,.7); n=min(len(x),int((d+.4)*SR)); z=play(x,np.full(n,2**((q-p)/12))); m=len(z); e=np.ones(m,'f4'); c=int((d+.12)*SR)
            if c<m: e[c:]=np.exp(-np.arange(m-c)/(.09*SR))
            t=min(400,m); e[-t:]*=np.linspace(1,0,t); m=min(m,N-j)
            if m>0: y[j:j+m]+=z[:m]*(e[:m]*g)[:,None]
            prev=(s+d,q); continue
        kind='trem' if 'tm' in cc and 'trem' in B else 'sus'; tied='lg' in cc and prev is not None and abs(s-prev[0])<.09 and abs(q-prev[1])<=9
        p,x=near(layer(B,kind,v,q),q,r,.6); rel=P['rel']*(1.7 if pad else 1); n=int((d+rel)*SR); k=np.arange(n)/SR; cents=np.zeros(n); port=P.get('port',0)
        if tied and port: w=min(port,d*.35); cents+=100*(prev[1]-q)*np.clip(1-k/w,0,1)**1.6
        elif 'sl' in cc and port: cents-=170*np.clip(1-k/.16,0,1)**1.4
        elif port: cents-=P['scoop']*np.clip(1-k/.07,0,1)
        lo,hi=P.get('vib',(0,0))
        if hi: dep=np.clip((k-.22)/.45,0,1)*(hi if d>.9 else lo); cents+=dep*np.sin(2*np.pi*np.cumsum(5.3+.35*np.sin(2*np.pi*.31*k+r.uniform(0,6)))/SR)
        if port: cents+=4*np.interp(k,np.linspace(0,max(k[-1],.01),8),r.normal(0,1,8))
        off=int(.15*SR) if tied else 0; need=off+int(n*2**((q-p)/12)*1.05)+50; body=(ring(x,need) if len(x)<need else x)[off:]
        z=play(body,2**((q-p)/12+cents/1200)); m=len(z); k=np.arange(m)/SR; att=(.16 if pad else P['att'])*(.6 if tied else 1)
        e=np.minimum(1,k/att)**.8*np.clip((d+rel-k)/rel,0,1)**1.3
        if pad: e=e*(.8+.2*np.sin(np.pi*np.clip(k/max(d,.01),0,1)))
        elif d>.5: e=e*(.72+.28*np.sin(np.pi*np.clip(k/max(d,.01),0,1)**.8))
        if 'cr' in cc: e=e*(.35+.65*np.clip(k/d,0,1)**1.4)
        m=min(m,N-j)
        if m>0: y[j:j+m]+=(z[:m]*(e[:m]*g)[:,None]).astype('f4')
        prev=(s+d,q)
    return y
def hits(ev,N,seed):
    B=bank('trong'); r=np.random.default_rng(seed); y=np.zeros((N,2),'f4'); last={}
    for s,d,q,v,cc in ev:
        name,sh=q if isinstance(q,tuple) else (q,0); L=B[name]; X=L[min(len(L)-1,int(np.interp(v,[45,108],[0,len(L)-.01])))]; i=(last.get(name,-1)+1)%len(X); last[name]=i; x=X[i]
        z=play(x,np.full(int(len(x)/2**(sh/12)),2**((sh+r.normal(0,.12))/12))); g=(v/100)**1.7*{'chieng':.8,'bat':.6,'xao':.6,'song':.7}.get(name,1); at=s
        if 'end' in cc: e=np.abs(z).max(1); at=s-np.argmax(np.convolve(e[::100],np.ones(20)/20,'same'))*100/SR # tiếng dâng: đỉnh rơi đúng phách
        if d>0:
            c=int(d*SR)
            if c<len(z): z=z.copy(); z[c:]*=np.exp(-np.arange(len(z)-c)/(.25*SR))[:,None].astype('f4')
        j=int(at*SR); z=z[-j:] if j<0 else z; j=max(0,j); m=min(len(z),N-j)
        if m>0: y[j:j+m]+=z[:m]*g
    return y
def choir(s,p,ev,N): # hợp xướng: nhạc cụ duy nhất còn lấy từ bộ FluidR3 (MIT)
    import mido
    mf=mido.MidiFile(ticks_per_beat=480); tr=mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo',tempo=500000)); E=[(0,0,mido.Message('program_change',program=52))]
    for t,d,q,v,cc in ev:
        t=max(0,t); v=int(max(8,min(127,v)))
        for k in np.linspace(0,1,8): E.append((t+k*d*.9,1,mido.Message('control_change',control=11,value=int(70+50*np.sin(np.pi*min(1,.15+.7*k))))))
        E.append((t,2,mido.Message('note_on',note=int(q),velocity=v))); E.append((t+d,0,mido.Message('note_off',note=int(q),velocity=30)))
    E.sort(key=lambda e:(e[0],e[1])); last=0
    for t,_,m in E: k=int(t*960); tr.append(m.copy(time=k-last)); last=k
    f=f'{TMP}/{s.id}-{p.name}'; mf.save(f+'.mid'); subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','.6','-r',str(SR),'-F',f+'.wav',SF,f+'.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    x=load(f+'.wav'); os.remove(f+'.wav'); os.remove(f+'.mid'); y=np.zeros((N,2)); n=min(N,len(x)); y[:n]=x[:n]; return y
def loud(x): # độ to nghe được: phần 90 của các đoạn 0,4 giây
    z=sosfilt(butter(2,110,'hp',fs=SR,output='sos'),x.mean(1)); z=z+.55*sosfilt(butter(1,1800,'hp',fs=SR,output='sos'),z); h=int(.2*SR); n=len(z)//h; b=(z[:n*h].reshape(n,h)**2).mean(1); b=(b[1:]+b[:-1])/2; b=b[b>1e-9]
    return 10*np.log10(np.percentile(b,90)) if len(b) else -99
class Part:
    def __init__(s,name,inst,db=0,pan=0,rev=.3,hp=0,lp=0,lead=False,wide=.6,delay=0): s.name=name;s.inst=inst;s.db=db;s.pan=pan;s.rev=rev;s.hp=hp;s.lp=lp;s.lead=lead;s.wide=wide;s.delay=delay;s.ev=[]
class Song:
    def __init__(s,id,bpm,key,beats=4,seed=1,sway=.012,room=1.0): s.id=id;s.bpm=bpm;s.key=key;s.beats=beats;s.parts={};s.r=random.Random(seed);s.seed=seed;s.sway=sway;s.rits=[];s.room=room;s.voice={}
    def part(s,name,inst,**k): s.parts[name]=Part(name,inst,**k);return s
    def note(s,p,t,dur,pitch,vel,cc=()): s.parts[p].ev.append((t,dur,pitch,vel,tuple(c for c in cc if c)))
    def rit(s,bar,amt=.16,over=2.5): s.rits.append((bar*s.beats,amt,over))
    def clock(s,end): # bản đồ nhịp: co giãn nhẹ và ghìm lại cuối đoạn như người chơi
        r=np.random.default_rng(s.seed); b=np.arange(0,end+8,1/16); f=np.ones(len(b)); k=np.arange(0,end+16,s.beats*2); f+=np.interp(b,k,r.normal(0,s.sway,len(k)))
        for t,a,o in s.rits: u=(b-(t-o))/o; f-=np.where((u>0)&(u<=1),a*np.clip(u,0,1)**1.5,0); f-=np.where((b>t)&(b<t+1),a*.35*(1-(b-t)),0)
        sec=np.concatenate([[0],np.cumsum(60/s.bpm/f[:-1]/16)]); return lambda x:np.interp(x,b,sec)
    def check(s,text):
        for i,bar in enumerate(text.split('|')):
            L=sum(l for _,l,_ in parse(bar)); assert abs(L-s.beats)<1e-6,f'{s.id} ô {i+1}: {L} phách "{bar.strip()}"'
    def lead(s,p,bar,text,vel=84,shift=0,swell=True,dyn=(1,1),arc=4):
        s.check(text); t=t0=bar*s.beats; toks=parse(text); total=sum(l for _,l,_ in toks); inst=s.parts[p].inst; gay=inst in GAY
        for n,(pitch,l,orn) in enumerate(toks):
            if pitch is not None:
                q=s.key+shift+pitch; pos=(t-t0)/total; ph=((t-t0)/(arc*s.beats))%1
                v=vel*np.interp(pos,[0,1],dyn)+7*np.sin(np.pi*min(1,ph*1.15))-3+(5 if (t%s.beats)<.01 else -3 if (t%1)>.01 else 0)+s.r.uniform(-3,3); j=s.r.uniform(-.012,.018); lg=() if gay else ('lg',)
                base=lg+(('sl',) if '/' in orn else ())+(('vb',) if '~' in orn else ())
                if '^' in orn: s.note(p,t+j,.12,q+2 if (pitch%12) in(0,2,5,7) else q+3,v*.8,lg); s.note(p,t+j+.12,l-.12,q,v,base)
                elif 'v' in orn: s.note(p,t+j,.13,q-2 if (pitch%12) in(2,4,9) else q-3,v*.75,lg); s.note(p,t+j+.13,l-.13,q,v,base)
                elif '*' in orn and inst=='tranh' and l>=1: s.note(p,t+j,l,q,v*.92,('tr',))
                elif '*' in orn:
                    k=max(3,int(round(l*4)))
                    for i in range(k): s.note(p,t+j+i*l/k,l/k,q,v*(.66+.34*i/k) if i else v)
                else: s.note(p,t+j,l*(1 if not gay else 1.15),q,v,base)
            t+=l
        return t
    def hoa(s,p,bar,text,vel=78,shift=0,busy=.6): # đàn tranh hoà theo giai điệu: song thanh, láy, chạy nối
        s.check(text); t=bar*s.beats; T=parse(text); pcs=sorted({x%12 for x,_,_ in T if x is not None})
        for n,(pitch,l,orn) in enumerate(T):
            if pitch is not None:
                q=s.key+shift+pitch; j=s.r.uniform(-.008,.02); v=vel+(6 if (t%s.beats)<.01 else 0)+s.r.uniform(-5,5); nx=next((x for x,_,_ in T[n+1:] if x is not None),pitch)
                s.note(p,t+j,l*1.2,q,v,(('sl',) if '/' in orn or (l>=1 and s.r.random()<.25) else ())+(('vb',) if l>=1.5 else ()))
                if l>=3: s.note(p,t+.5,1,q-12,v*.78); s.note(p,t+1,l-1.05,q,v*.72,('tr',))
                elif l>=1.5: s.note(p,t+.5,.6,q-12,v*.76); s.note(p,t+1,.6,q,v*.7); (l>=2 and s.note(p,t+1.5,.6,q-12,v*.72))
                elif l>=1:
                    if s.r.random()<busy:
                        step=[x+12*o for o in(-1,0,1,2) for x in pcs]; mid=[x for x in step if min(pitch,nx)<x<max(pitch,nx)]
                        s.note(p,t+.5,.5,(s.key+shift+mid[len(mid)//2]) if mid else q-12,v*.76)
                elif l>=.5 and s.r.random()<busy*.35 and nx!=pitch: s.note(p,t+.25,.3,q,v*.6)
            t+=l
    def arp(s,p,bar,chords,pats,step=.5,vel=62,shift=0,hold=1.6,dyn=(1,1)):
        pats=[pats] if isinstance(pats,str) else pats; n=int(round(s.beats/step))
        for i,c in enumerate(chords):
            cs=c.split('/'); t0=(bar+i)*s.beats; pat=pats[i%len(pats)].split(); g=np.interp(i/max(1,len(chords)-1),[0,1],dyn)
            for k in range(n):
                x=pat[k%len(pat)]
                if x=='.': continue
                cc=chord(cs[min(len(cs)-1,k*len(cs)//n)])
                for m,y in enumerate(x.split('+')): ix=int(y); s.note(p,t0+k*step+s.r.uniform(0,.02)+m*.03,step*hold,s.key+shift+cc[ix%6]+12*(ix//6),(vel+(8 if k==0 else 3 if k*step%2==0 else 0))*g+s.r.uniform(-6,6))
    def rai(s,p,bar,chords,vel=66,shift=0,idx='0 2 3 4 5',beat=0,gap=.045): # rải hợp âm
        for i,c in enumerate(chords):
            cc=chord(c.split('/')[0])
            for k,x in enumerate(idx.split()): s.note(p,(bar+i)*s.beats+beat+k*gap*s.bpm/60,s.beats,s.key+shift+cc[int(x)%6]+12*(int(x)//6),vel+k*1.5+s.r.uniform(-3,3))
    def pad(s,p,bar,chords,lo=52,hi=74,n=3,vel=56,dyn=(1,1),cc=('pd',)): # bè dây đi mượt: mỗi bè nhích ít nhất, nốt chung giữ nguyên
        run={}; seq=[]
        for i,c in enumerate(chords):
            cs=c.split('/')
            for j,x in enumerate(cs): seq.append(((bar+i)*s.beats+j*s.beats/len(cs),s.beats/len(cs),x))
        prev=s.voice.get(p); a,b=seq[0][0],seq[-1][0]+seq[-1][1]
        for t,L,x in seq:
            pcs={(s.key+z)%12 for z in chord(x)}; cand=[q for q in range(lo,hi+1) if q%12 in pcs]; best=None
            for co in itertools.combinations(cand,n):
                miss=len(pcs)-len({q%12 for q in co}); close=sum(1 for u,w in zip(co,co[1:]) if w-u<3)+(co[1]-co[0]<5 if n>2 else 0); mv=sum(min(abs(u-w),9) for u,w in zip(co,prev)) if prev and len(prev)==n else abs(np.mean(co)-(lo+hi)/2)
                k=mv+min(miss,3)*3.5+close*4+max(0,(co[-1]-co[0])-19)*.8
                if best is None or k<best[0]: best=(k,co)
            prev=best[1]; g=np.interp((t-a)/max(1,b-a),[0,1],dyn)
            for q in list(run):
                if q not in prev or run[q][1]-run[q][0]>=s.beats*2: u=run.pop(q); s.note(p,u[0],u[1]-u[0],q,u[2],cc)
            for q in prev:
                if q in run: run[q][1]=t+L
                else: run[q]=[t,t+L,vel*g+s.r.uniform(-2,2)]
        for q,u in run.items(): s.note(p,u[0],u[1]-u[0],q,u[2],cc)
        s.voice[p]=prev
    def bass(s,p,bar,chords,style='dai',vel=68,lo=36): # trầm: ngân dài, đi nhịp hoặc chạy nối sang hợp âm sau
        root=lambda c:lo+(s.key+chord(c)[0]-lo)%12; B=s.beats
        for i,c in enumerate(chords):
            cs=c.split('/'); t=(bar+i)*B; q=root(cs[0]); nx=root((chords[i+1] if i+1<len(chords) else chords[0]).split('/')[0]); five=q+7 if q+7<lo+17 else q-5
            if len(cs)>1: [s.note(p,t+k*B/len(cs),B/len(cs),root(x),vel,('lg',)) for k,x in enumerate(cs)]; continue
            if style=='dai': s.note(p,t,B,q,vel+s.r.uniform(-3,3),('lg',))
            elif style=='nhip': s.note(p,t,B*.5,q,vel+4); s.note(p,t+B*.5,B*.5,five,vel-6)
            elif style=='chay': s.note(p,t,1.5,q,vel+4,('lg',)); s.note(p,t+1.5,.5,five,vel-8,('lg',)); s.note(p,t+2,B-3,q+12 if q+12<lo+16 else five,vel-4,('lg',)); via=[z for z in range(lo-2,lo+18) if (z-s.key)%12 in(0,2,4,7,9) and 0<abs(z-nx)<=4 and (z<nx)==(q<nx)]; s.note(p,t+B-1,1,min(via,key=lambda z:abs(z-nx)) if via and nx!=q else five,vel-4,('lg',))
    def ost(s,p,bar,chords,pat,step=.5,vel=80,lo=43,dyn=(1,1),cc=('st',)): # nét kéo ngắn lặp: 0 gốc, 1 năm, 2 tám, 3 ba, chữ hoa là nhấn
        pat=pat.split(); n=int(round(s.beats/step))
        for i,c in enumerate(chords):
            cs=c.split('/'); g=np.interp(i/max(1,len(chords)-1),[0,1],dyn)
            for k in range(n):
                x=pat[(i*n+k)%len(pat)]
                if x=='.': continue
                ch=chord(cs[min(len(cs)-1,k*len(cs)//n)]); r0=lo+(s.key+ch[0]-lo)%12; third=next(((z-ch[0])%12 for z in ch if (z-ch[0])%12 in(3,4)),7); acc=x.endswith('!'); d=int(x.rstrip('!')); q=r0+[0,next(((z-ch[0])%12 for z in ch if (z-ch[0])%12 in(7,6,8)),7),12,third,12+third,19][d]
                s.note(p,(bar+i)*s.beats+k*step+s.r.uniform(-.006,.01),step*.8,q,(vel+(14 if acc else 0)+(6 if k*step%1==0 else 0))*g+s.r.uniform(-5,5),cc)
    def dap(s,p,bar,text,chords,lo,hi,vel=66,minlen=2): # câu đáp: lấp chỗ giai điệu ngân hoặc nghỉ
        T=parse(text); pcs=sorted({(s.key+x)%12 for x,_,_ in T if x is not None}); steps=[q for q in range(lo,hi+1) if q%12 in pcs]; t=0; cur=(lo+hi)//2
        for n,(pitch,l,orn) in enumerate(T):
            if l>=minlen:
                a=t+(0 if pitch is None else 1 if l<4 else 1.5); room=t+l-a
                if room>=1:
                    k=int(room/.5); k=min(k,s.r.choice([4,5,6])) if k>5 else k; e=min(len(chords)-1,int((t+l+.01)//s.beats)); goal={(s.key+z)%12 for z in chord(chords[e].split('/')[0])}; ends=[i for i,q in enumerate(steps) if q%12 in goal]
                    end=min(ends,key=lambda i:abs(steps[i]-cur)+s.r.uniform(0,5)); d=s.r.choice([-1,1]); shape=s.r.choice(['step','turn','leap'])
                    path=[end-d*(k-1-i) for i in range(k)] if shape=='step' else [end+[0,1,0,-1][(k-1-i)%4]*d for i in range(k)] if shape=='turn' else [end+(3*d if i==0 else -d*(k-1-i)) for i in range(k)]
                    a0=t+l-k*.5
                    for i,x in enumerate(path): x=max(0,min(len(steps)-1,x)); s.note(p,bar*s.beats+a0+i*.5+s.r.uniform(0,.02),.5 if i<k-1 else .9,steps[x],vel+4*np.sin(np.pi*i/k)+s.r.uniform(-4,4),('lg',) if s.parts[p].inst not in GAY else ())
                    cur=steps[max(0,min(len(steps)-1,end))]
            t+=l
    def drum(s,p,bar,bars,pat,name,step=.25,vel=88,sh=0,dyn=(1,1),dur=0):
        pat=pat.replace(' ','').replace('|',''); n=int(round(s.beats/step))
        for i in range(bars*n):
            c=pat[i%len(pat)]
            if c=='.': continue
            v={'X':1.14,'x':.9,'o':.68,'-':.48}[c]*np.interp(i/(bars*n),[0,1],dyn); s.note(p,bar*s.beats+i*step+s.r.uniform(-.005,.009),dur,(name,sh),vel*v+s.r.uniform(-4,4))
    def hit(s,p,bar,name,vel=80,beat=0,sh=0,dur=0,cc=()): s.note(p,bar*s.beats+beat,dur,(name,sh),vel,cc)
    def dang(s,p,bar,vel=70,long=False): s.note(p,bar*s.beats,0,('dang',0),108 if long else 60,('end',)); e=s.parts[p].ev; t,d,q,v,cc=e[-1]; e[-1]=(t,d,q,vel if not long else max(vel,78),cc)
    def vuot(s,p,bar,up=True,vel=66,beat=0): # á: tiếng vuốt dây thật, đổi về đúng giọng bài
        sh=((s.key-11+6)%12)-6; s.note(p,bar*s.beats+beat,0,('a-len' if up else 'a-xuong',sh),vel,('end',) if up else ())
    def stem(s,p,ev,N):
        sd=s.seed*31+sum(map(ord,p.name))
        return choir(s,p,ev,N) if p.inst=='ca' else hits(ev,N,sd) if p.inst=='trong' else pluck(p.inst,ev,N,sd) if p.inst in GAY else sing(p.inst,ev,N,sd)
    def render(s,tail=3.8,lufs=-19,out=None,probe=None): # probe(tên, sóng): để đo từng bè khi cần
        end=max(e[0]+e[1] for p in s.parts.values() for e in p.ev); w=s.clock(end); N=int((w(end)+tail)*SR); dry=np.zeros((N,2),'f4'); wet=np.zeros((N,2),'f4'); lead=np.zeros(N,'f4'); duck=None
        for p in sorted((p for p in s.parts.values() if p.ev),key=lambda p:not p.lead):
            if not p.lead and duck is None:
                k=int(.12*SR)//64; env=np.sqrt(np.convolve(lead[::64],np.ones(k)/k,'same')+1e-12); env=env/(np.percentile(env,85)+1e-9); duck=(1-.26*np.clip(np.interp(np.arange(N),np.arange(len(env))*64,env),0,1)).astype('f4'); del lead
            ev=sorted(((float(w(max(0,t))),float(w(max(0,t)+d)-w(max(0,t))),q,v,cc) for t,d,q,v,cc in p.ev),key=lambda e:e[0]); x=np.asarray(s.stem(p,ev,N),'f4')
            if p.hp: x=sosfilt(butter(2,p.hp,'hp',fs=SR,output='sos'),x,axis=0).astype('f4')
            if p.lp: x=sosfilt(butter(1,p.lp,'lp',fs=SR,output='sos'),x,axis=0).astype('f4')
            x*=np.float32(10**((-22+p.db-loud(x))/20)); a=(p.pan+1)*np.pi/4; m=x.mean(1)
            if p.lead: lead+=m**2
            elif p.inst!='trong': x*=duck[:,None]; m=x.mean(1)
            sd=(x[:,0]-x[:,1])*np.float32(p.wide/2); x[:,0]=(m+sd)*np.float32(np.cos(a)*1.41); x[:,1]=(m-sd)*np.float32(np.sin(a)*1.41); del m,sd
            if probe: probe(p.name,x,w)
            dry+=x*np.float32(1-p.rev*.35); wet+=x*np.float32(p.rev); del x
        ir=hall(s.room).astype('f4'); pre=int(.018*SR); wet[pre:]=wet[:-pre].copy(); wet[:pre]=0
        for c in(0,1): wet[:,c]=fftconvolve(wet[:,c],ir[:,c])[:N]
        dry+=sosfilt(butter(2,170,'hp',fs=SR,output='sos'),wet,axis=0).astype('f4'); del wet
        mix=tone(glue(sosfilt(butter(2,34,'hp',fs=SR,output='sos'),dry,axis=0)),.5,6); del dry
        g=np.sqrt((mix**2).mean(0)); mix*=np.sqrt(g.mean()/g)[None,:]**1.6 # cân hai loa
        f=int(3*SR); mix[-f:]*=np.linspace(1,0,f)[:,None]**1.4; mix[:int(.02*SR)]*=np.linspace(0,1,int(.02*SR))[:,None]
        if probe: probe('',mix,w)
        return save(mix,out or f'{HERE}/nhac/{s.id}.mp3',lufs,80,abr=True)
def glue(x,th=.55,ratio=2.2): # nén nhẹ cả dàn cho liền khối
    e=np.sqrt(np.convolve((x**2).mean(1)[::32],np.ones(180)/180,'same')); e=e/np.percentile(e,97); g=np.where(e>th,(e/th)**(1/ratio-1),1); g=np.convolve(np.pad(g,(60,60),'edge'),np.ones(121)/121,'valid'); return x*np.interp(np.arange(len(x)),np.arange(len(g))*32,g)[:,None]
def load(f):
    w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,w.getnchannels()).astype(float)/32768
_ir={}
def hall(room=1.0):
    sec=2.9*max(1,room)
    if room not in _ir:
        r=np.random.default_rng(5); n=int(sec*SR); t=np.arange(n)/SR; o=np.zeros((n,2))
        for c in(0,1):
            z=r.standard_normal(n)
            for lo,hi,T in((90,500,2.7),(500,2200,2.2),(2200,7500,1.15)): o[:,c]+=sosfilt(butter(2,[lo,hi],'bp',fs=SR,output='sos'),z)*np.exp(-6.9*t/(T*room))
            o[:,c]*=1-np.exp(-t/.018)
            for d,g in((.013+c*.004,.5),(.029-c*.005,.4),(.047+c*.006,.3)): o[int(d*SR),c]+=g*o[:,c].std()*22
        _ir[room]=o/np.sqrt((o**2).sum(0))*.75
    return _ir[room]
TARGET=((30,-20),(60,-11),(100,-7.5),(200,-6.5),(400,-6),(800,-7),(1600,-10),(3200,-14),(6400,-20),(12000,-30))
def tone(x,k=.62,lim=7):
    # kéo cân bằng âm sắc về một đường chung, để bản nào cũng rõ trên loa nhỏ
    n=4096; m=x.mean(1); F=(np.abs(np.fft.rfft(m[:len(m)//n*n].reshape(-1,n)*np.hanning(n),axis=1))**2).mean(0); fr=np.fft.rfftfreq(n,1/SR)
    c=[p[0] for p in TARGET]; e=[10*np.log10(F[(fr>=f/1.41)&(fr<f*1.41)].sum()+1e-20) for f in c]; tot=10*np.log10(F.sum()); d=np.array([t-(v-tot) for v,(_,t) in zip(e,TARGET)])
    d=np.clip((d-np.median(d))*k,-lim,lim); f2=np.fft.rfftfreq(8192,1/SR); g=10**(np.interp(np.log(np.maximum(f2,20)),np.log(c),d)/20)
    ir=np.roll(np.fft.irfft(g),4096)*np.hanning(8192); y=np.stack([fftconvolve(x[:,i],ir)[4096:4096+len(x)] for i in(0,1)],1)
    y/=np.percentile(np.abs(y),99.95)*1.3; return np.tanh(y*1.05)/1.05
def save(x,f,lufs=-19,kbps=96,mono=False,abr=False):
    os.makedirs(os.path.dirname(f),exist_ok=True); w=f[:-4]+'.wav'; y=(np.clip(x,-1,1)*32767).astype('<i2')
    o=wave.open(w,'wb'); o.setnchannels(1 if y.ndim==1 else 2); o.setsampwidth(2); o.setframerate(SR); o.writeframes(y.tobytes()); o.close()
    af=[]
    if lufs:
        import json
        r=subprocess.run(['ffmpeg','-hide_banner','-i',w,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
        I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1]); g=10**((lufs-I)/20)
        z=np.clip(x,-1,1)*g; k=.62; a=np.abs(z); z=np.where(a>k,np.sign(z)*(k+(.84-k)*np.tanh((a-k)/(.84-k))),z)
        o=wave.open(w,'wb'); o.setnchannels(1 if y.ndim==1 else 2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((z*32767).astype('<i2').tobytes()); o.close()
    subprocess.run(['ffmpeg','-y','-v','error','-i',w,*af,'-ar',str(SR),'-c:a','libmp3lame','-b:a',f'{kbps}k','-joint_stereo','1',*(['-abr','1','-compression_level','2'] if abr else []),f],check=True); os.remove(w); return f
