from soan import *
import sys
S={}
def song(f): S[f.__name__.replace('_','-')]=f; return f
# Chủ đề chung của game: nét đi lên 3 5 6 1', nghe ở Tông Môn rồi trở lại biến dạng trong nhiều bài khác.

@song
def tong_mon():
    s=Song('tong-mon',68,67,seed=3,sway=.016)
    s.part('dan','tranh',db=0,pan=-.18,rev=.3,lead=True).part('nhi','nhi',db=0,pan=.14,rev=.45,lp=8500,lead=True).part('tieu','tieu',db=-1,pan=.28,rev=.55,lead=True)
    s.part('nen','tranh',db=-7,pan=.34,rev=.4).part('hac','hac',db=-8,pan=-.4,rev=.45).part('day','day',db=-7,rev=.5,lp=7000).part('cao','vln',db=-8,pan=-.2,rev=.55,lp=8000).part('tram','cb',db=-9,pan=.08,rev=.3).part('vc','vc',db=-7,pan=.22,rev=.4)
    s.part('ken','horn',db=-10,pan=-.25,rev=.6).part('chuong','chuong',db=-15,pan=.4,rev=.6).part('go','trong',db=-9,rev=.5).part('phu','trong',db=-15,rev=.5)
    A="3/:1.5 5:.5 6:1 1'^:1 | 5~:3 3:1 | 2:1.5 3:.5 5/:1 6:1 | 3~:3 2:.5 3:.5 | 2:1.5 3:.5 5^:1 3:1 | 2:1 1:1 6,~:2 | 1:1.5 2:.5 3/:1 2^:1 | 1~:4"
    B="1'/:1.5 2':.5 3'^:1 2':1 | 1':.5 2':.5 6:1 1'~:2 | 6/:1.5 1':.5 2':1 1':.5 6:.5 | 5~:3 3:.5 5:.5 | 6:1.5 5:.5 3^:1 5:1 | 2:.5 3:.5 5:1 6~:2 | 5/:1.5 3:.5 2:1 3:.5 2:.5 | 1~:4"
    C="4/:2 5:1 6:1 | 1'~:3 6:1 | 5:1 4^:1 2:1 4:1 | 5~:4 | 6/:2 5:1 4:1 | 2~:3 1:1 | 2:1 4:1 5:1 6:1 | 5~:4"
    a=fit(A,['1','3','5','6','2','4','2/5','1']); b=fit(B,['6','4','2','1','6','2','5','1']); c=fit(C,['4','6','2','5','4','2','2','5'])
    P=['0 2 3 4 5 4 3 2','0 3 2 4 3 5 4 3','0 2 4 3 5 3 4 2','0 2 3 5 4 3 2 .']
    s.hit('phu',0,'gio',60); s.rai('hac',0,['1','6'],vel=60); s.pad('day',0,['1','6'],lo=50,hi=70,vel=50); s.arp('nen',0,['1','6'],P,vel=58); s.vuot('phu',2,vel=60)
    s.hoa('dan',2,A,vel=84); s.pad('day',2,a,lo=50,hi=70,vel=48); s.bass('tram',2,a,vel=58); s.arp('hac',6,a[4:],'0 . 3 . 4 . 3 .',vel=54); s.dap('tieu',2,A,a,67,81,vel=58,minlen=3); s.rit(10,.12)
    s.lead('nhi',10,A,vel=88); s.arp('nen',10,a,P,vel=64); s.pad('day',10,a,lo=50,hi=71,vel=56); s.bass('tram',10,a,vel=64); s.dap('tieu',10,A,a,69,83,vel=64); s.rit(18,.1); s.dang('phu',18,60)
    s.lead('tieu',18,B,vel=90,shift=-12); s.lead('cao',18,B,vel=70); s.arp('nen',18,b,P,vel=68); s.rai('hac',18,b,vel=62); s.pad('day',18,b,lo=50,hi=70,vel=62,dyn=(.9,1.1)); s.bass('tram',18,b,'chay',vel=68); s.dap('vc',18,B,b,48,62,vel=74); s.drum('go',18,8,'x.......-.....o.','dai',vel=62)
    s.rit(26,.2,3); s.hit('phu',26,'linh',58)
    s.lead('nhi',26,C,vel=78); s.arp('hac',26,c,['0 2 3 4 5 4 3 2','0 3 4 5 8 5 4 3'],vel=62); s.pad('day',26,c,lo=48,hi=67,vel=50); s.dap('dan',26,C,c,67,86,vel=72,minlen=3); s.rai('chuong',26,c[::2]*1,vel=50,idx='4',shift=12); s.rit(34,.22,3); s.dang('phu',34,74); s.vuot('phu',34,vel=70)
    s.lead('nhi',34,B,vel=98); s.lead('cao',34,B,vel=88); s.hoa('dan',34,B,vel=70,busy=.3,shift=-12); s.arp('nen',34,b,P,vel=70); s.pad('day',34,b,lo=50,hi=72,n=4,vel=74,dyn=(1,1.08)); s.pad('ken',34,b,lo=53,hi=66,n=2,vel=70); s.bass('tram',34,b,'chay',vel=78); s.dap('vc',34,B,b,48,62,vel=80); s.drum('go',34,8,'X.......o...-.o.','dai',vel=76); s.hit('phu',34,'xao',72); s.rit(42,.24,3)
    s.hoa('dan',42,"3/:1.5 5:.5 6:1 1'^:1 | 5~:4 | 3:1 2:1 1:1 6,:1 | 1~:4",vel=76,busy=.2); s.pad('day',42,['1','6','2/5','1'],lo=50,hi=69,vel=48); s.bass('tram',42,['1','6','2/5','1'],vel=54); s.lead('tieu',43,"0:2 6:1 5:1 | 0:4 | 0:1 3:.5 5:.5 1'~:2",vel=60,shift=-12); s.rai('hac',45,['1'],vel=52,idx='0 2 3 4 5 8'); s.rit(46,.25,4)
    return s

@song
def tieu_vu():
    # Linh Trì: tĩnh tu, thưa và chậm, không trống
    s=Song('tieu-vu',54,62,seed=4,sway=.022,room=1.2)
    s.part('tieu','tieu',db=0,pan=.12,rev=.65,lead=True).part('nhi','nhi',db=-1,pan=-.15,rev=.65,lp=7000,lead=True).part('dan','tranh',db=-1,pan=-.25,rev=.45,lead=True)
    s.part('hac','hac',db=-6,pan=.3,rev=.55).part('day','day',db=-8,rev=.6,lp=6000).part('tram','cb',db=-11,rev=.4).part('ly','ly',db=-14,pan=-.4,rev=.7).part('chuong','chuong',db=-14,pan=.45,rev=.7).part('phu','trong',db=-16,rev=.7)
    M="6,~:3 1:1 | 2~:4 | 3^:2 2:1 1:1 | 6,~:4 | 5,:3 6,:1 | 1~:4 | 2:2 1^:1 6,:1 | 6,~:4"
    H="6/:3 5:1 | 3~:4 | 5^:2 3:1 2:1 | 3~:4 | 2:1.5 3:.5 5:1 6:1 | 1'~:3 6:1 | 5:1.5 3:.5 2^:1 1:1 | 6,~:4"
    c=fit(M,['6','4','1','6','5','4','2','6']); h=fit(H,['6','1','5','6','2','4','5','6'])
    s.hit('phu',0,'gio',56); s.hit('phu',0,'linh',50); s.arp('hac',0,['6','4'],'0 . 3 . 4 . 5 .',vel=54,hold=3); s.pad('day',0,['6','4'],lo=48,hi=67,vel=46)
    s.lead('tieu',2,M,vel=78); s.arp('hac',2,c,['0 . 3 . 4 . 5 .','0 . 3 4 5 . 4 .'],vel=56,hold=3); s.pad('day',2,c,lo=48,hi=67,vel=48); s.bass('tram',2,c,vel=52); s.dap('dan',2,M,c,62,78,vel=50,minlen=4); s.rit(10,.16,4)
    s.hit('phu',10,'linh',54); s.lead('nhi',10,H,vel=80); s.arp('hac',10,h,['0 2 3 4 5 4 3 2','0 3 4 5 8 5 4 3'],vel=58,hold=3); s.pad('day',10,h,lo=48,hi=69,n=4,vel=58,dyn=(.92,1.1)); s.bass('tram',10,h,vel=60); s.dap('tieu',10,H,h,62,79,vel=60,minlen=4); s.pad('ly',14,h[4:],lo=74,hi=86,n=2,vel=60); s.rit(18,.2,4)
    s.hit('phu',18,'linh',50); s.hoa('dan',18,M,vel=74,shift=12,busy=.4); s.pad('day',18,c,lo=48,hi=67,vel=50); s.bass('tram',18,c,vel=52); s.rai('chuong',18,c,vel=50,idx='4',shift=12,beat=2); s.dap('tieu',18,M,c,59,76,vel=58,minlen=3); s.rai('hac',18,c,vel=52,idx='0 2 3 4'); s.rit(26,.2,4)
    s.hit('phu',26,'gio',50); s.lead('tieu',26,"6,~:3 1:1 | 2:2 1:1 5,:1 | 6,~:4",vel=66); s.pad('day',26,['6','5','6'],lo=48,hi=65,vel=44); s.rai('hac',26,['6','5','6'],vel=50,idx='0 2 3 4 5'); s.rit(29,.25,5)
    return s

