"""Vết va chạm vẽ từng khung: nhát cắt, tia lửa văng theo hướng chém, bụi. Mỗi hướng dựng riêng nên nét không bị răng cưa do xoay ảnh."""
import numpy as np
from PIL import Image
C=112; SS=4; F=6; D=8
P={'vang':[(255,255,255),(255,238,170),(255,176,62),(176,72,24)],'do':[(255,250,240),(255,196,150),(245,82,52),(122,20,30)],'kim':[(255,255,255),(255,244,150),(255,196,40),(168,92,10)]}
yy,xx=np.mgrid[0:C*SS,0:C*SS]; X=(xx+.5)/SS-C/2; Y=(yy+.5)/SS-C/2
def seg(ax,ay,bx,by,wa,wb): # nét thuôn từ a (dày wa) tới b (dày wb): 1 ở lõi, 0 ở mép
    dx,dy=bx-ax,by-ay; L=np.hypot(dx,dy)+1e-6; t=((X-ax)*dx+(Y-ay)*dy)/L**2; tc=np.clip(t,0,1); d=np.hypot(X-ax-tc*dx,Y-ay-tc*dy); w=wa+(wb-wa)*tc
    return np.clip(1-d/np.maximum(w,.01),0,1)*(w>.05)
def spark(ax,ay,bx,by,w): # đầu tia sáng rực, đuôi thuôn và nguội dần
    dx,dy=bx-ax,by-ay; L=np.hypot(dx,dy)+1e-6; t=((X-ax)*dx+(Y-ay)*dy)/L**2; tc=np.clip(t,0,1); d=np.hypot(X-ax-tc*dx,Y-ay-tc*dy); th=np.maximum(w*(.12+.88*tc**1.3),.05)
    return np.clip(1.25-d/th,0,1)*(.16+.95*tc**1.6)
def lens(cx,cy,a,L,w,bend=0,gap=0): # nhát cắt: thon hai đầu, hơi cong về trước
    ca,sa=np.cos(a),np.sin(a); u=(X-cx)*ca+(Y-cy)*sa; v=-(X-cx)*sa+(Y-cy)*ca; s=u/(L/2); v=v-bend*(1-s*s)
    th=w*np.clip(1-s*s,0,1)**1.35*(1-.35*np.maximum(0,s)); o=np.clip(1-np.abs(v)/np.maximum(th,.01),0,1)*(th>.3)
    if gap: o=o*(np.abs(s+.08)>gap)
    return o
def star(cx,cy,a,R,r): return np.maximum(np.maximum(seg(cx,cy,cx+R*np.cos(a),cy+R*np.sin(a),r,.2),seg(cx,cy,cx-R*.7*np.cos(a),cy-R*.7*np.sin(a),r,.2)),np.maximum(seg(cx,cy,cx+R*.6*np.sin(a),cy-R*.6*np.cos(a),r*.8,.2),seg(cx,cy,cx-R*.6*np.sin(a),cy+R*.6*np.cos(a),r*.8,.2)))
def blob(cx,cy,r): return np.clip(1-np.hypot(X-cx,(Y-cy)*1.12)/r,0,1)
def down(I): return I.reshape(C,SS,C,SS).mean((1,3))
def paint(I,pal,cut=(.74,.44,.2,.07)):
    o=np.zeros((C,C,4),'uint8')
    for c,t in list(zip(pal,cut))[::-1]: o[I>t]=(*c,255)
    return o
