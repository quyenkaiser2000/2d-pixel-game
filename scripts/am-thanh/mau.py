"""Kho mẫu thu thật (CC0): đọc, cắt đầu, dò cao độ, cân lực rồi cất sẵn để dựng bài cho nhanh.
Đặt ba kho VCSL, VSCO-2-CE, aliexpress-erhu vào thư mục KHO_MAU (mặc định scripts/am-thanh/kho)."""
import numpy as np,glob,os,re,subprocess,pickle,functools
from concurrent.futures import ThreadPoolExecutor
SR=44100; HERE=os.path.dirname(os.path.abspath(__file__)); R=os.environ.get('KHO_MAU',HERE+'/kho')+'/'; CACHE=R+'cat/'
Z='VCSL/Chordophones/Zithers/Dan Tranh/'; W='VCSL/Aerophones/Edge-blown Aerophones/'; ST='VSCO-2-CE/Strings/'; BR='VSCO-2-CE/Brass/'
I='VCSL/Idiophones/'; M='VCSL/Membranophones/Struck Membranophones/'; VP='VSCO-2-CE/Percussion/'
# tên -> [(lớp, kiểu tệp, lực)]; lớp: sus ngân, stac ngắn, plk gảy/gõ có cao độ
PITCHED={
 'tranh':[('plk',Z+'Normal/*_mf_*',1),('plk',Z+'Normal/*_f_*',2),('plk',Z+'Normal/*_ff_*',3),('vib',Z+'Vibrato/*_mf_*',1),('vib',Z+'Vibrato/*_ff_*',3),('trem',Z+'Tremolo/*',2)],
 'nhi':[('sus','aliexpress-erhu/Samples/sus/*',2),('stac','aliexpress-erhu/Samples/stac/*',2)],
 'tieu':[('sus',W+'Baroque Tenor Recorder/SusVib/*',2),('sus',W+'Baroque Bass Recorder/SusVib/*',2),('stac',W+'Baroque Tenor Recorder/Staccato/*',2),('stac',W+'Baroque Bass Recorder/Staccato/*',2)],
 'sao':[('sus','VSCO-2-CE/Woodwinds/Flute/susvib/*',2),('stac','VSCO-2-CE/Woodwinds/Flute/stac/*_v2_*',2)],
 'vln':[('sus',ST+'Violin Section/susVib/*_v1*',1),('sus',ST+'Violin Section/susVib/*_v2*',3),('stac',ST+'Violin Section/Spic/*_v1*',1),('stac',ST+'Violin Section/Spic/*_v2*',3),('trem',ST+'Violin Section/Trem/*_v1*',1),('trem',ST+'Violin Section/Trem/*_v2*',3),('plk',ST+'Violin Section/Pizz/*_v2*',2)],
 'vla':[('sus',ST+'Viola Section/susvib/*_v1*',1),('sus',ST+'Viola Section/susvib/*_v2*',3),('stac',ST+'Viola Section/spic/*_v1*',1),('stac',ST+'Viola Section/spic/*_v2*',3),('trem',ST+'Viola Section/trem/*_v1*',1),('trem',ST+'Viola Section/trem/*_v2*',3)],
 'vc':[('sus',ST+'Cello Section/susvib/*_v1*',1),('sus',ST+'Cello Section/susvib/*_v3*',3),('stac',ST+'Cello Section/spic/*_v1*',1),('stac',ST+'Cello Section/spic/*_v2*',3),('trem',ST+'Cello Section/trem/*_v1*',1),('trem',ST+'Cello Section/trem/*_v2*',3),('plk',ST+'Cello Section/pizzT/*_v2*',2)],
 'cb':[('sus',ST+'Solo Contrabass/SusVib/*_v1*',1),('sus',ST+'Solo Contrabass/SusVib/*_v3*',3),('stac',ST+'Solo Contrabass/Spic/*_v1*',1),('stac',ST+'Solo Contrabass/Spic/*_v3*',3)],
 'horn':[('sus',BR+'F Horn/sus/*_v1*',1),('sus',BR+'F Horn/sus/*_v2*',2),('sus',BR+'F Horn/sus/*_v3*',3),('stac',BR+'F Horn/stac/*_v2*',1),('stac',BR+'F Horn/stac/*_v3*',3)],
 'trom':[('sus',BR+'Tenor Trombone/sus/*_v1*',1),('sus',BR+'Tenor Trombone/sus/*_v2*',2),('sus',BR+'Tenor Trombone/sus/*_v3*',3),('stac',BR+'Tenor Trombone/stac/*_v2*',1),('stac',BR+'Tenor Trombone/stac/*_v3*',2),('stac',BR+'Tenor Trombone/stac/*_v4*',3)],
 'hac':[('plk','VCSL/Chordophones/Composite Chordophones/Concert Harp/*_mf*',1),('plk','VCSL/Chordophones/Composite Chordophones/Concert Harp/*_f[12]*',3)],
 'ty':[('plk','VCSL/Chordophones/Composite Chordophones/Strumstick/Finger/*_vl1_*',1),('plk','VCSL/Chordophones/Composite Chordophones/Strumstick/Finger/*_vl2_*',2),('plk','VCSL/Chordophones/Composite Chordophones/Strumstick/Finger/*_vl3_*',3)],
 'chuong':[('plk',I+'Struck Idiophones/Hand Chimes/*',2)],
 'ong':[('plk',I+'Struck Idiophones/Tubular Bells 1/*_p*',1),('plk',I+'Struck Idiophones/Tubular Bells 1/*_f*',3)],
 'go':[('plk',I+'Struck Idiophones/Balafon/Hard Mallet/*_vl2_*',1),('plk',I+'Struck Idiophones/Balafon/Hard Mallet/*_vl3_*',3)],
 'kal':[('plk',I+'Plucked Idiophones/Kalimba, Tanzania/*',2)],
 'ly':[('sus',I+'Friction Idiophones/Wine Glasses/Sustains/*/*',2)],
 'timp':[('plk',M+'Timpani 1/Hit/*_v2_*',1),('plk',M+'Timpani 1/Hit/*_v3_*',2),('plk',M+'Timpani 1/Hit/*_v4_*',3)]}