@song
def lien_vu():
    # Liên Vụ Đàm: nhịp ba như chèo thuyền giữa đầm sen
    s=Song('lien-vu',88,65,beats=3,seed=5,sway=.016)
    s.part('nhi','nhi',db=0,pan=.12,rev=.45,lp=8500,lead=True).part('sao','sao',db=-1,pan=.3,rev=.5,lead=True).part('dan','tranh',db=0,pan=-.15,rev=.35,lead=True)
    s.part('nen','tranh',db=-7,pan=-.35,rev=.4).part('hac','hac',db=-7,pan=.4,rev=.45).part('day','day',db=-8,rev=.5,lp=7000).part('tram','cb',db=-10,rev=.3).part('vc','vc',db=-7,pan=.2,rev=.4).part('phu','trong',db=-15,rev=.5).part('go','trong',db=-13,pan=-.3,rev=.4)
    A="5:1 6:.5 1':1 6:.5 | 5~:3 | 3:1 5:.5 6:1 5:.5 | 3~:3 | 2:1 3:.5 5:1 3:.5 | 2:1.5 1:1.5 | 6,:1 1:.5 2:1 3:.5 | 2~:3 | 5:1 6:.5 1'^:1 2':.5 | 1'~:3 | 6:1 5:.5 3:1 5:.5 | 6~:3 | 5:1 3:.5 2:1 3:.5 | 5,:1 6,:.5 1:1 2:.5 | 1~:3 | 0:3"
    B="1'/:2 2':1 | 3'~:3 | 2':1 1':.5 6:1 1':.5 | 6~:3 | 5:2 6:1 | 1':1.5 6:1.5 | 5^:1 3:.5 2:1 3:.5 | 5~:3 | 6:2 1':1 | 2'~:3 | 1':1 6:.5 5:1 6:.5 | 3~:3 | 2:1 3:.5 5^:1 6:.5 | 3:1 2:.5 1:1 6,:.5 | 1~:3 | 0:3"
    a=fit(A,['1','1','4','3','2','5','6','5','1','6','4','6','2','5','1','1']); b=fit(B,['6','1','5','6','1','4','2','5','4','2','6','1','2','5','1','1'])
    P=['0 2 3 4 3 2','0 3 4 5 4 3','0 2 4 3 4 2','0 3 2 4 3 .']
    s.hit('phu',0,'gio',56); s.arp('nen',0,['1','6','4','5'],P,vel=58); s.pad('day',0,['1','6','4','5'],lo=50,hi=69,vel=46); s.vuot('phu',4,vel=58)
    s.lead('nhi',4,A,vel=84,arc=8); s.arp('nen',4,a,P,vel=60); s.pad('day',4,a,lo=50,hi=69,vel=50); s.bass('tram',4,a,vel=58); s.dap('sao',4,A,a,72,88,vel=54,minlen=3); s.rit(20,.12,2)
    s.lead('sao',20,B,vel=84,arc=8); s.arp('hac',20,b,['0 2 3 4 5 4','0 3 4 5 8 5'],vel=62); s.rai('nen',20,b[::1],vel=60,idx='2 3 4 5'); s.pad('day',20,b,lo=50,hi=70,vel=58); s.bass('tram',20,b,vel=64); s.dap('vc',20,B,b,48,64,vel=72,minlen=3); s.drum('go',20,16,'o...o.-.o...','dan',vel=58); s.rit(36,.12,2)
    s.hoa('dan',36,A,vel=82,shift=0,busy=.4); s.arp('hac',36,a,'0 . 3 . 4 .',vel=54); s.pad('day',36,a,lo=50,hi=69,vel=52); s.bass('tram',36,a,vel=58); s.dap('nhi',36,A,a,65,82,vel=66,minlen=3); s.dang('phu',52,60); s.rit(52,.12,2)
    s.lead('nhi',52,B,vel=96,arc=8); s.lead('sao',52,B,vel=74,arc=8,shift=12); s.arp('nen',52,b,P,vel=68); s.arp('hac',52,b,'0 . 4 . 5 .',vel=58); s.pad('day',52,b,lo=50,hi=72,n=4,vel=72); s.bass('tram',52,b,vel=74); s.dap('vc',52,B,b,48,64,vel=80,minlen=3); s.drum('go',52,16,'x...o.-.o.-.','dan',vel=70); s.rit(68,.18,3)
    s.arp('nen',68,['1','6','2/5','1'],P,vel=56); s.pad('day',68,['1','6','2/5','1'],lo=50,hi=69,vel=46); s.lead('sao',68,"0:1 5:1 6:1 | 1'~:3 | 6:1 5:1 2:1 | 1~:3",vel=60); s.rit(72,.25,4)
    return s

@song
def vong_trieu():
    # Trấn Vọng Triều: phố bến rộn ràng
    s=Song('vong-trieu',104,60,seed=6,sway=.006)
    s.part('sao','sao',db=0,pan=.18,rev=.32,lead=True).part('ty','ty',db=0,pan=-.25,rev=.22,lead=True).part('nhi','nhi',db=-1,pan=.05,rev=.35,lead=True)
    s.part('dan','tranh',db=-6,pan=.38,rev=.28).part('bat','pizz',db=-7,rev=.28).part('day','day',db=-9,rev=.4,lp=7000).part('mo','trong',db=-13,pan=-.45,rev=.25).part('trong','trong',db=-7,rev=.3).part('phu','trong',db=-14,pan=.3,rev=.4)
    A="5:.5 5:.5 6:.5 5:.5 3:1 5:1 | 1':1 6:.5 5:.5 3^:2 | 2:.5 3:.5 5:.5 3:.5 2:1 1:1 | 2~:4 | 3:.5 3:.5 5:.5 3:.5 2:1 3:1 | 5:1 6:.5 5:.5 3^:2 | 2:.5 3:.5 2:.5 1:.5 6,:1 5,:1 | 1~:4"
    B="6:1 1':.5 6:.5 5:1 6:1 | 1':.5 2':.5 1':.5 6:.5 5^:2 | 3:.5 5:.5 6:.5 5:.5 6:1 1':1 | 2'~:4 | 3':1 2':.5 1':.5 6:1 1':1 | 5:.5 6:.5 1':.5 6:.5 5^:2 | 3:.5 2:.5 3:.5 5:.5 2:1 3:1 | 1~:4"
    C="3:.5 5:.5 6:1 1'^:2 | 0:4 | 2:.5 3:.5 5:1 3^:2 | 0:4 | 1:.5 2:.5 3:1 5:1 6:1 | 0:4 | 5:.5 6:.5 5:.5 3:.5 2:1 3:1 | 5~:4"
    a=fit(A,['1','6','2','5','1','6','5','1']); b=fit(B,['4','1','6','5','6','1','5','1']); c=fit(C,['6','6','2','1','4','4','2','5']); P=['0 . 3 2 . 3 4 3','0 . 3 4 . 3 2 3','0 2 3 . 4 3 . 2']
    def rh(b0,n,v=1): s.drum('mo',b0,n,'x...x.x.x...x.x.','mo',vel=66*v,dur=.3); s.drum('trong',b0,n,'x.....o.x...o...|x.....o.x..oo.o.','con',vel=74*v,dur=.6); s.drum('trong',b0,n,'....o.......o.-.','vanh',vel=62*v,dur=.3); s.drum('phu',b0,n,'-.o.-.o.-.o.-.o.','lac',vel=70*v)
    s.arp('dan',0,['1','6','4','5'],P,vel=62); rh(2,2,.85); s.drum('trong',3,1,'........x.xxX.X.','cao',vel=70,dur=.5)
    s.lead('sao',4,A,vel=86,shift=12); s.arp('dan',4,a,P,vel=62); s.ost('bat',4,a,'0 . 1 . 0 . 1 .',vel=72,cc=()); rh(4,8)
    s.lead('ty',12,A,vel=88,shift=12); s.arp('dan',12,a,P,vel=62); s.ost('bat',12,a,'0 . 1 . 0 . 1 .',vel=74,cc=()); rh(12,8); s.pad('day',12,a,lo=52,hi=70,vel=54); s.dap('sao',12,A,a,74,91,vel=66)
    s.lead('nhi',20,B,vel=90,shift=0); s.lead('sao',20,B,vel=74,shift=12); s.arp('dan',20,b,'0 2 3 4 3 2 4 3',vel=64); s.ost('bat',20,b,'0 . 1 . 2 . 1 .',vel=76,cc=()); rh(20,8); s.pad('day',20,b,lo=52,hi=72,vel=62)
    s.lead('ty',28,C,vel=92,shift=12); s.dap('sao',28,C,c,74,91,vel=82,minlen=4); s.drum('trong',28,8,'X...o...X...o.o.','con',vel=78,dur=.6); s.drum('mo',28,8,'x.x.x.x.x.x.x.xx','mo',vel=62,dur=.3); s.pad('day',32,c[4:],lo=52,hi=70,vel=60,dyn=(.8,1.2)); s.drum('trong',35,1,'x.x.xxx.xxxxXXXX','cao',vel=74,dyn=(.8,1.2),dur=.5); s.hit('phu',36,'bat',70)
    s.lead('sao',36,A,vel=94,shift=12); s.lead('ty',36,A,vel=84,shift=0); s.lead('nhi',36,A,vel=70,shift=12); s.arp('dan',36,a,P,vel=66); s.ost('bat',36,a,'0 . 1 . 2 . 1 .',vel=78,cc=()); rh(36,8,1.08); s.pad('day',36,a,lo=52,hi=72,vel=66)
    s.lead('nhi',44,B,vel=98); s.lead('sao',44,B,vel=88,shift=12); s.lead('ty',44,B,vel=70); s.arp('dan',44,b,'0 2 3 4 3 2 4 3',vel=68); s.ost('bat',44,b,'0 . 1 . 2 . 1 .',vel=82,cc=()); rh(44,8,1.1); s.pad('day',44,b,lo=52,hi=74,n=4,vel=74); s.hit('phu',44,'bat',74)
    s.arp('dan',52,['1','6','2/5','1'],P,vel=60); s.lead('sao',52,"5:.5 6:.5 5:.5 3:.5 5~:2 | 3:.5 5:.5 3:.5 2:.5 3~:2 | 2:.5 3:.5 2:.5 1:.5 6,:1 5,:1 | 1~:4",vel=72,shift=12); rh(52,2,.8); s.rit(56,.2,4)
    return s

@song
def sa_mac():
    # Xích Phong Sa Mạc: thang âm Hồ, trống da tay
    s=Song('sa-mac',90,62,seed=7,sway=.008)
    s.part('nhi','nhi',db=0,pan=.12,rev=.45,lp=8500,lead=True).part('ty','ty',db=0,pan=-.2,rev=.3,lead=True).part('tieu','tieu',db=-1,pan=.3,rev=.6,lead=True)
    s.part('nen','vc',db=-9,rev=.45).part('tram','cb',db=-10,rev=.3).part('cao','vln',db=-7,pan=-.2,rev=.5).part('dem','ty',db=-8,pan=-.38,rev=.3).part('trong','trong',db=-6,rev=.3).part('tay','trong',db=-8,pan=.22,rev=.25).part('lac','trong',db=-17,pan=-.35,rev=.25).part('phu','trong',db=-15,rev=.5).part('ken','horn',db=-9,pan=-.2,rev=.55)
    A="5/:1.5 b6:.5 5:1 4:1 | 3~:3 b2:.5 3:.5 | 4:1 3:.5 b2:.5 3^:1 1:1 | 1~:4 | 5:1 b6:.5 b7:.5 1'^:1 b7:1 | b6:1 5:.5 4:.5 5~:2 | 4:.5 3:.5 b2:1 3:.5 4:.5 b2:1 | 1~:4"
    B="1'/:2 b2':1 1':1 | b7:.5 b6:.5 5:1 b6~:2 | 5:1 4:.5 3:.5 4:1 5:1 | b6:.5 5:.5 4:1 3~:2 | b7,:1 1:1 b2:1 3:1 | 4:1 5:.5 b6:.5 5~:2 | 4:.5 3:.5 b2:1 b7,:1 b2:1 | 1~:4"
    a=fit(A,['1o','1o','b2','1o','1o','4m','b2','1o']); b=fit(B,['1o','b6','4m','4m','b2','1o','b7','1o'])
    def rh(b0,n,v=1):
        s.drum('trong',b0,n,'X.....x...x.....','dum',vel=88*v,sh=-2); s.drum('tay',b0,n,'..o-..x.o-x...o-','tek',vel=78*v); s.drum('tay',b0,n,'....x.......x..x','tak',vel=74*v); s.drum('lac',b0,n,'o.-.o.-.o.-.o.-.','lac',vel=74*v)
    dr=lambda b0,n,v=56:[(s.note('nen',b0*4+k*4,4.2,q,v,('pd',))) for k in range(n) for q in(50,57)]
    dr(0,6); s.hit('phu',0,'gio',50); s.lead('tieu',0,"5/~:3 b6:.5 5:.5 | 4:1 3:.5 b2:.5 3~:2 | 1:1 b2:.5 3:.5 4^:1 3:1 | b2:1.5 1:.5 1~:2",vel=76); s.rit(4,.15,3); rh(4,2,.85); s.arp('dem',4,['1o','1o'],'0 . 2 3 . 2 3 2',vel=62)
    s.lead('nhi',6,A,vel=86); s.pad('nen',6,a,lo=48,hi=64,vel=54); s.bass('tram',6,a,vel=60); s.arp('dem',6,a,['0 . 2 3 . 2 3 2','0 . 3 2 . 3 4 3'],vel=60,hold=1.1); rh(6,8); s.dap('tieu',6,A,a,69,82,vel=60,minlen=3)
    s.lead('ty',14,A,vel=94); s.pad('nen',14,a,lo=48,hi=64,vel=56); s.bass('tram',14,a,'nhip',vel=62); rh(14,8); s.dap('nhi',14,A,a,64,79,vel=74,minlen=3); s.pad('cao',18,a[4:],lo=62,hi=77,n=2,vel=54,cc=('pd','tm'))
    s.lead('nhi',22,B,vel=96); s.lead('cao',22,B,vel=80); s.pad('nen',22,b,lo=48,hi=64,vel=64); s.bass('tram',22,b,'nhip',vel=68); s.arp('dem',22,b,'0 2 3 2 4 3 2 3',vel=64,hold=1.1); rh(22,8,1.05); s.dap('ty',22,B,b,62,79,vel=78)
    s.drum('trong',30,4,'X..x..x.X.x.x...','dum',vel=94,sh=-2); s.drum('tay',30,4,'.-o.-ox.-o-xo-xx','tek',vel=84); s.drum('tay',30,4,'....X.......X.x.','tak',vel=82); dr(30,4,58); s.lead('ty',30,"1:.5 1:.5 b2:.5 3:.5 b2:.5 1:.5 b7,:1 | 1:.5 1:.5 3:.5 4:.5 5:.5 4:.5 3:1 | 5:.5 b6:.5 5:.5 4:.5 3:.5 4:.5 5:1 | b6:.5 5:.5 4:.5 3:.5 b2:.5 3:.5 b2:.5 b7,:.5",vel=92); s.dang('phu',34,72)
    s.lead('nhi',34,B,vel=102); s.lead('cao',34,B,vel=92); s.lead('ty',34,B,vel=74,shift=0); s.pad('ken',34,b,lo=50,hi=65,n=2,vel=76); s.pad('nen',34,b,lo=48,hi=64,vel=70); s.bass('tram',34,b,'nhip',vel=76); s.arp('dem',34,b,'0 2 3 2 4 3 2 3',vel=68,hold=1.1); rh(34,8,1.12); s.hit('phu',34,'xao',76); s.rit(42,.1,2)
    dr(42,4,52); s.lead('tieu',42,"5/~:3 b6:.5 5:.5 | 4:1 3:.5 b2:.5 3~:2 | 4:.5 3:.5 b2:1 b7,:1 b2:1 | 1~:4",vel=70); rh(42,2,.75); s.rit(46,.25,4)
    return s