def frame(kind,k,a,pal,seed):
    r=np.random.default_rng(seed); S={'nhe':.62,'nang':1.,'chi':1.08}[kind]; I=np.zeros_like(X); sl=a+np.pi/2-.42 # nhát cắt chéo qua thân
    n={'nhe':7,'nang':15,'chi':18}[kind]; ang=a+r.normal(0,.42,n); sp=r.uniform(.55,1.25,n); ln=r.uniform(.6,1.2,n); lag=r.uniform(0,.9,n); drop=r.uniform(-.2,1,n)
    ix,iy=np.cos(a),np.sin(a)
    if k==0:
        I=np.maximum(I,lens(0,0,sl,56*S,7.5*S,3*S)); I=np.maximum(I,star(0,0,a,27*S,4.6*S)); I=np.maximum(I,blob(0,0,9*S)*1.25)
        if kind=='chi': I=np.maximum(I,lens(0,0,sl+1.25,50*S,5.5*S,-2))
    if k==1:
        I=np.maximum(I,lens(2*ix,2*iy,sl,76*S,5.4*S,5*S)); I=np.maximum(I,star(0,0,a,17*S,3.4*S))
        if kind=='chi': I=np.maximum(I,lens(2*ix,2*iy,sl+1.25,74*S,4.6*S,-4))
    if k==2:
        I=np.maximum(I,lens(5*ix,5*iy,sl,84*S,2.6*S,7*S,.16))
        if kind=='chi': I=np.maximum(I,lens(5*ix,5*iy,sl+1.25,84*S,2.4*S,-6,.18))
    if k==3: I=np.maximum(I,lens(8*ix,8*iy,sl,80*S,1.5*S,9*S,.42))
    if k>=1: # tia lửa: bay nhanh lúc đầu rồi hụt dần và rơi
        for g,v,l,b,d in zip(ang,sp,ln,lag,drop):
            q=k-b*.6
            if q<=.2: continue
            heat=max(.34,1.12-.17*q)
            far=v*S*(46*(1-np.exp(-q/1.7))+4); fall=d*1.1*max(0,q-1.2)**1.6*S; L=max(1.5,(17 if q<2.4 else 11)*l*S*(1-q/6.4)); w=max(.35,1.75*S**.5*(1-q/6.8))
            x,y=far*np.cos(g),far*np.sin(g)*.86+fall; tx,ty=x-L*np.cos(g),y-L*np.sin(g)*.86-fall*.25
            I=np.maximum(I,spark(tx,ty,x,y,w+.5)*heat)
    out=paint(down(I),pal)
    if kind!='nhe' and 1<=k<=5: # mảnh vụn tối bay ngược lại một chút cho có khối
        J=np.zeros_like(X)
        for _ in range(5): g=a+np.pi+r.normal(0,.9); d=(8+7*k)*r.uniform(.6,1.1); J=np.maximum(J,blob(d*np.cos(g),d*np.sin(g)*.8+.9*(k-1)**1.7,2.6*(1-k/7)))
        m=(down(J)>.22)&(out[...,3]==0); out[m]=(*pal[3],255)
    return out
def smooth(seed,n):
    r=np.random.default_rng(seed); g=r.random((n+3,n+3)); u=np.linspace(0,n,C*SS); i=u.astype(int); f=u-i; f=f*f*(3-2*f); a=g[np.ix_(i,i)]*(1-f)[None]+g[np.ix_(i,i+1)]*f[None]; b=g[np.ix_(i+1,i)]*(1-f)[None]+g[np.ix_(i+1,i+1)]*f[None]; return a*(1-f)[:,None]+b*f[:,None]
def dust(k,seed=4): # bụi tóe quanh chân: đám bụi méo mó, bẹt theo mặt đất, tan từ trong ra
    r=np.random.default_rng(seed); A=np.full_like(X,-9); H=np.full_like(X,-9); n=20; e=1-np.exp(-(k+.4)/1.5); N1=smooth(seed+k,13)*.7+smooth(seed+9+k,29)*.5-.6
    for i in range(n):
        g=2*np.pi*(i+r.uniform(-.5,.5))/n; lump=r.uniform(.55,1.25); R=r.uniform(.72,1.18)*(8+31*e); x,y=R*np.cos(g),R*np.sin(g)*.44+10-r.uniform(0,2.6)*k*lump; w=lump*[4.6,7.2,7.6,6.4,4.6,3.][k]
        q=1-np.hypot((X-x)/1.5,(Y-y)*1.15)/w; A=np.maximum(A,q); H=np.maximum(H,1-np.hypot((X-x+w*.35)/1.4,(Y-y+w*.42)*1.3)/(w*.8))
    A+=N1*(.75+.16*k); H+=N1*.9; a,h=down((A>.2).astype(float)),down((H>.34).astype(float)); o=np.zeros((C,C,4),'uint8'); al=[235,220,190,150,105,60][k]
    m=a>.45; o[m]=(148,128,102,al); o[m&(h>.5)]=(202,184,152,al); inner=np.zeros_like(m); inner[1:-1,1:-1]=m[2:,1:-1]&m[:-2,1:-1]&m[1:-1,2:]&m[1:-1,:-2]; low=m&~np.roll(m,-1,0); o[low]=(98,80,64,al); return o
rows=[]
for kind,pal in (('nhe','vang'),('nang','vang'),('chi','kim'),('nhe','do'),('nang','do')):
    rows.append(np.concatenate([np.concatenate([frame(kind,k,2*np.pi*d/D,P[pal],11+d*7+len(rows)*31) for k in range(F)],1) for d in range(D)],0))
import os
R=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'assets/effects/va-cham/')
sheet=np.concatenate(rows,1); dst=np.concatenate([dust(k) for k in range(F)],1)
Image.fromarray(sheet).save(R+'vet-chem.webp',lossless=True,quality=100,method=6); Image.fromarray(dst).save(R+'bui.webp',lossless=True,quality=100,method=6)