# bộ gõ: tên -> các lớp lực từ nhẹ tới mạnh, mỗi lớp nhiều mẫu thay phiên
DRUMS={
 'dai':[[M+'Bass Drum 2/bassdrum_hit_mp*'],[M+'Bass Drum 2/bassdrum_hit_mf*'],[M+'Bass Drum 2/bassdrum_hit_f.*'],[M+'Bass Drum 2/bassdrum_hit_ff*']],
 'cai':[[M+'Bass Drum 1/*_v3_*'],[M+'Bass Drum 1/*_v5_*'],[M+'Bass Drum 1/*_v7_*']],
 'con':[[M+'Tom 2/Mallet/*HitM_v2*'],[M+'Tom 2/Mallet/*HitM_v3*'],[M+'Tom 2/Mallet/*HitM_v4*']],
 'cao':[[M+'Tom 1/Stick/*HitS_v2*'],[M+'Tom 1/Stick/*HitS_v3*'],[M+'Tom 1/Stick/*HitS_v4*']],
 'vanh':[[M+'Tom 1/*rim*',M+'Tom 2/*rim*']],
 'da':[[M+'Frame Drum/HDrumL_Hit_v2*'],[M+'Frame Drum/HDrumL_Hit_v3*']],
 'dan':[[M+'Frame Drum/HDrumS_Hit_v2*'],[M+'Frame Drum/HDrumS_Hit_v3*']],
 'dum':[[M+'Darbuka/Darbuka_1_hit_vl1*'],[M+'Darbuka/Darbuka_1_hit_vl2*']],
 'tek':[[M+'Darbuka/Darbuka_3_hit_vl1*'],[M+'Darbuka/Darbuka_3_hit_vl2*']],
 'tak':[[M+'Darbuka/Darbuka_4_hit_vl1*'],[M+'Darbuka/Darbuka_4_hit_vl2*']],
 'bong':[[M+'Conga/Conga_HitN_v1*'],[M+'Conga/Conga_HitN_v2*'],[M+'Conga/Conga_HitN_v3*']],
 'bongcao':[[M+'Conga/Quinto_HitN_v1*'],[M+'Conga/Quinto_HitN_v2*'],[M+'Conga/Quinto_HitN_v3*']],
 'mo':[[I+'Struck Idiophones/Woodblock/wood_click_pp*'],[I+'Struck Idiophones/Woodblock/wood_click_f_*'],[I+'Struck Idiophones/Woodblock/wood_click_ff*']],
 'khuc':[[I+'Struck Idiophones/Slit Drum/LogDrumLo_MedM_v1*'],[I+'Struck Idiophones/Slit Drum/LogDrumLo_MedM_v2*'],[I+'Struck Idiophones/Slit Drum/LogDrumLo_MedM_v3*']],
 'khuccao':[[I+'Struck Idiophones/Slit Drum/LogDrumHi_MedM_v1*'],[I+'Struck Idiophones/Slit Drum/LogDrumHi_MedM_v2*'],[I+'Struck Idiophones/Slit Drum/LogDrumHi_MedM_v3*']],
 'lac':[[I+'Struck Idiophones/Shaker, Small/Mid_ShakerHighFaster_Down*',I+'Struck Idiophones/Shaker, Small/Mid_ShakerHighFaster_Up*']],
 'chieng':[[I+'Struck Idiophones/Gong 1/gong_p.*'],[I+'Struck Idiophones/Gong 1/gong_mf*'],[I+'Struck Idiophones/Gong 1/gong_f.*'],[I+'Struck Idiophones/Gong 1/gong_fff*']],
 'thanh':[[VP+'../VSCO 1 Percussion/varMetal/Gong/gong_hit_p.*'],[VP+'../VSCO 1 Percussion/varMetal/Gong/gong_hit_mf.*'],[VP+'../VSCO 1 Percussion/varMetal/Gong/gong_hit_f.*']],
 'bat':[[I+'Struck Idiophones/Clash Cymbals 1/*_mp*'],[I+'Struck Idiophones/Clash Cymbals 1/*_mf*'],[I+'Struck Idiophones/Clash Cymbals 1/*_ff*']],
 'dang':[[I+'Struck Idiophones/Suspended Cymbal 1/*cresc_2s*'],[I+'Struck Idiophones/Suspended Cymbal 1/*cresc_4s*']],
 'xao':[[I+'Struck Idiophones/Suspended Cymbal 1/susCymb1_hit_mp*'],[I+'Struck Idiophones/Suspended Cymbal 1/susCymb1_hit_f1*'],[I+'Struck Idiophones/Suspended Cymbal 1/susCymb1_hit_fff*']],
 'gio':[[I+'Struck Idiophones/Mark Trees/Legacy/windchimes_slowDesc1*'],[I+'Struck Idiophones/Mark Trees/Legacy/windchimes_slowAsc1*']],
 'song':[['VCSL/Membranophones/Other Membranophones/Ocean Drum/*']],
 'linh':[[I+'Struck Idiophones/Hand Bells, Nepalese/*']],
 'don':[[M+'Bass Drum 2/bassdrum_cresc_short*'],[M+'Bass Drum 2/bassdrum_cresc_med*']],
 'a-len':[[Z+'Gliss/Gliss_Up_Slw_mf*'],[Z+'Gliss/Gliss_Up_Med_ff*']],'a-xuong':[[Z+'Gliss/Gliss_Dwn_Slw_mf*'],[Z+'Gliss/Gliss_Dwn_Med_ff*']]}