@song
def rung_tuyet():
    # Rừng Tuyết: lạnh, trong, tiêu một mình giữa rừng
    s=Song('rung-tuyet',64,60,seed=8,sway=.02,room=1.15)
    s.part('tieu','tieu',db=0,pan=.1,rev=.65,lead=True).part('nhi','nhi',db=0,pan=-.12,rev=.6,lp=8000,lead=True).part('dan','tranh',db=0,pan=-.22,rev=.45,lead=True)
    s.part('chuong','chuong',db=-10,pan=.4,rev=.65).part('hac','hac',db=-6,pan=.3,rev=.5).part('day','day',db=-8,rev=.55,lp=7500).part('cao','vln',db=-8,pan=-.3,rev=.6).part('tram','cb',db=-10,rev=.35).part('vc','vc',db=-7,pan=.2,rev=.45).part('ly','ly',db=-15,pan=-.45,rev=.7).part('phu','trong',db=-16,rev=.6).part('go','trong',db=-11,rev=.6).part('ken','horn',db=-11,pan=.25,rev=.65)
    A="6:3 5:.5 6:.5 | 3~:4 | 5^:1.5 3:.5 2:1 3:1 | 6,~:4 | 1:1.5 2:.5 3:1 5:1 | 2~:4 | 3^:1 2:1 1:1 5,:1 | 6,~:4"
    B="1'/:2 2':1 1':1 | 6:1 5:1 6~:2 | 5:1.5 6:.5 1'^:1 6:1 | 2'~:4 | 3':1.5 2':.5 1':1 6:1 | 5:1.5 6:.5 3~:2 | 2:1 3:.5 5:.5 6:1 5:1 | 6~:4"
    a=fit(A,['6','3','2','6','4','5','1/5','6']); b=fit(B,['4','6','1','5','6','1','2/5','6'])
    s.hit('phu',0,'gio',60); s.arp('hac',0,['6','4','6','3'],'0 . 3 . 4 . 3 .',vel=54,hold=2.6); s.pad('day',0,['6','4','6','3'],lo=50,hi=69,vel=44); s.pad('ly',0,['6','4','6','3'],lo=75,hi=86,n=2,vel=60)
    s.lead('tieu',4,A,vel=82,shift=12); s.arp('hac',4,a,['0 . 3 . 4 . 3 .','0 . 3 4 5 . 3 .'],vel=56,hold=2.6); s.pad('day',4,a,lo=50,hi=69,vel=48); s.bass('tram',4,a,vel=54); s.rai('chuong',4,a,vel=50,idx='4',shift=12,beat=2); s.rit(12,.14,3)
    s.hoa('dan',12,A,vel=80,shift=12,busy=.5); s.arp('chuong',12,a,'5 . . 4 . . 3 .',vel=54,shift=12,hold=2.6); s.pad('day',12,a,lo=50,hi=70,vel=54); s.bass('tram',12,a,vel=58); s.dap('tieu',12,A,a,67,81,vel=62,minlen=3); s.rai('hac',12,a,vel=54,idx='0 2 3 4'); s.rit(20,.14,3); s.hit('phu',20,'gio',50)
    s.lead('nhi',20,B,vel=86); s.arp('hac',20,b,['0 2 3 4 5 4 3 2','0 3 4 5 8 5 4 3'],vel=62,hold=2.4); s.pad('day',20,b,lo=50,hi=72,vel=62,dyn=(.92,1.1)); s.bass('tram',20,b,vel=64); s.dap('vc',20,B,b,48,64,vel=74); s.dang('phu',28,74,True); s.rit(28,.14,3)
    s.lead('nhi',28,B,vel=98); s.lead('cao',28,B,vel=90,shift=0); s.lead('tieu',28,B,vel=70); s.arp('hac',28,b,'0 3 4 5 8 5 4 3',vel=68,hold=2.4); s.pad('day',28,b,lo=50,hi=74,n=4,vel=74); s.pad('ken',28,b,lo=52,hi=65,n=2,vel=68); s.bass('tram',28,b,'chay',vel=74); s.dap('vc',28,B,b,48,64,vel=80); s.drum('go',28,8,'x...............','dai',vel=72); s.rit(36,.2,4)
    s.lead('tieu',36,"6:3 5:.5 6:.5 | 3~:4 | 2:1.5 3:.5 5:2 | 6~:4",vel=66,shift=0); s.arp('hac',36,['6','3','2/5','6'],'0 . 3 . 4 . 5 .',vel=48,hold=3); s.pad('day',36,['6','3','2/5','6'],lo=50,hi=67,vel=44); s.pad('ly',36,['6','3','2/5','6'],lo=75,hi=86,n=2,vel=56); s.rit(40,.25,5)
    return s

@song
def dung_nham():
    # Dung Nham: nặng, trống lớn, kèn trầm
    s=Song('dung-nham',86,63,seed=9,sway=.004)
    s.part('ken','horn',db=0,pan=.15,rev=.5,lead=True).part('ty','ty',db=0,pan=-.25,rev=.28,lead=True).part('nhi','nhi',db=0,pan=.05,rev=.4,lp=8500,lead=True)
    s.part('tr','trom',db=-6,pan=.3,rev=.45).part('nen','vc',db=-5,pan=-.15,rev=.28).part('tram','cb',db=-7,rev=.25).part('day','day',db=-8,rev=.4).part('cao','vln',db=-5,pan=-.25,rev=.45).part('trong','trong',db=-4,rev=.4).part('timp','timp',db=-9,rev=.4).part('phu','trong',db=-11,pan=.2,rev=.5)
    A="6,~:3 1:1 | 7,:1 6,:1 3,~:2 | 6,:2 1:1 2:1 | 3~:4 | 4/:2 3:1 1:1 | 2:1 1:1 7,~:2 | 1:1 7,:1 6,:1 #5,:1 | 6,~:4"
    B="6/:2 1':1 7:1 | 6:1 5:1 3~:2 | 4:2 6:1 5:1 | 3~:4 | 2:1.5 3:.5 4:1 6:1 | 7:1.5 6:.5 #5~:2 | 6:1 1':1 7:1 #5:1 | 6~:4"
    a=fit(A,['6','3M','6','6','4','2','3M','6']); b=fit(B,['6','6','4','6','2','3M','3M','6']); O='0! . 0 0 2! . 0 1'
    def rh(b0,n,v=1,p='X...x..xX...x.x.|X...x..xX..xx.xx'): s.drum('trong',b0,n,'X.......x.......','dai',vel=92*v); s.drum('trong',b0,n,p,'con',vel=88*v,sh=-3,dur=.7); s.arp('timp',b0,['6']*n,'0 . . . 0 . . .',vel=78*v,shift=0)
    s.hit('phu',0,'chieng',84); s.ost('nen',0,['6','6','4','3M'],O,vel=74,lo=39); s.pad('tram',0,['6','6','4','3M'],lo=33,hi=44,n=1,vel=64); s.drum('trong',0,2,'X...............','dai',vel=92); rh(2,2,.85); s.dang('phu',4,70)
    s.lead('ken',4,A,vel=92); s.ost('nen',4,a,O,vel=78,lo=39); s.bass('tram',4,a,vel=72,lo=33); s.pad('day',4,a,lo=50,hi=68,vel=58,cc=('pd','tm')); rh(4,8)
    s.lead('ty',12,A,vel=98,shift=12); s.ost('nen',12,a,O,vel=80,lo=39); s.bass('tram',12,a,vel=72,lo=33); s.pad('day',12,a,lo=50,hi=70,vel=64); rh(12,8); s.dap('ken',12,A,a,51,65,vel=80,minlen=3); s.hit('phu',12,'xao',70); s.dang('phu',20,74)
    s.lead('nhi',20,B,vel=96); s.lead('cao',20,B,vel=84); s.ost('nen',20,b,O,vel=82,lo=39); s.bass('tram',20,b,vel=76,lo=33); s.pad('tr',20,b,lo=46,hi=60,n=2,vel=70); s.pad('day',20,b,lo=50,hi=68,vel=66); rh(20,8,1.04); s.dap('ken',20,B,b,51,67,vel=84); s.hit('phu',20,'chieng',84)
    s.drum('trong',28,2,'X..x..x.X..x..x.|X.x.X.x.XxXxXXXX','con',vel=92,sh=-3,dyn=(.75,1.15),dur=.7); s.drum('trong',28,2,'X.......X.......','dai',vel=96); s.ost('nen',28,['6','3M'],'0! 0 0 0 0! 0 0 0',vel=80,lo=39,dyn=(.8,1.15)); s.dang('phu',30,84,True)
    s.lead('ken',30,A,vel=104); s.lead('tr',30,A,vel=94); s.lead('cao',30,A,vel=98,shift=12); s.lead('nhi',30,A,vel=88,shift=12); s.ost('nen',30,a,O,vel=88,lo=39); s.bass('tram',30,a,vel=82,lo=33); s.pad('day',30,a,lo=50,hi=72,n=4,vel=78,cc=('pd','tm')); rh(30,8,1.12,'X.xxx.xxX.xxx.xX'); s.hit('phu',30,'chieng',96); s.hit('phu',34,'xao',86)
    s.ost('nen',38,['6','6'],O,vel=62,lo=39,dyn=(1,.6)); s.hit('trong',38,'dai',100); s.hit('phu',38,'chieng',88); s.pad('tram',38,['6','6'],lo=33,hi=44,n=1,vel=60)
    return s

@song
def bac_minh():
    # Biển Bắc Minh: sóng lớn, dàn dây rộng
    s=Song('bac-minh',84,58,beats=3,seed=10,sway=.012,room=1.15)
    s.part('sao','tieu',db=0,pan=.2,rev=.6,lead=True).part('nhi','nhi',db=0,pan=.05,rev=.55,lp=8500,lead=True).part('gd','vln',db=1,pan=-.2,rev=.5,lead=True).part('ken','horn',db=-2,pan=.25,rev=.55,lead=True)
    s.part('song','hac',db=-6,pan=-.3,rev=.5).part('day','day',db=-6,rev=.5).part('tram','cb',db=-8,rev=.35).part('vc','vc',db=-5,pan=.2,rev=.45).part('bien','trong',db=-17,rev=.4).part('timp','timp',db=-9,rev=.5).part('trong','trong',db=-7,rev=.5).part('phu','trong',db=-13,rev=.6).part('tr','trom',db=-9,pan=.3,rev=.5)
    A="6:2 1':1 | 2'~:3 | 3':1 2':.5 1':1 6:.5 | 5~:3 | 6:2 5:1 | 3:2 5:1 | 6:1 5:.5 3:1 2:.5 | 3~:3 | 6:2 1':1 | 2':2 3':1 | 5':1.5 3':1.5 | 2'~:3 | 1':1 2':.5 1':1 6:.5 | 5:1 6:.5 3:1 5:.5 | 6~:3 | 0:3"
    B="1':2 2':1 | 3'~:3 | 2':1 1':1 6:1 | 5~:3 | 4:2 6:1 | 1':2 6:1 | 2':1.5 1':.5 6:1 | 5~:3 | 3':2 2':1 | 5'~:3 | 3':1 2':1 1':1 | 6~:3 | 4:1 5:1 6:1 | 2':2 1':1 | 7:1.5 6:.5 #5:1 | 6~:3"
    a=fit(A,['6','2','6','1','4','6','2','3','6','4','1','5','4','3','6','6']); b=fit(B,['4','1','2','5','4','6','2','5','1','5','6','4','4','2','3M','6']); W=['0 2 3 4 5 8','8 5 4 3 2 1']
    for k in(0,8,20,36,52,68): s.hit('bien',k,'song',72)
    s.arp('song',0,['6','4','6','5'],W,vel=58,hold=2.6); s.pad('tram',0,['6','4','6','5'],lo=33,hi=45,n=1,vel=56); s.hit('phu',0,'chieng',56)
    s.lead('sao',4,A,vel=80,arc=8); s.arp('song',4,a,W,vel=58,hold=2.6); s.pad('day',4,a,lo=48,hi=67,vel=48); s.bass('tram',4,a,vel=58,lo=33); s.dap('nhi',4,A,a,64,79,vel=60,minlen=3); s.rit(20,.1,2)
    s.lead('nhi',20,B,vel=88,arc=8); s.arp('song',20,b,W,vel=62,hold=2.6); s.pad('day',20,b,lo=48,hi=70,vel=60); s.bass('tram',20,b,vel=66,lo=33); s.dap('vc',20,B,b,46,62,vel=76,minlen=3); s.drum('trong',20,16,'x...........','dai',vel=66); s.rit(36,.12,2); s.dang('phu',36,76,True)
    s.lead('gd',36,A,vel=94,arc=8); s.lead('nhi',36,A,vel=78,arc=8); s.arp('song',36,a,W,vel=66,hold=2.4); s.pad('day',36,a,lo=48,hi=70,n=4,vel=70); s.bass('tram',36,a,vel=72,lo=33); s.pad('ken',36,a,lo=50,hi=65,n=2,vel=66); s.dap('vc',36,A,a,46,62,vel=80,minlen=3); s.drum('trong',36,16,'x...o...o...','dai',vel=74); s.rit(52,.12,2); s.dang('phu',52,84,True)
    s.lead('gd',52,B,vel=104,arc=8); s.lead('ken',52,B,vel=96,shift=-12,arc=8); s.lead('nhi',52,B,vel=84,arc=8); s.arp('song',52,b,W,vel=72,hold=2.4); s.pad('day',52,b,lo=48,hi=72,n=4,vel=82,cc=('pd','tm')); s.pad('tr',52,b,lo=46,hi=60,n=2,vel=74); s.bass('tram',52,b,vel=80,lo=33); s.drum('trong',52,16,'X...o.o.x...','dai',vel=84); s.hit('phu',52,'bat',80); s.hit('phu',60,'bat',84); s.arp('timp',52,b,'0 . . . . .',vel=78,shift=0); s.rit(68,.18,3)
    s.arp('song',68,['6','4','5','6'],W,vel=54,hold=2.6); s.pad('day',68,['6','4','5','6'],lo=48,hi=67,vel=48); s.pad('tram',68,['6','4','5','6'],lo=33,hi=45,n=1,vel=52); s.lead('sao',68,"6:2 1':1 | 2':1 1':1 6:1 | 5:2 3:1 | 6~:3",vel=64); s.rit(72,.25,4)
    return s

@song
def khe_truc():
    # Võ Quán Khê Trúc: nhẹ, nhảy nhót
    s=Song('khe-truc',92,62,seed=11,sway=.008)
    s.part('sao','sao',db=0,pan=.18,rev=.38,lead=True).part('dan','tranh',db=0,pan=-.22,rev=.28,lead=True).part('nhi','nhi',db=-1,pan=.05,rev=.4,lead=True)
    s.part('nen','tranh',db=-7,pan=-.4,rev=.32).part('bat','pizz',db=-7,pan=.15,rev=.28).part('go','go',db=-10,pan=.35,rev=.3).part('mo','trong',db=-13,pan=.45,rev=.3).part('khuc','trong',db=-10,pan=-.2,rev=.3).part('day','day',db=-10,rev=.45,lp=6500).part('phu','trong',db=-16,rev=.5)
    A="3:.5 5:.5 6:1 5^:1 3:1 | 2:.5 3:.5 5:1 3~:2 | 6:.5 5:.5 3:1 2^:1 1:1 | 2~:4 | 3:.5 5:.5 6:1 1'^:1 6:1 | 5:.5 6:.5 3:1 2~:2 | 1:.5 2:.5 3:1 2:.5 1:.5 6,:1 | 1~:4"
    B="6:1 6:.5 1':.5 2'^:1 1':1 | 6:.5 5:.5 6~:3 | 5:1 5:.5 6:.5 1'^:1 6:1 | 5:.5 3:.5 5~:3 | 3:1 5:.5 3:.5 2:1 1:1 | 2:.5 3:.5 5:1 6^:2 | 5:.5 3:.5 2:1 3:.5 2:.5 6,:1 | 1~:4"
    C="1':.5 6:.5 5:.5 6:.5 1'^:2 | 0:4 | 6:.5 5:.5 3:.5 5:.5 6^:2 | 0:4 | 5:.5 3:.5 2:.5 3:.5 5:1 6:1 | 0:4 | 2:.5 3:.5 5:.5 6:.5 5:1 3:1 | 2~:4"
    a=fit(A,['1','5','6','5','1','2','6/5','1']); b=fit(B,['6','6','1','1','6','2','5','1']); c=fit(C,['4','4','6','6','2','2','2','5']); P=['0 . 3 . 2 4 . 3','0 . 3 4 . 2 3 .','0 2 . 3 4 . 3 2']
    def rh(b0,n,v=1): s.drum('mo',b0,n,'x.....x...x.....','mo',vel=62*v,dur=.3); s.drum('khuc',b0,n,'x.......o.o.....|x.......o.oo..o.','khuc',vel=66*v,dur=.5)
    s.arp('nen',0,['1','6','2','5'],P,vel=60); s.hit('phu',0,'gio',50); rh(2,2,.85); s.vuot('phu',4,vel=60)
    s.lead('sao',4,A,vel=86,shift=12); s.arp('nen',4,a,P,vel=62); s.ost('bat',4,a,'0 . . . 1 . . .',vel=74,cc=()); rh(4,8)
    s.hoa('dan',12,A,vel=88,shift=12,busy=.5); s.arp('go',12,a,'0 . 3 2 . 3 4 .',vel=60,hold=1,shift=12); s.pad('day',12,a,lo=50,hi=68,vel=50); s.ost('bat',12,a,'0 . . . 1 . 0 .',vel=74,cc=()); s.dap('sao',12,A,a,74,91,vel=66); rh(12,8,.9)
    s.lead('sao',20,B,vel=90,shift=12); s.lead('nhi',20,B,vel=74); s.arp('nen',20,b,'0 2 3 4 3 2 4 3',vel=64); s.arp('go',20,b,'0 . 3 2 . 3 4 .',vel=58,hold=1,shift=12); s.pad('day',20,b,lo=50,hi=70,vel=58); s.ost('bat',20,b,'0 . 1 . 0 . 1 .',vel=76,cc=()); rh(20,8)
    s.lead('dan',28,C,vel=94,shift=12); s.dap('sao',28,C,c,74,91,vel=84,minlen=4); s.drum('khuc',28,8,'x..o..x...o.o...','khuc',vel=70,dur=.5); s.drum('mo',28,8,'x...x...x...x.x.','mo',vel=60,dur=.3); s.ost('bat',28,c,'0 . . 0 . . 1 .',vel=74,cc=()); s.pad('day',32,c[4:],lo=50,hi=68,vel=54,dyn=(.85,1.15)); s.vuot('phu',36,vel=66)
    s.lead('sao',36,A,vel=94,shift=12); s.hoa('dan',36,A,vel=78,shift=0,busy=.4); s.lead('nhi',36,A,vel=72,shift=12); s.arp('nen',36,a,P,vel=66); s.ost('bat',36,a,'0 . 1 . 0 . 1 .',vel=78,cc=()); s.pad('day',36,a,lo=50,hi=70,vel=60); rh(36,8,1.08)
    s.arp('nen',44,['1','6','2/5','1'],P,vel=58); s.lead('sao',44,"3:.5 5:.5 6:1 5~:2 | 3:.5 5:.5 6:1 1'~:2 | 5:.5 3:.5 2:1 3:.5 2:.5 6,:1 | 1~:4",vel=70,shift=12); rh(44,2,.75); s.rit(48,.22,4)
    return s