PC={'c':0,'d':2,'e':4,'f':5,'g':7,'a':9,'b':11}
def read(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(b,'f4').reshape(-1,2).astype('f4')
def named(f): # cao độ theo tên tệp, quãng tám tính sau
    m=re.findall(r'(?:^|[_\- ])([A-Ga-g])([#b]?)(\d)(?=[_\-.])',os.path.basename(f))
    if not m: return None
    n,a,o=m[0]; return PC[n.lower()]+{'#':1,'b':-1,'':0}[a]+12*(int(o)+1)
def tune(x,guess): # đo độ lệch cent quanh một cao độ, kèm mức chắc chắn
    e=np.abs(x).max(1); i=int(np.argmax(e>e.max()*.4)+.06*SR); s=x[i:i+int(.8*SR)].mean(1).astype(float)
    if len(s)<4000: return 0,0
    n=1<<17; F=np.abs(np.fft.rfft(s*np.hanning(len(s)),n)); best=(0,0)
    for c in range(-70,71,2):
        f=440*2**((guess-69+c/100)/12); k=[f*h*n/SR for h in range(1,7) if f*h<9000]; v=sum(F[int(round(q))]/(h+1)**.3 for h,q in enumerate(k)); best=max(best,(v,c))
    return best[1],best[0]
def octave(x,name): # quãng tám thật của mẫu, vì mỗi kho đánh số một kiểu
    out=[]
    for o in(-12,0,12,24):
        s=x[int(.05*SR):int(.9*SR)].mean(1).astype(float); n=1<<16; F=np.abs(np.fft.rfft(s*np.hanning(len(s)),n)); f=440*2**((name+o-69)/12)
        def at(q): k=int(round(q*n/SR)); return F[max(0,k-6):k+7].max() if 0<k<len(F)-8 else 0
        odd=at(f)+at(3*f)+at(5*f); half=at(f*.5)+at(f*1.5)+at(f*2.5); out.append((np.log((odd+1e-9)/(half+1e-9)) if odd>.06*F.max() else -9,o))
    ok=[o for v,o in out if v>1.2]; return min(ok) if ok else None
def auto(x,a,w=.4): # cao độ theo tự tương quan
    s=x[int(a*SR):int((a+w)*SR)].mean(1).astype(float); F=np.fft.rfft(s*np.hanning(len(s)),1<<17); ac=np.fft.irfft(np.abs(F)**2); lo,hi=int(SR/1400),int(SR/70); k=lo+int(np.argmax(ac[lo:hi]))
    for d in(2,3):
        j=round(k/d)
        if j>lo and ac[j-2:j+3].max()>.88*ac[k]: k=j-2+int(np.argmax(ac[j-2:j+3])); break
    return 69+12*np.log2(SR/k/440)
def clean(x,kind):
    e=np.abs(x).max(1); th={'sus':.05,'trem':.05,'stac':.04}.get(kind,.03); i=max(0,int(np.argmax(e>e.max()*th))-(90 if kind in('plk','vib','drum') else 260)); x=x[i:]
    x=x[:int({'sus':7,'trem':6,'stac':1.6,'drum':9}.get(kind,6)*SR)].copy(); f=min(60,len(x)); x[:f]*=np.linspace(0,1,f)[:,None]; g=min(int(.05*SR),len(x)); x[-g:]*=np.linspace(1,0,g)[:,None]; return x
def timpani(X,rows): # trống định âm: tên tệp không ghi nốt, tìm đỉnh trầm mạnh nhất
    out={}
    for x,(kind,lay,f) in zip(X,rows):
        s=x[int(.08*SR):int(1.6*SR)].mean(1).astype(float); n=1<<18; F=np.abs(np.fft.rfft(s*np.hanning(len(s)),n)); a,b=int(65*n/SR),int(230*n/SR); q=(a+np.argmax(F[a:b]))*SR/n
        r=np.sqrt(np.mean(x[:int(.35*SR)]**2)+1e-9); out.setdefault(kind,{}).setdefault(lay,[]).append((69+12*np.log2(q/440),(x*(.13/r)).astype('f4')))
    return out
def build(name):
    rows=[]
    if not os.path.isdir(R+'VCSL'): raise SystemExit('Chưa có kho mẫu ở '+R)
    for kind,pat,lay in PITCHED[name]:
        for f in sorted(glob.glob(R+pat)):
            if f.endswith('.wav') and (name=='timp' or named(f) is not None): rows.append((kind,lay,f))
    with ThreadPoolExecutor(4) as ex: X=list(ex.map(lambda r:clean(read(r[2]),r[0]),rows))
    if name=='timp': return timpani(X,rows),0,[0]
    votes=[octave(x,named(f)) for x,(k,l,f) in zip(X,rows) if k!='stac']; votes=[v for v in votes if v is not None]; off=max(set(votes),key=votes.count) if votes else 0
    out={}
    for x,(kind,lay,f) in zip(X,rows):
        p=named(f)+off; c,_=tune(x,p); c=c if abs(c)<66 else 0
        if kind=='vib': # dây rung bị nhấn căng lên, lấy cao độ giữa của đoạn rung
            d=np.median([auto(x,a) for a in(.25,.5,.75,1.0,1.25)])-p
            if p<56 or not -.2<d<.85: continue
            c=100*d
        if name=='kal' and not 50<p<76: continue
        if kind in('sus','trem'): a,b=int(.35*SR),int(1.6*SR); r=np.sqrt(np.mean(x[a:b]**2)+1e-9) if len(x)>b else np.sqrt(np.mean(x**2)+1e-9); x=x*(.12/r)
        else: r=np.sqrt(np.mean(x[:int(.35*SR)]**2)+1e-9); x=x*(.13/r)
        out.setdefault(kind,{}).setdefault(lay,[]).append((p+c/100,x.astype('f4')))
    return out,off,votes
def drums():
    out={}
    for n,layers in DRUMS.items():
        L=[]
        for pats in layers:
            v=[clean(read(f),'drum') for p in pats for f in sorted(glob.glob(R+p)) if f.endswith('.wav')]
            if v: L.append([x/np.abs(x).max() for x in v])
        out[n]=L
        if not L: print('thiếu mẫu',n)
    return out
def store(name,d): # dồn mọi mẫu vào một tệp phẳng để nhiều tiến trình đọc chung, không nhân bộ nhớ
    os.makedirs(CACHE,exist_ok=True); flat=[]; at=0
    def put(x):
        nonlocal at
        flat.append(np.asarray(x,'f4')); at+=len(x); return (at-len(x),len(x))
    idx={k:([[put(x) for x in v] for v in L] if name=='trong' else {l:[(float(p),put(x)) for p,x in X] for l,X in L.items()}) for k,L in d.items()}
    np.save(CACHE+name+'.npy',np.concatenate(flat)); pickle.dump(idx,open(CACHE+name+'.idx','wb'),4)
@functools.lru_cache(None)
def bank(name):
    if not os.path.exists(CACHE+name+'.idx'): store(name,drums() if name=='trong' else build(name)[0])
    X=np.load(CACHE+name+'.npy',mmap_mode='r'); idx=pickle.load(open(CACHE+name+'.idx','rb')); cut=lambda r:X[r[0]:r[0]+r[1]]
    return {k:([[cut(r) for r in v] for v in L] if name=='trong' else {l:[(p,cut(r)) for p,r in Y] for l,Y in L.items()}) for k,L in idx.items()}
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    def show(n):
        d,off,v=build(n); store(n,d)
        return f"{n:7} quãng tám {off:+d} ({v.count(off)}/{len(v)}) "+' | '.join(f"{k}: "+', '.join(f"lực {l}: {len(x)} mẫu {min(p for p,_ in x):.0f}-{max(p for p,_ in x):.0f} lệch {np.mean([abs(p-round(p)) for p,_ in x])*100:.0f}c" for l,x in L.items()) for k,L in d.items())
    globals()['show']=show
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(show,PITCHED): print(r,flush=True)
    d=drums(); store('trong',d); print({k:[len(l) for l in v] for k,v in d.items()})