@song
def tran_uyen():
    # Trấn Uyên: công thành, trống trận dồn
    s=Song('tran-uyen',138,65,seed=12,sway=.002)
    s.part('ken','horn',db=0,pan=.15,rev=.4,lead=True).part('nhi','nhi',db=0,pan=-.05,rev=.35,lead=True).part('gd','vln',db=0,pan=-.25,rev=.35,lead=True)
    s.part('ty','ty',db=-6,pan=-.35,rev=.2).part('nen','vc',db=-4,pan=.15,rev=.22).part('tram','cb',db=-7,rev=.2).part('vla','vla',db=-8,pan=-.2,rev=.3).part('dong','trom',db=-5,pan=.3,rev=.35).part('day','day',db=-9,rev=.4).part('trong','trong',db=-1,rev=.32).part('cao','trong',db=-6,pan=.25,rev=.3).part('phu','trong',db=-9,pan=-.2,rev=.45).part('timp','timp',db=-9,rev=.4)
    A="6,:2 1:1 2:1 | 3~:3 2:1 | 1:1 2:1 1:1 6,:1 | 5,~:4 | 6,:2 1:1 2:1 | 3:2 5:1 6:1 | 5:1 3:1 2:1 1:1 | 6,~:4"
    B="6:2 5:1 6:1 | 1'~:3 6:1 | 5:1 6:1 5:1 3:1 | 2~:4 | 3:2 5:1 6:1 | 1':1 6:1 5:1 3:1 | 2:1 3:1 1:1 5,:1 | 6,~:4"
    C="6/~:3 5:1 | 3~:4 | 2:1 3:1 5:1 3:1 | 2~:4 | 1:2 2:1 3:1 | 5:2 3:1 2:1 | 1:1 2:1 7,:1 #5,:1 | 6,~:4"
    a=fit(A,['6','6','4','5','6','1','5','6']); b=fit(B,['6','4','1','5','6','4','5','6']); c=fit(C,['6','1','2','5','4','1','3M','6'])
    R='0! 0 2 0 0! 0 2 0'; R2='0! . 0 0 0! . 0 0 0! . 0 0 0! 0 0 0'
    def rh(b0,n,v=1,f=0):
        s.drum('trong',b0,n,'X.......X.......','dai',vel=94*v,dur=1.2); s.drum('trong',b0,n,'X..xx.xxX..xx.x.|X..xx.xxX.xxxxxx' if not f else 'XxxXxxXxXxxXxxXX','con',vel=88*v,sh=-2,dur=.5); s.drum('cao',b0,n,'....X.......X...|....X.......X.xx','cao',vel=86*v,dur=.5)
    def nen(b0,ch,v=1): s.ost('nen',b0,ch,R,vel=84*v,lo=41); s.ost('tram',b0,ch,'0! . 0 . 0! . 0 .',vel=78*v,lo=29); s.ost('vla',b0,ch,R2,step=.25,vel=70*v,lo=53); s.ost('ty',b0,ch,'2! 1 2 1 5! 1 2 1 2! 1 2 1 4! 1 2 1',step=.25,vel=68*v,lo=53,cc=())
    s.hit('phu',0,'chieng',96); rh(0,4,.95); nen(2,['6','6'],.9); s.dang('phu',4,80)
    for k,(m,ch,b0) in enumerate(((A,a,4),(A,a,12),(B,b,20))):
        s.lead('ken',b0,m,vel=94+3*k,shift=-12); nen(b0,ch); rh(b0,8); s.hit('phu',b0,'bat',78); s.pad('day',b0,ch,lo=53,hi=72,vel=60+5*k,cc=('pd','tm'))
        if k: s.lead('nhi',b0,m,vel=94,shift=12 if m is A else 0); s.lead('gd',b0,m,vel=86,shift=12 if m is A else 0); s.ost('dong',b0,ch,'0! . . 0! . . 0 .',vel=84,lo=41)
    s.hit('phu',28,'chieng',90); s.lead('nhi',28,C,vel=90); s.pad('day',28,c,lo=53,hi=72,n=4,vel=62); s.bass('tram',28,c,vel=70,lo=29); s.drum('trong',28,8,'X...............|X.......x.......','dai',vel=72); s.dap('ken',28,C,c,53,69,vel=78,minlen=3); s.drum('cao',32,4,'x.......x.......|x...x...x...x...|x.x.x.x.x.x.x.x.|xxxxxxxxXXXXXXXX','cao',vel=78,dyn=(.7,1.15),dur=.5); s.ost('nen',32,c[4:],R,vel=76,lo=41,dyn=(.7,1.1)); s.dang('phu',36,90,True)
    for k,(m,ch,b0) in enumerate(((A,a,36),(B,b,44),(B,b,52))):
        if k==2: s.key+=2; ch=b
        s.lead('ken',b0,m,vel=102,shift=-12); s.lead('gd',b0,m,vel=100,shift=12 if m is A else 0); s.lead('nhi',b0,m,vel=96,shift=12 if m is A else 0); nen(b0,ch,1.06); rh(b0,8,1.06,k==2); s.hit('phu',b0,'bat',88); s.hit('phu',b0,'chieng',90); s.pad('day',b0,ch,lo=53,hi=74,n=4,vel=76,cc=('pd','tm')); s.ost('dong',b0,ch,'0! . . 0! . . 0! 0',vel=92,lo=41)
        if k: s.arp('timp',b0,ch,'0 . . . 0 . . .',vel=84,shift=0)
    s.key-=2; s.hit('trong',60,'dai',112); s.hit('phu',60,'chieng',104); s.hit('phu',60,'bat',92); s.ost('nen',60,['6'],'0! . . . . . . .',vel=100,lo=41); s.pad('day',60,['6'],lo=50,hi=72,n=4,vel=70)
    return s

@song
def van_moc():
    # Vạn Mộc Bí Cảnh: rừng già, bí ẩn, gõ gỗ
    s=Song('van-moc',78,58,seed=13,sway=.01,room=1.15)
    s.part('tieu','tieu',db=0,pan=.15,rev=.6,lead=True).part('nhi','nhi',db=0,pan=-.1,rev=.5,lp=8000,lead=True).part('dan','tranh',db=0,pan=-.25,rev=.4,lead=True)
    s.part('go','go',db=-7,pan=-.3,rev=.35).part('kal','kal',db=-9,pan=.4,rev=.4).part('nen','vc',db=-7,rev=.4).part('tram','cb',db=-9,rev=.3).part('day','day',db=-9,rev=.5,lp=6500).part('khuc','trong',db=-8,pan=.2,rev=.4).part('trong','trong',db=-7,rev=.45).part('phu','trong',db=-15,rev=.6).part('ken','horn',db=-9,pan=-.2,rev=.6)
    A="6,/:3 1:1 | b3~:4 | 2^:1.5 1:.5 6,~:2 | 5,:1 6,~:3 | 6,:1 1:1 2:1 b3:1 | 5/:2 3:1 2:1 | b3:1 2:.5 1:.5 2~:2 | 6,~:4"
    B="6/:1.5 5:.5 3~:2 | 5:1 3:.5 2:.5 3~:2 | 2:1.5 3:.5 5:1 6:1 | 5~:4 | 6:1 1'^:1 6:1 5:1 | 3:1 5:.5 3:.5 2~:2 | b3:1 2:1 1:1 5,:1 | 6,~:4"
    a=fit(A,['6','6','2','6','6','5','2','6']); b=fit(B,['6','1','2','5','4','2','2','6']); O=['0 . 3 4 . 3 . 5','0 . 4 3 . 5 . 3','0 3 . 4 . 5 3 .']
    def rh(b0,n,v=1): s.drum('khuc',b0,n,'x..o..x...o.x...|x..o..x...o.x.oo','khuc',vel=70*v,dur=.6); s.drum('khuc',b0,n,'......o...o...o.','khuccao',vel=58*v,dur=.5); s.drum('trong',b0,n,'X...............|X.......o.......','dai',vel=74*v)
    s.arp('go',0,['6']*4,O,vel=62,hold=1.2,shift=12); s.pad('nen',0,['6']*4,lo=40,hi=55,n=2,vel=52); s.hit('phu',0,'chieng',50); rh(2,2,.85)
    s.lead('tieu',4,A,vel=82,shift=12); s.arp('go',4,a,O,vel=62,hold=1.2,shift=12); s.pad('nen',4,a,lo=40,hi=57,n=2,vel=56); s.bass('tram',4,a,vel=58,lo=33); rh(4,8); s.dap('dan',4,A,a,58,74,vel=58,minlen=3)
    s.hoa('dan',12,A,vel=84,shift=12,busy=.5); s.arp('kal',12,a,'5 . . 4 . 5 . 3',vel=66,hold=2); s.arp('go',12,a,'0 . . 3 . . 4 .',vel=58,hold=1.2,shift=12); s.pad('nen',12,a,lo=40,hi=57,n=2,vel=58); s.bass('tram',12,a,vel=60,lo=33); s.pad('day',12,a,lo=52,hi=70,vel=52,cc=('pd','tm')); rh(12,8,.95); s.dap('tieu',12,A,a,65,80,vel=66,minlen=3)
    s.hit('phu',20,'chieng',58); s.lead('nhi',20,B,vel=90,shift=12); s.arp('go',20,b,'0 3 4 3 5 3 4 3',vel=64,hold=1.2,shift=12); s.pad('day',20,b,lo=48,hi=68,vel=62); s.bass('tram',20,b,vel=66,lo=33); s.dap('nen',20,B,b,46,62,vel=74); rh(20,8,1.05); s.dang('phu',28,72,True)
    s.lead('tieu',28,A,vel=92,shift=12); s.lead('nhi',28,A,vel=88,shift=12); s.pad('ken',28,a,lo=50,hi=63,n=2,vel=68); s.arp('go',28,a,'0 3 4 3 5 3 4 3',vel=68,hold=1.2,shift=12); s.arp('kal',28,a,'5 . . 4 . 5 . 3',vel=66,hold=2); s.pad('day',28,a,lo=48,hi=70,n=4,vel=70,cc=('pd','tm')); s.pad('nen',28,a,lo=40,hi=57,n=2,vel=70); s.bass('tram',28,a,vel=74,lo=33); rh(28,8,1.12); s.rit(36,.12,3)
    s.arp('go',36,['6']*3,O,vel=54,hold=1.2,shift=12); s.pad('nen',36,['6']*3,lo=40,hi=55,n=2,vel=48); s.lead('tieu',36,"6,~:3 1:1 | 2:1.5 1:.5 6,~:2 | 6,~:4",vel=66,shift=12); s.rit(39,.25,4)
    return s

@song
def xich_diem():
    # Xích Diễm Địa Cung: hầm lửa, nhịp đi quân
    s=Song('xich-diem',112,61,seed=14,sway=.003)
    s.part('ty','ty',db=0,pan=-.22,rev=.25,lead=True).part('ken','trom',db=0,pan=.2,rev=.4,lead=True).part('nhi','nhi',db=0,pan=-.05,rev=.35,lead=True)
    s.part('dan','tranh',db=-7,pan=-.4,rev=.25).part('nen','vc',db=-4,pan=.1,rev=.24).part('tram','cb',db=-7,rev=.2).part('day','day',db=-8,rev=.4).part('cao','vln',db=-5,pan=-.25,rev=.4).part('sung','horn',db=-5,pan=.3,rev=.45).part('trong','trong',db=-2,rev=.35).part('khung','trong',db=-7,pan=.25,rev=.3).part('phu','trong',db=-10,rev=.45)
    A="6,:1 6,:.5 1:.5 7,:1 6,:1 | 3,~:4 | 6,:1 6,:.5 1:.5 2:1 3:1 | 4:1 3:1 1~:2 | 4:1 4:.5 3:.5 1:1 3:1 | 2:1 1:.5 7,:.5 1~:2 | 7,:1 1:.5 7,:.5 6,:1 #5,:1 | 6,~:4"
    B="6:1 6:.5 5:.5 3:1 5:1 | 6~:4 | 1':1 7:.5 6:.5 #5:1 7:1 | 6~:4 | 4:1 4:.5 6:.5 5:1 4:1 | 3:1 2:.5 3:.5 1~:2 | 7,:1 1:.5 2:.5 3:1 #5:1 | 6~:4"
    a=fit(A,['6','3M','6','4','4','2','3M','6']); b=fit(B,['6','6','3M','6','4','6','3M','6']); R='0! 0 . 0 0! . 1 0'
    def rh(b0,n,v=1,f=0): s.drum('trong',b0,n,'X.......X.......','dai',vel=90*v,dur=1.5); s.drum('trong',b0,n,'X..x..x.X..x..x.|X..x..x.X..xx.xx' if not f else 'X.xx.xx.X.xx.xxx','con',vel=88*v,sh=-3,dur=.6); s.drum('khung',b0,n,'....X.......X...','da',vel=84*v); s.drum('khung',b0,n,'..-o..-o..-o..-o','vanh',vel=66*v,dur=.3)
    s.hit('phu',0,'chieng',88); s.ost('nen',0,['6','6','4','3M'],R,vel=80,lo=37); rh(0,4,.92); s.dang('phu',4,74)
    s.lead('ty',4,A,vel=98,shift=12); s.ost('nen',4,a,R,vel=82,lo=37); s.ost('tram',4,a,'0! . . . 0! . . .',vel=78,lo=30); rh(4,8)
    s.lead('ken',12,A,vel=98); s.arp('dan',12,a,'0 3 4 3 5 3 4 5',vel=66,hold=1); s.ost('nen',12,a,R,vel=84,lo=37); s.ost('tram',12,a,'0! . 0 . 0! . 0 .',vel=80,lo=30); s.pad('day',12,a,lo=49,hi=68,vel=62,cc=('pd','tm')); rh(12,8); s.hit('phu',12,'xao',72); s.dap('ty',12,A,a,61,78,vel=84,minlen=3)
    s.lead('nhi',20,B,vel=98); s.lead('cao',20,B,vel=86); s.ost('nen',20,b,R,vel=86,lo=37); s.ost('tram',20,b,'0! . 0 . 0! . 0 .',vel=82,lo=30); s.pad('day',20,b,lo=49,hi=68,vel=68); s.arp('dan',20,b,'0 3 4 5 4 3 5 4',vel=68,hold=1); rh(20,8,1.04); s.dap('sung',20,B,b,49,66,vel=86,minlen=3); s.hit('phu',20,'chieng',86)
    s.drum('trong',28,4,'X...X...X...X...|X..xX..xX..xX..x|X.x.X.x.X.x.X.x.|XxxxXxxxXXXXXXXX','con',vel=90,sh=-3,dyn=(.75,1.15),dur=.6); s.drum('trong',28,4,'X.......X.......','dai',vel=94); s.lead('ken',28,"6,~:4 | 1:2 7,:2 | 6,:2 4,:2 | 3,~:4",vel=92,dyn=(.85,1.15)); s.ost('nen',28,['6','6','4','3M'],'0! 0 0 0 0! 0 0 0',vel=80,lo=37,dyn=(.75,1.15)); s.dang('phu',32,88,True)
    s.lead('ken',32,A,vel=106); s.lead('sung',32,A,vel=98); s.lead('cao',32,A,vel=100,shift=12); s.lead('nhi',32,A,vel=92,shift=12); s.arp('dan',32,a,'0 3 4 5 4 3 4 5 4 3 4 5 8 5 4 3',step=.25,vel=66,hold=1.2); s.ost('nen',32,a,'0! 0 0 0 0! 0 1 0',vel=92,lo=37); s.ost('tram',32,a,'0! . 0 . 0! . 0 .',vel=88,lo=30); s.pad('day',32,a,lo=49,hi=70,n=4,vel=76,cc=('pd','tm')); rh(32,8,1.1,1); s.hit('phu',32,'bat',90); s.hit('phu',32,'chieng',94)
    s.lead('nhi',40,B,vel=102); s.lead('cao',40,B,vel=98); s.lead('ty',40,B,vel=86); s.lead('sung',40,B,vel=92,shift=-12); s.ost('nen',40,b,'0! 0 0 0 0! 0 1 0',vel=92,lo=37); s.ost('tram',40,b,'0! . 0 . 0! . 0 .',vel=88,lo=30); s.pad('day',40,b,lo=49,hi=70,n=4,vel=76); rh(40,8,1.1,1); s.hit('phu',40,'bat',88)
    s.hit('trong',48,'dai',110); s.hit('phu',48,'chieng',100); s.ost('nen',48,['6'],'0! . . . . . . .',vel=98,lo=37)
    return s

@song
def thien_loi():
    # Thiên Lôi Cổ Điện: hợp xướng, trống định âm, uy nghi
    s=Song('thien-loi',96,62,seed=15,sway=.004,room=1.25)
    s.part('ca','ca',db=-1,rev=.6,lp=6500,lead=True).part('ken','horn',db=0,pan=.2,rev=.5,lead=True).part('nhi','nhi',db=0,pan=-.1,rev=.45,lead=True).part('gd','vln',db=-1,pan=-.25,rev=.45,lead=True)
    s.part('nen','vc',db=-6,pan=.15,rev=.32).part('vla','vla',db=-8,pan=-.15,rev=.35).part('tram','cb',db=-7,rev=.3).part('day','day',db=-7,rev=.5).part('tr','trom',db=-5,pan=.3,rev=.5).part('timp','timp',db=-6,rev=.45).part('trong','trong',db=-4,rev=.45).part('ong','ong',db=-13,pan=-.35,rev=.7).part('phu','trong',db=-10,rev=.55).part('am','ca',db=-11,rev=.7,lp=5000)
    A="6:3 7:1 | 1'~:4 | 7:2 6:1 5:1 | 3~:4 | 4:2 6:2 | 5:1 3:1 6~:2 | 7:2 #5:2 | 6~:4"
    B="3':2 1':1 7:1 | 6~:4 | 2':2 1':1 6:1 | 7~:4 | 1':1.5 7:.5 6:1 5:1 | 4:1 5:1 6~:2 | 7:2 6:1 #5:1 | 6~:4"
    a=fit(A,['6','4','5','6','4','1','3M','6']); b=fit(B,['6','4','2','3M','4','4','3M','6']); O='0! 1 2 1 0! 1 2 1'
    def rh(b0,n,v=1,f=0): s.drum('trong',b0,n,'X.......X.......','dai',vel=92*v); s.arp('timp',b0,['6']*n,['0 . . 0 0 . . .','0 . . 0 0 . 0 0'],vel=84*v,shift=0); (f and s.drum('trong',b0,n,'X...x...X..xx.x.','con',vel=86*v,sh=-3,dur=.7))
    s.hit('phu',0,'chieng',92); s.hit('phu',0,'don',70); s.pad('am',0,['6','4','2','3M'],lo=55,hi=74,vel=66); s.pad('tram',0,['6','4','2','3M'],lo=33,hi=45,n=1,vel=66); rh(0,4,.9); s.note('ong',0,4,74,84); s.dang('phu',4,72,True)
    s.lead('ca',4,A,vel=92); s.ost('nen',4,a,O,vel=74,lo=45); s.bass('tram',4,a,vel=70,lo=33); s.pad('day',4,a,lo=50,hi=69,vel=54); rh(4,8); s.note('ong',16,4,74,78)
    s.lead('ken',12,A,vel=96,shift=-12); s.lead('gd',12,A,vel=84); s.ost('nen',12,a,O,vel=80,lo=45); s.ost('vla',12,a,'0! 1 2 1 0 1 2 1',step=.25,vel=70,lo=57); s.bass('tram',12,a,vel=74,lo=33); s.pad('am',12,a,lo=57,hi=76,vel=70); s.pad('tr',12,a,lo=45,hi=60,n=2,vel=70); rh(12,8,1,1); s.hit('phu',12,'xao',76); s.note('ong',48,4,74,80)
    s.lead('nhi',20,B,vel=92); s.pad('day',20,b,lo=50,hi=72,n=4,vel=64); s.bass('tram',20,b,vel=66,lo=33); s.pad('am',20,b,lo=57,hi=74,vel=64); s.drum('trong',20,8,'X...............','dai',vel=80); s.dap('nen',20,B,b,48,64,vel=78,minlen=2); s.hit('phu',20,'chieng',80); s.dang('phu',28,88,True)
    s.lead('ca',28,A,vel=104); s.lead('ken',28,A,vel=100,shift=-12); s.lead('gd',28,A,vel=96); s.ost('nen',28,a,O,vel=86,lo=45); s.ost('vla',28,a,'0! 1 2 1 4 1 2 1',step=.25,vel=76,lo=57); s.bass('tram',28,a,vel=80,lo=33); s.pad('tr',28,a,lo=45,hi=60,n=2,vel=80); s.pad('day',28,a,lo=50,hi=74,n=4,vel=74,cc=('pd','tm')); rh(28,8,1.08,1); s.hit('phu',28,'bat',88); s.hit('phu',28,'chieng',92); s.note('ong',112,4,74,90)
    s.lead('ca',36,B,vel=108); s.lead('nhi',36,B,vel=98); s.lead('gd',36,B,vel=100); s.lead('ken',36,B,vel=98,shift=-12); s.ost('nen',36,b,O,vel=88,lo=45); s.ost('vla',36,b,'0! 1 2 1 4 1 2 1',step=.25,vel=78,lo=57); s.bass('tram',36,b,vel=82,lo=33); s.pad('tr',36,b,lo=45,hi=60,n=2,vel=84); rh(36,8,1.1,1); s.hit('phu',36,'bat',92); s.note('ong',144,4,74,92); s.rit(44,.16,3)
    s.pad('am',44,['6','6'],lo=50,hi=72,n=4,vel=70); s.pad('day',44,['6','6'],lo=45,hi=69,n=4,vel=62); s.hit('trong',44,'dai',108); s.hit('phu',44,'chieng',100); s.note('ong',176,6,74,86)
    return s

@song
def dong_bang_mach():
    # Động Băng Mạch: hang băng, ngân và khoảng lặng
    s=Song('dong-bang-mach',52,57,seed=16,sway=.02,room=1.6)
    s.part('tieu','tieu',db=0,pan=.1,rev=.8,lead=True).part('nhi','nhi',db=-1,pan=-.15,rev=.75,lp=6500,lead=True)
    s.part('chuong','chuong',db=-6,pan=.35,rev=.75).part('ly','ly',db=-9,pan=-.3,rev=.75).part('hac','hac',db=-8,pan=-.35,rev=.65).part('day','day',db=-9,rev=.65,lp=5000).part('tram','cb',db=-8,rev=.45).part('phu','trong',db=-15,rev=.8).part('cao','vln',db=-12,pan=.3,rev=.7)
    M="0:2 3:2 | 6,~:4 | 0:1 1:1 7,:2 | 6,~:4 | 0:2 6,:1 1:1 | 4~:3 3:1 | 2:2 7,:2 | 6,~:4"
    N="6/~:3 5:1 | 3~:4 | 4:1.5 3:.5 1:2 | 7,~:4 | 1:1 2:1 3:1 6:1 | 5:1.5 3:.5 2~:2 | 1:1 7,:1 #5,:2 | 6,~:4"
    c=fit(M,['6','6','3','6','4','4','3M','6']); n=fit(N,['6','1','4','3M','6','2','3M','6'])
    s.hit('phu',0,'gio',58); s.pad('tram',0,['6']*3,lo=33,hi=45,n=1,vel=56); s.arp('chuong',0,['6','4','6'],'. 5 . . 4 . . 3',vel=58,hold=4,shift=12); s.pad('ly',1,['6','6'],lo=74,hi=86,n=2,vel=62)
    s.lead('tieu',3,M,vel=78,shift=12); s.pad('day',3,c,lo=45,hi=62,vel=46); s.pad('tram',3,c,lo=33,hi=45,n=1,vel=56); s.arp('chuong',3,c,['. 5 . . 4 . . .','. . 4 . . 3 . .'],vel=56,hold=4,shift=12); s.pad('ly',5,c[2:],lo=74,hi=86,n=2,vel=56); s.rit(11,.2,4)
    s.hit('phu',11,'linh',54); s.hit('phu',11,'chieng',42); s.lead('nhi',11,N,vel=82,shift=12); s.arp('hac',11,n,['0 . 3 . 4 . 5 .','0 . 4 . 5 . 3 .'],vel=58,hold=3.5); s.pad('day',11,n,lo=45,hi=64,n=4,vel=58,dyn=(.9,1.12)); s.pad('tram',11,n,lo=33,hi=45,n=1,vel=62); s.pad('cao',15,n[4:],lo=69,hi=84,n=2,vel=56,cc=('pd','tm')); s.dap('tieu',11,N,n,60,76,vel=62,minlen=4); s.rit(19,.22,4)
    s.hit('phu',19,'gio',50); s.lead('tieu',19,M,vel=74,shift=12); s.arp('hac',19,c,'0 . . 3 . . 4 .',vel=50,hold=4); s.arp('chuong',19,c,['5 . 4 . . 3 . 4','. 5 . 4 . . 3 .'],vel=58,hold=4,shift=12); s.pad('day',19,c,lo=45,hi=62,vel=48); s.pad('tram',19,c,lo=33,hi=45,n=1,vel=54); s.pad('ly',19,c,lo=74,hi=86,n=2,vel=58); s.rit(27,.2,4)
    s.pad('day',27,['6','6'],lo=45,hi=60,vel=42); s.pad('tram',27,['6','6'],lo=33,hi=45,n=1,vel=50); s.arp('chuong',27,['6'],'. 5 . . 4 . . 3',vel=52,hold=4,shift=12); s.rit(29,.2,4)
    return s

@song
def chien_boss():
    # Đánh boss
    s=Song('chien-boss',146,62,seed=17,sway=.002)
    s.part('nhi','nhi',db=0,pan=.05,rev=.32,lead=True).part('gd','vln',db=0,pan=-.25,rev=.32,lead=True).part('ken','trom',db=0,pan=.22,rev=.35,lead=True).part('dan','tranh',db=0,pan=-.15,rev=.22,lead=True)
    s.part('ty','ty',db=-6,pan=-.38,rev=.18).part('nen','vc',db=-3,pan=.15,rev=.2).part('tram','cb',db=-6,rev=.18).part('vla','vla',db=-7,pan=-.2,rev=.28).part('sung','horn',db=-4,pan=.3,rev=.4).part('day','day',db=-9,rev=.38).part('trong','trong',db=0,rev=.28).part('cao','trong',db=-5,pan=.25,rev=.28).part('phu','trong',db=-8,pan=-.2,rev=.42).part('timp','timp',db=-8,rev=.35)
    A="6,:1 3:1 2:.5 3:.5 1:1 | 2:.5 1:.5 6,~:3 | 6,:1 3:1 5:.5 6:.5 3:1 | 2~:4 | 6:1 5:.5 6:.5 3:1 5:1 | 2:.5 3:.5 1~:3 | 7,:1 1:.5 2:.5 3:1 #5,:1 | 6,~:4"
    B="6:1.5 1':.5 7:1 6:1 | 5:1 3~:3 | 4:1.5 6:.5 5:1 4:1 | 3~:4 | 6:1.5 1':.5 2':1 3':1 | 2':1 1':.5 7:.5 6~:2 | 7:1 6:.5 7:.5 #5:1 3:1 | 6~:4"
    C="6,~:4 | 1:2 7,:2 | 6,~:3 3,:1 | 4,~:4 | 6,:2 1:2 | 2:2 1:2 | 7,:2 #5,:2 | 3,~:4"
    a=fit(A,['6','6','6','5','4','1','3M','6']); b=fit(B,['6','1','4','3M','6','2','3M','6']); c=fit(C,['6','3M','6','4','6','2','3M','3M'])
    def nen(b0,ch,v=1): s.ost('nen',b0,ch,'0! 0 0 0! 0 0 0! 0 0! 0 0 0! 0 0 1! 0',step=.25,vel=84*v,lo=38); s.ost('tram',b0,ch,'0! . . 0! . . 0! .',vel=84*v,lo=26); s.ost('vla',b0,ch,'2! 1 2 1 5! 1 2 1 2! 1 2 1 4! 1 2 1',step=.25,vel=70*v,lo=50); s.ost('ty',b0,ch,'2! . 1 2! . 1 4! . 2! . 1 2! . 1 5! .',step=.25,vel=74*v,lo=50,cc=())
    def rh(b0,n,v=1,f=0):
        s.drum('trong',b0,n,'X.....x.X.......|X.....x.X...x...','dai',vel=98*v,dur=.9); s.drum('trong',b0,n,'X.xxX.xxX.xxX.xx|X.xxX.xxX.xxXxxx' if not f else 'XxxXxxXxXxxXxxXX','con',vel=88*v,sh=-3,dur=.45); s.drum('cao',b0,n,'....X.......X...|....X.......X.xx','cao',vel=90*v,dur=.45); s.drum('cao',b0,n,'....x.......x...','cai',vel=80*v,dur=.5)
    s.hit('phu',0,'chieng',104); s.hit('phu',0,'bat',92); nen(0,['6','6','4','3M'],.95); rh(0,4,.95); s.dang('phu',4,84)
    s.lead('dan',4,A,vel=104,shift=12); s.lead('ken',4,A,vel=90,shift=-12); nen(4,a); rh(4,8); s.hit('phu',4,'bat',84)
    s.lead('nhi',12,A,vel=102,shift=12); s.lead('gd',12,A,vel=98,shift=12); s.lead('sung',12,A,vel=92,shift=-12); nen(12,a,1.03); rh(12,8,1.03); s.hit('phu',12,'bat',86); s.pad('day',12,a,lo=50,hi=69,vel=64,cc=('pd','tm')); s.dap('dan',12,A,a,62,81,vel=90,minlen=3)
    s.lead('nhi',20,B,vel=102); s.lead('gd',20,B,vel=100); s.lead('sung',20,B,vel=94,shift=-12); nen(20,b,1.05); rh(20,8,1.05); s.hit('phu',20,'bat',90); s.hit('phu',20,'chieng',92); s.pad('day',20,b,lo=50,hi=70,vel=70,cc=('pd','tm')); s.arp('timp',20,b,'0 . . . 0 . . .',vel=86,shift=0)
    s.hit('phu',28,'chieng',106); s.lead('ken',28,C,vel=94,dyn=(.92,1.1)); s.lead('sung',28,C,vel=82); s.pad('day',28,c,lo=50,hi=72,n=4,vel=58,dyn=(.85,1.2),cc=('pd','tm')); s.ost('nen',28,c,'0! . . . 0! . . 0',vel=72,lo=38,dyn=(.9,1.15)); s.drum('trong',28,8,'X.......x.......|X.......x...x.x.','dai',vel=78,dyn=(.9,1.15)); s.dap('nhi',28,C,c,69,86,vel=88,minlen=4); s.drum('cao',34,2,'x.x.x.x.x.x.x.x.|xxxxxxxxXXXXXXXX','cao',vel=84,dyn=(.7,1.2),dur=.45); s.dang('phu',36,96,True)
    s.lead('nhi',36,A,vel=106,shift=12); s.lead('gd',36,A,vel=104,shift=12); s.lead('ken',36,A,vel=102,shift=-12); s.lead('dan',36,A,vel=84,shift=12); nen(36,a,1.08); rh(36,8,1.08); s.hit('phu',36,'bat',94); s.hit('phu',36,'chieng',96); s.pad('day',36,a,lo=50,hi=72,n=4,vel=76,cc=('pd','tm'))
    s.key+=2; s.lead('nhi',44,B,vel=110); s.lead('gd',44,B,vel=108); s.lead('sung',44,B,vel=102,shift=-12); s.lead('ken',44,B,vel=92,shift=-12); s.lead('dan',44,B,vel=78); nen(44,b,1.1); rh(44,8,1.12,1); s.hit('phu',44,'bat',98); s.hit('phu',44,'chieng',100); s.hit('phu',48,'bat',90); s.pad('day',44,b,lo=50,hi=74,n=4,vel=80,cc=('pd','tm')); s.arp('timp',44,b,'0 . . 0 0 . . .',vel=92,shift=0)
    s.hit('trong',52,'dai',114); s.hit('phu',52,'chieng',106); s.hit('phu',52,'bat',96); s.ost('nen',52,['6'],'0! . . . . . . .',vel=104,lo=38); s.ost('ken',52,['6'],'0! . . . . . . .',vel=104,lo=40); s.key-=2
    return s

@song
def giao_dau():
    # PK: hai kiếm khách đối đầu, đàn tranh và nhị đuổi nhau
    s=Song('giao-dau',134,64,seed=18,sway=.002)
    s.part('dan','tranh',db=0,pan=-.22,rev=.2,lead=True).part('nhi','nhi',db=0,pan=.22,rev=.3,lead=True).part('sao','sao',db=-2,pan=.1,rev=.32,lead=True).part('ty','ty',db=-1,pan=-.05,rev=.18,lead=True)
    s.part('dem','ty',db=-7,pan=-.4,rev=.18).part('nen','vc',db=-4,pan=.15,rev=.2).part('tram','cb',db=-7,rev=.18).part('day','day',db=-8,rev=.35).part('gd','vln',db=-4,pan=-.25,rev=.32).part('trong','trong',db=0,rev=.26).part('cao','trong',db=-5,pan=.25,rev=.26).part('mo','trong',db=-13,pan=.4,rev=.2).part('phu','trong',db=-9,pan=-.2,rev=.42)
    A="6:.5 6:.5 5:.5 6:.5 1':1 6:1 | 5:.5 3:.5 5:.5 6:.5 3:2 | 2:.5 3:.5 5:.5 3:.5 2:1 1:1 | 6,:.5 1:.5 2:.5 1:.5 6,:2 | 6:.5 6:.5 5:.5 6:.5 1':1 2':1 | 3':.5 2':.5 1':.5 2':.5 6:2 | 5:.5 6:.5 5:.5 3:.5 2:.5 3:.5 5:1 | 6*:4"
    B="3':2 2':1 1':1 | 2':1 1':.5 2':.5 6~:2 | 1':2 6:1 5:1 | 6:1 5:.5 6:.5 3~:2 | 2:1 3:.5 5:.5 6:1 1':1 | 2':1 3':.5 2':.5 1'~:2 | 6:.5 1':.5 6:.5 5:.5 3:1 5:1 | 6~:4"
    X="6:.5 1':.5 2':.5 1':.5 6:.5 5:.5 3:1 | 0:4 | 5:.5 6:.5 1':.5 6:.5 5:.5 3:.5 2:1 | 0:4 | 3:.5 5:.5 6:.5 1':.5 2':1 3':1 | 0:4 | 6:.25 1':.25 6:.25 5:.25 6:.25 5:.25 3:.25 5:.25 3:.25 2:.25 3:.25 5:.25 6:1 | 6*:4"
    Y="0:4 | 3':.5 2':.5 1':.5 2':.5 6~:2 | 0:4 | 1':.5 6:.5 5:.5 6:.5 3~:2 | 0:4 | 5':.5 3':.5 2':.5 3':.5 1'~:2 | 3':.5 2':.5 1':.5 6:.5 5:.5 6:.5 1':1 | 6~:4"
    a=fit(A,['6','1','2','6','6','4','5','6']); b=fit(B,['6','2','4','6','2','4','5','6']); x=fit(X,['6','6','5','5','6','1','5','6'])
    def nen(b0,ch,v=1): s.ost('nen',b0,ch,'0! . 0 0! . 0 0! . 0! . 0 0! 0 0 1! 0',step=.25,vel=86*v,lo=40); s.ost('tram',b0,ch,'0! . . 0! . . 0! .',vel=82*v,lo=28)
    def rh(b0,n,v=1,f=0):
        s.drum('trong',b0,n,'X.....x.X.......|X.....x.X..x....','dai',vel=96*v,dur=.8); s.drum('trong',b0,n,'X..X..x.X..X.xx.|X..X..x.X..X.xxx' if not f else 'X.xX.xX.X.xX.xxx','con',vel=90*v,sh=-2,dur=.45); s.drum('cao',b0,n,'......x.......x.|......x.....x.xx','cao',vel=88*v,dur=.4); s.drum('mo',b0,n,'x.x.x.x.x.x.x.xx','mo',vel=62*v,dur=.2)
    s.hit('phu',0,'chieng',100); rh(0,4,.95,1); nen(2,['6','6'],.95); s.vuot('phu',4,vel=92)
    s.lead('dan',4,A,vel=106); s.lead('ty',4,A,vel=86); nen(4,a); rh(4,8); s.hit('phu',4,'bat',80)
    s.lead('sao',12,A,vel=98,shift=12); s.lead('nhi',12,A,vel=94); s.lead('ty',12,A,vel=80); s.arp('dem',12,a,'0 3 4 3 5 3 4 3',vel=74,hold=1); nen(12,a,1.02); rh(12,8,1.02); s.pad('day',12,a,lo=52,hi=71,vel=60); s.hit('phu',12,'bat',82)
    s.lead('nhi',20,B,vel=104); s.lead('gd',20,B,vel=92); s.arp('dem',20,b,'0 3 4 5 4 3 5 4',step=.5,vel=76,hold=1); nen(20,b,1.03); rh(20,8,1.04); s.pad('day',20,b,lo=52,hi=71,vel=68,cc=('pd','tm')); s.dap('dan',20,B,b,64,85,vel=92); s.hit('phu',20,'chieng',90); s.hit('phu',20,'bat',84)
    s.lead('dan',28,X,vel=110); s.lead('nhi',28,Y,vel=106); s.drum('trong',28,8,'X.......X.......','dai',vel=78,dur=1,dyn=(.92,1.15)); s.drum('trong',28,8,'..x...x...x...x.|..x...x...x.xxxx','con',vel=70,sh=-2,dur=.4,dyn=(.9,1.2)); s.drum('mo',28,8,'x.x.x.x.x.x.x.x.','mo',vel=66,dur=.2); s.ost('nen',28,x,'0! . . . 0! . . .',vel=72,lo=40); s.drum('cao',34,2,'x...x...x...x...|x.x.x.x.xxxxXXXX','cao',vel=88,dyn=(.8,1.2),dur=.4); s.dang('phu',36,92,True)
    s.lead('nhi',36,A,vel=106); s.lead('sao',36,A,vel=98,shift=12); s.lead('dan',36,A,vel=92); s.lead('gd',36,A,vel=92); nen(36,a,1.08); rh(36,8,1.08,1); s.pad('day',36,a,lo=52,hi=72,n=4,vel=74,cc=('pd','tm')); s.hit('phu',36,'bat',92); s.hit('phu',36,'chieng',94)
    s.key+=2; s.lead('nhi',44,B,vel=110); s.lead('gd',44,B,vel=104); s.lead('sao',44,B,vel=88,shift=12); s.arp('dem',44,b,'0 3 4 5 4 3 5 4',vel=80,hold=1); nen(44,b,1.1); rh(44,8,1.12,1); s.pad('day',44,b,lo=52,hi=74,n=4,vel=80,cc=('pd','tm')); s.dap('dan',44,B,b,66,87,vel=96); s.hit('phu',44,'bat',96); s.hit('phu',44,'chieng',98)
    s.hit('trong',52,'dai',112); s.hit('phu',52,'chieng',104); s.ost('nen',52,['6'],'0! . . . . . . .',vel=104,lo=40); s.lead('dan',52,"6*:4",vel=96); s.key-=2
    return s

@song
def thap():
    # Thông Thiên Tháp: giữ giai điệu cũ của Tháp, phối lại
    s=Song('thap',146,62,seed=19,sway=.002)
    s.part('dan','tranh',db=0,pan=-.18,rev=.25,lead=True).part('sao','sao',db=-1,pan=.2,rev=.38,lead=True).part('nhi','nhi',db=0,pan=.05,rev=.35,lead=True).part('ken','horn',db=-1,pan=.25,rev=.42,lead=True)
    s.part('ty','ty',db=-7,pan=.38,rev=.22).part('nen','vc',db=-5,pan=.1,rev=.22).part('tram','cb',db=-8,rev=.2).part('day','day',db=-8,rev=.42).part('gd','vln',db=-4,pan=-.25,rev=.4).part('trong','trong',db=-2,rev=.33).part('cao','trong',db=-7,pan=.25,rev=.3).part('phu','trong',db=-10,rev=.45)
    M="1:2 5:1 6:1 | 1':2 6:1 5:1 | 2:2 1:2 | 5,~:4 | 6,:2 1:1 2:1 | 5:2 1':1 2':1 | 6:2 5:2 | 1~:4"
    B="3':2 2':1 1':1 | 2':2 6~:2 | 1':1 2':1 6:1 5:1 | 3~:4 | 5:2 6:1 1':1 | 2':2 3':1 2':1 | 1':1 6:1 5:1 6:1 | 1'~:4"
    a=fit(M,['1','6','2','5','4','1','5','1']); b=fit(B,['6','2','4','1','1','5','5','1']); R='0! . 0 2 . 0 1 .'
    def rh(b0,n,v=1,f=0): s.drum('trong',b0,n,'X.......x.......','dai',vel=90*v,dur=1.1); s.drum('trong',b0,n,'X...x..xX...x.x.|X...x..xX..xx.xx' if not f else 'X.xxx.xxX.xxx.xx','con',vel=86*v,sh=-2,dur=.5); s.drum('cao',b0,n,'....x.......x...','cao',vel=80*v,dur=.45)
    s.hit('phu',0,'chieng',82); s.ost('nen',0,['1','1','6','5'],R,vel=78,lo=38); rh(0,4,.9); s.vuot('phu',4,vel=76)
    s.hoa('dan',4,M,vel=94,busy=.4); s.ost('nen',4,a,R,vel=80,lo=38); s.ost('tram',4,a,'0! . . . 0 . . .',vel=76,lo=26); rh(4,8)
    s.lead('sao',12,M,vel=92,shift=12); s.hoa('dan',12,M,vel=78,busy=.3); s.arp('ty',12,a,'0 3 4 3 5 3 4 3',vel=68,hold=1); s.ost('nen',12,a,R,vel=82,lo=38); s.ost('tram',12,a,'0! . . . 0 . . .',vel=78,lo=26); s.pad('day',12,a,lo=50,hi=69,vel=58); rh(12,8); s.hit('phu',12,'xao',68)
    s.lead('nhi',20,B,vel=98); s.lead('gd',20,B,vel=84); s.arp('ty',20,b,'0 3 4 5 4 3 5 4',vel=70,hold=1); s.ost('nen',20,b,R,vel=84,lo=38); s.ost('tram',20,b,'0! . 0 . 0! . 0 .',vel=80,lo=26); s.pad('day',20,b,lo=50,hi=70,vel=66); rh(20,8,1.04); s.dap('dan',20,B,b,62,81,vel=84); s.hit('phu',20,'chieng',82)
    s.lead('ken',28,M,vel=96,shift=-12); s.pad('day',28,a,lo=50,hi=70,n=4,vel=66); s.ost('nen',28,a,'0! . . . 0! . . .',vel=80,lo=38); s.drum('trong',28,8,'X.......x.......','dai',vel=74); s.dap('sao',28,M,a,74,91,vel=82); s.drum('cao',34,2,'x...x...x...x...|x.x.x.x.xxxxXXXX','cao',vel=82,dyn=(.75,1.2),dur=.45); s.dang('phu',36,86,True)
    s.hoa('dan',36,M,vel=90,busy=.4); s.lead('sao',36,M,vel=94,shift=12); s.lead('nhi',36,M,vel=94); s.lead('ken',36,M,vel=90,shift=-12); s.arp('ty',36,a,'0 3 4 3 5 3 4 3',vel=74,hold=1); s.ost('nen',36,a,R,vel=88,lo=38); s.ost('tram',36,a,'0! . 0 . 0! . 0 .',vel=84,lo=26); s.pad('day',36,a,lo=50,hi=72,n=4,vel=72); rh(36,8,1.08,1); s.hit('phu',36,'bat',84)
    s.lead('nhi',44,B,vel=106); s.lead('gd',44,B,vel=100); s.lead('sao',44,B,vel=84,shift=12); s.lead('ken',44,B,vel=92,shift=-12); s.arp('ty',44,b,'0 3 4 5 4 3 5 4',vel=76,hold=1); s.ost('nen',44,b,R,vel=90,lo=38); s.ost('tram',44,b,'0! . 0 . 0! . 0 .',vel=86,lo=26); s.pad('day',44,b,lo=50,hi=74,n=4,vel=78); rh(44,8,1.12,1); s.dap('dan',44,B,b,62,81,vel=88); s.hit('phu',44,'bat',90); s.hit('phu',44,'chieng',90)
    s.hit('trong',52,'dai',108); s.hit('phu',52,'chieng',92); s.rai('dan',52,['1'],vel=84,idx='0 2 3 4 5 8'); s.pad('day',52,['1'],lo=50,hi=72,n=4,vel=64)
    return s

if __name__=='__main__':
    import time
    from concurrent.futures import ProcessPoolExecutor
    from dung import run
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(run,sys.argv[1:] or list(S)): print(r,flush=True)
