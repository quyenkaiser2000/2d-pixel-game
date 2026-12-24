from soan import *
import sys
S={}
def song(f): S[f.__name__.replace('_','-')]=f; return f

@song
def tong_mon():
    s=Song('tong-mon',70,67,seed=3)
    s.part('dan','koto',gain=.95,pan=-.25,rev=.3).part('sao','shaku',gain=1.0,pan=.12,rev=.5).part('day','strings',gain=.55,rev=.45,lp=5200).part('tram','cello',gain=.6,pan=.1,rev=.3)
    s.part('dan2','harp',gain=.45,pan=.4,rev=.45).part('chuong','bells',gain=.22,pan=-.4,rev=.7).part('trong','taiko',gain=.42,rev=.5,lp=900)
    A="3:1.5 5:.5 6:1 1'^:1 | 5:3 3:1 | 2:1.5 3:.5 5:1 6:1 | 3~:4 | 2:1.5 3:.5 5^:1 3:1 | 2:1 1:1 6,~:2 | 1:1.5 2:.5 3:1 2^:1 | 1~:4"
    B="1'/:1.5 2':.5 1'^:1 6:1 | 5:1 6:1 1'~:2 | 6:1.5 1':.5 6^:1 5:1 | 3~:4 | 5:1.5 6:.5 5:1 3^:1 | 2:1 3:1 5~:2 | 6,:1 1:1 2:1 3:1 | 2~:4"
    ca=fit(A,['1','1','5','6','5','6','5','1']); cb=fit(B,['6','1','4','6','1','5','6','5'])
    s.arp('dan',0,['1','6','4','5'],'0 2 3 4 5 4 3 2',vel=60); s.pad('day',0,['1','6','4','5'],vel=46)
    s.lead('dan',4,A,vel=84,shift=0,swell=False); s.arp('dan2',4,ca,'0 . 2 . 3 . 4 .',vel=54); s.pad('day',4,ca,vel=48); s.pad('tram',4,ca,'0',vel=60)
    s.lead('sao',12,A,vel=84); s.arp('dan',12,ca,'0 2 3 4 5 4 3 2',vel=58); s.pad('day',12,ca,vel=54); s.pad('tram',12,ca,'0',vel=62)
    s.lead('sao',20,B,vel=92); s.arp('dan',20,cb,'0 3 2 4 3 5 4 2',vel=62); s.arp('dan2',20,cb,'5 . . 4 . . 3 .',vel=54); s.pad('day',20,cb,'2 3 4 5',vel=62); s.pad('tram',20,cb,'0',vel=70)
    s.lead('dan',28,A,vel=84,swell=False); s.lead('sao',28,"0:4 0:2 6:1 5:1 | 0:4 | 0:1 6:1 5:1 3:1 | 0:4 | 0:2 3:1 2:1 | 0:4 | 5~:4",vel=70); s.arp('dan2',28,ca,'0 . 2 3 4 . 3 .',vel=54); s.pad('day',28,ca,vel=54); s.pad('tram',28,ca,'0',vel=60)
    s.arp('dan',36,['1','1'],'0 2 3 4 5 8 9 11',vel=56); s.pad('day',36,['1','1'],vel=44)
    for b in(4,12,20,28,36): s.note('chuong',b*4,4,s.key-12,62)
    for b in range(20,28): s.note('trong',b*4,2,48,58)
    return s
@song
def tieu_vu():
    # Linh Trì: tĩnh tu, thưa và chậm
    s=Song('tieu-vu',54,62,seed=4)
    s.part('hac','harp',gain=1.0,pan=-.2,rev=.6).part('sao','shaku',gain=.8,pan=.15,rev=.8).part('nen','pad',gain=.6,rev=.5,lp=3600).part('day','strings',gain=.35,rev=.6,lp=3000)
    s.part('chuong','vib',gain=.4,pan=.4,rev=.7).part('khanh','tinkle',gain=.2,pan=-.5,rev=.8)
    M="6,~:3 1:1 | 2~:4 | 3^:2 2:1 1:1 | 6,~:4 | 5,:3 6,:1 | 1~:4 | 2:2 1^:1 6,:1 | 6,~:4"; H="6:3 5:1 | 3~:4 | 5^:2 3:1 2:1 | 3~:4 | 2:2 3:1 5:1 | 1~:4 | 2^:2 1:1 6,:1 | 6,~:4"; c=fit(M,['6','4','1','5','6','4','2','6'])
    s.arp('hac',0,c[:2],'0 . 3 . 4 . 5 .',vel=52,ring=4); s.pad('nen',0,c[:2],vel=50)
    s.lead('sao',2,M,vel=72); s.arp('hac',2,c,'0 . 3 . 4 5 . 3',vel=54,ring=4); s.pad('nen',2,c,vel=54); s.arp('chuong',2,c,'. . . . 5 . . .',vel=48,ring=4,shift=12)
    s.lead('sao',10,H,vel=80); s.arp('hac',10,c,'0 2 3 4 5 4 3 .',vel=56,ring=4); s.pad('nen',10,c,vel=58); s.pad('day',10,c,'2 4 5',vel=48); s.arp('chuong',10,c,'. . 5 . . . 4 .',vel=46,ring=4,shift=12)
    s.arp('hac',18,['6','4','6'],'0 . 3 . 4 . 5 .',vel=48,ring=4); s.pad('nen',18,['6','4','6'],vel=48)
    for b in(2,6,10,14,18): s.note('khanh',b*4,3,s.key+24,52)
    return s

@song
def lien_vu():
    # Liên Vụ Đàm: nhịp ba như chèo thuyền, đàn tam thập lục và nhị
    s=Song('lien-vu',88,65,beats=3,seed=5)
    s.part('tam','dulci',gain=.75,pan=-.3,rev=.4).part('nhi','violin',gain=.85,pan=.15,rev=.55,lp=5200).part('sao','flute',gain=.6,pan=.3,rev=.55).part('nen','warm',gain=.4,rev=.5,lp=3000).part('tram','cello',gain=.5,rev=.3).part('hac','harp',gain=.45,pan=.4,rev=.5)
    A="5:1 6:.5 1':1 6:.5 | 5~:3 | 3:1 5:.5 6:1 5:.5 | 3~:3 | 2:1 3:.5 5:1 3:.5 | 2:1.5 1:1.5 | 6,:1 1:.5 2:1 3:.5 | 2~:3 | 5:1 6:.5 1'^:1 2':.5 | 1'~:3 | 6:1 5:.5 3:1 5:.5 | 6~:3 | 5:1 3:.5 2:1 3:.5 | 5,:1 6,:.5 1:1 2:.5 | 1~:3 | 0:3"
    B="1'/:2 2':1 | 3'~:3 | 2':1 1':.5 6:1 1':.5 | 6~:3 | 5:2 6:1 | 1':1.5 6:1.5 | 5^:1 3:.5 2:1 3:.5 | 5~:3 | 6:2 1':1 | 2'~:3 | 1':1 6:.5 5:1 6:.5 | 3~:3 | 2:1 3:.5 5^:1 6:.5 | 3:1 2:.5 1:1 6,:.5 | 1~:3 | 0:3"
    a=fit(A,['1','1','4','1','2','5','6','5','1','6','4','6','2','5','1','1']); b=fit(B,['6','1','5','6','1','4','2','5','4','2','6','1','2','5','1','1'])
    P='0 2 3 4 3 2'
    s.arp('tam',0,['1','6','4','5'],P,vel=58); s.pad('nen',0,['1','6','4','5'],vel=48)
    s.lead('nhi',4,A,vel=82); s.arp('tam',4,a,P,vel=58); s.pad('nen',4,a,vel=50); s.pad('tram',4,a,'0',vel=56)
    s.lead('nhi',20,B,vel=90); s.arp('tam',20,b,'0 3 2 4 3 5',vel=62); s.arp('hac',20,b,'5 . 4 . 3 .',vel=52); s.pad('nen',20,b,vel=56); s.pad('tram',20,b,'0',vel=62)
    s.lead('sao',36,A,vel=80,shift=0); s.arp('tam',36,a,P,vel=56); s.pad('nen',36,a,vel=50); s.pad('tram',36,a,'0',vel=56)
    s.arp('tam',52,['1'],'0 2 3 4 5 8',vel=52); s.pad('nen',52,['1'],vel=44)
    return s

@song
def vong_trieu():
    # Trấn Vọng Triều: phố bến rộn ràng, sáo ngang và tỳ bà
    s=Song('vong-trieu',104,60,seed=6)
    s.part('sao','flute',gain=.85,pan=.15,rev=.35).part('ty','shami',gain=.6,pan=-.3,rev=.25,lp=6500).part('dan','koto',gain=.6,pan=.35,rev=.3).part('bat','pizz',gain=.6,rev=.3).part('mo','wood',gain=.2,pan=-.45,rev=.3).part('trong','taiko',gain=.35,rev=.3,lp=1400).part('day','strings',gain=.35,rev=.4,lp=4200)
    A="5':.5 5':.5 6':.5 5':.5 3':1 5':1 | 1'':1 6':.5 5':.5 3'^:2 | 2':.5 3':.5 5':.5 3':.5 2':1 1':1 | 2'~:4 | 3':.5 3':.5 5':.5 3':.5 2':1 3':1 | 5':1 6':.5 5':.5 3'^:2 | 2':.5 3':.5 2':.5 1':.5 6:1 5:1 | 1'~:4".replace("''","'").replace("5'","5").replace("6'","6").replace("3'","3").replace("2'","2").replace("1'","1'")
    A="5:.5 5:.5 6:.5 5:.5 3:1 5:1 | 1':1 6:.5 5:.5 3^:2 | 2:.5 3:.5 5:.5 3:.5 2:1 1:1 | 2~:4 | 3:.5 3:.5 5:.5 3:.5 2:1 3:1 | 5:1 6:.5 5:.5 3^:2 | 2:.5 3:.5 2:.5 1:.5 6,:1 5,:1 | 1~:4"
    B="6:1 1':.5 6:.5 5:1 6:1 | 1':.5 2':.5 1':.5 6:.5 5^:2 | 3:.5 5:.5 6:.5 5:.5 6:1 1':1 | 2'~:4 | 3':1 2':.5 1':.5 6:1 1':1 | 5:.5 6:.5 1':.5 6:.5 5^:2 | 3:.5 2:.5 3:.5 5:.5 2:1 3:1 | 1~:4"
    a=fit(A,['1','6','2','5','1','6','5','1']); b=fit(B,['4','1','6','5','6','1','5','1']); P='0 . 3 2 . 3 4 3'
    def rh(b0,n): s.drum('mo',b0,n,'x...x.x.x...x.x.',pitch=72,vel=70,dur=.3); s.drum('trong',b0,n,'x.....o.x...o...',pitch=55,vel=70)
    s.arp('dan',0,['1','6','4','5'],P,vel=60); rh(2,2)
    s.lead('sao',4,A,vel=84,shift=12); s.arp('dan',4,a,P,vel=60); s.arp('bat',4,a,'0 . . 1 . . 2 .',vel=70,ring=.9); rh(4,8)
    s.lead('ty',12,A,vel=84,shift=12,swell=False); s.arp('dan',12,a,P,vel=60); s.arp('bat',12,a,'0 . . 1 . . 2 .',vel=70,ring=.9); rh(12,8); s.pad('day',12,a,vel=48)
    s.lead('sao',20,B,vel=90,shift=12); s.lead('ty',20,B,vel=62,shift=0,swell=False); s.arp('dan',20,b,'0 2 3 4 3 2 4 3',vel=60); s.arp('bat',20,b,'0 . 1 . 2 . 1 .',vel=72,ring=.9); rh(20,8); s.pad('day',20,b,vel=56)
    s.lead('sao',28,A,vel=88,shift=12); s.lead('ty',28,A,vel=66,shift=0,swell=False); s.arp('dan',28,a,P,vel=60); s.arp('bat',28,a,'0 . . 1 . . 2 .',vel=70,ring=.9); rh(28,8); s.pad('day',28,a,vel=54)
    s.arp('dan',36,['1'],'0 2 3 4 5 8 9 11',vel=58)
    return s

@song
def sa_mac():
    # Xích Phong Sa Mạc: thang âm Hồ, đàn sitar và nhị, trống da
    s=Song('sa-mac',90,62,seed=7)
    s.part('si','sitar',gain=.75,pan=-.25,rev=.35).part('nhi','fiddle',gain=.75,pan=.2,rev=.5,lp=5000).part('nen','bow',gain=.45,rev=.5,lp=2600).part('trong','taiko',gain=.5,rev=.35,lp=1800).part('tay','drums',gain=.38,pan=.3,rev=.3).part('sao','shaku',gain=.6,pan=.35,rev=.6)
    A="5/:1.5 b6:.5 5:1 4:1 | 3~:3 b2:.5 3:.5 | 4:1 3:.5 b2:.5 3^:1 1:1 | 1~:4 | 5:1 b6:.5 b7:.5 1'^:1 b7:1 | b6:1 5:.5 4:.5 5~:2 | 4:.5 3:.5 b2:1 3:.5 4:.5 b2:1 | 1~:4"
    B="1'/:2 b2':1 1':1 | b7:.5 b6:.5 5:1 b6~:2 | 5:1 4:.5 3:.5 4:1 5:1 | b6:.5 5:.5 4:1 3~:2 | b7,:1 1:1 b2:1 3:1 | 4:1 5:.5 b6:.5 5~:2 | 4:.5 3:.5 b2:1 b7,:1 b2:1 | 1~:4"
    a=fit(A,['1o','1o','b2','1o','1o','4m','b2','1o']); b=fit(B,['1o','b6','4m','4m','b2','1o','b7','1o'])
    def rh(b0,n):
        s.drum('trong',b0,n,'X.....x...x.....',pitch=50,vel=78); s.drum('tay',b0,n,'x..o..x.o.x...o.',pitch=62,vel=74,dur=.3); s.drum('tay',b0,n,'....x.......x..x',pitch=63,vel=66,dur=.3)
    s.pad('nen',0,['1o']*4,'0 1 2',vel=58); s.lead('si',1,"1:.5 3:.5 5:1 4:.5 3:.5 b2:1 | 1~:4 | 0:4",vel=70,swell=False); rh(2,2)
    s.lead('nhi',4,A,vel=84); s.pad('nen',4,a,'0 1 2',vel=58); s.arp('si',4,a,'0 . 2 . 3 2 . 2',vel=56,ring=1.6); rh(4,8)
    s.lead('si',12,A,vel=88,swell=False); s.pad('nen',12,a,'0 1 2',vel=58); rh(12,8); s.lead('sao',12,"0:4 | 0:2 5:2 | 0:4 | 5:1 b6:1 5~:2 | 0:4 | 0:4 | 0:4 | 5~:4",vel=66)
    s.lead('nhi',20,B,vel=92); s.pad('nen',20,b,'0 1 2',vel=62); s.arp('si',20,b,'0 2 3 2 4 3 2 3',vel=58,ring=1.6); rh(20,8)
    s.lead('si',28,"1:.5 3:.5 5:1 4:.5 3:.5 b2:1 | 1~:4",vel=66,swell=False); s.pad('nen',28,['1o','1o'],'0 1 2',vel=54)
    return s

@song
def rung_tuyet():
    # Rừng Tuyết: lạnh, trong, sáo trúc một mình giữa rừng
    s=Song('rung-tuyet',64,60,seed=8)
    s.part('sao','shaku',gain=.95,pan=.1,rev=.75).part('bang','glock',gain=.38,pan=-.35,rev=.65).part('hac','harp',gain=.75,pan=.3,rev=.5).part('day','strings',gain=.55,rev=.55,lp=4200).part('tram','cello',gain=.45,rev=.4).part('gio','choir',gain=.22,rev=.8,lp=3000)
    A="6:3 5:.5 6:.5 | 3~:4 | 5^:1.5 3:.5 2:1 3:1 | 6,~:4 | 1:1.5 2:.5 3:1 5:1 | 2~:4 | 3^:1 2:1 1:1 5,:1 | 6,~:4"
    B="1'/:2 2':1 1':1 | 6:1 5:1 6~:2 | 5:1.5 6:.5 5^:1 3:1 | 2~:4 | 3:1 5:1 6:1 1':1 | 6:1.5 5:.5 3~:2 | 2:1 3:.5 2:.5 1:1 5,:1 | 6,~:4"
    a=fit(A,['6','3','2','6','4','5','1/5','6']); b=fit(B,['4','6','1','5','6/4','6','2/5','6'])
    s.arp('hac',0,['6','4','6','3'],'0 . 3 . 4 . 3 .',vel=52,ring=3); s.pad('day',0,['6','4','6','3'],vel=44)
    s.lead('sao',4,A,vel=80); s.arp('hac',4,a,'0 . 3 . 4 . 3 .',vel=54,ring=3); s.pad('day',4,a,vel=48); s.pad('tram',4,a,'0',vel=52)
    s.arp('bang',12,a,'5 . 4 . 3 . 4 .',vel=52,ring=3); s.arp('hac',12,a,'0 2 3 4 5 4 3 2',vel=54,ring=3); s.lead('bang',12,A,vel=66,shift=12,swell=False); s.pad('day',12,a,vel=54); s.pad('tram',12,a,'0',vel=56); s.pad('gio',12,a,'3 5',vel=50)
    s.lead('sao',20,B,vel=90); s.arp('hac',20,b,'0 2 3 4 5 4 3 2',vel=58,ring=3); s.pad('day',20,b,'2 3 4 5',vel=62); s.pad('tram',20,b,'0',vel=64); s.pad('gio',20,b,'3 5',vel=56)
    s.arp('hac',28,['6','6'],'0 . 3 . 4 . 5 .',vel=46,ring=3); s.pad('day',28,['6','6'],vel=42)
    return s

@song
def dung_nham():
    # Dung Nham: nặng, trống lớn, kèn trầm
    s=Song('dung-nham',86,63,seed=9)
    s.part('nen','cello',gain=.75,pan=-.15,rev=.3).part('ken','horn',gain=.8,pan=.2,rev=.55).part('day','trem',gain=.45,rev=.45,lp=4200).part('trong','taiko',gain=.8,rev=.45).part('timp','timp',gain=.45,rev=.45).part('ty','shami',gain=.5,pan=-.35,rev=.3,lp=6000).part('tr','trom',gain=.4,rev=.5,lp=2400)
    A="6,~:3 1:1 | 7,:1 6,:1 3,~:2 | 6,:2 1:1 2:1 | 3~:4 | 4/:2 3:1 1:1 | 2:1 1:1 7,~:2 | 1:1 7,:1 6,:1 #5,:1 | 6,~:4"
    a=fit(A,['6','3M','6','6','4','2','3M','6']); O='0 0 1 0 0 1 2 1'
    def rh(b0,n,p='X...x..xX...x.x.'): s.drum('trong',b0,n,p,pitch=43,vel=96); s.drum('timp',b0,n,'x.......x.......',pitch=s.key-15,vel=74)
    s.arp('nen',0,['6','6','4','3M'],O,vel=74,ring=.8); rh(2,2,'X.......X...x.x.')
    s.lead('ken',4,A,vel=88); s.arp('nen',4,a,O,vel=74,ring=.8); s.pad('day',4,a,'2 3 4',vel=56); rh(4,8)
    s.lead('ty',12,A,vel=92,shift=12,swell=False); s.arp('nen',12,a,O,vel=74,ring=.8); s.pad('day',12,a,'2 3 5',vel=60); rh(12,8)
    s.lead('ken',20,A,vel=98); s.lead('ty',20,A.replace('~','*').replace('/',''),vel=84,shift=12,swell=False); s.arp('nen',20,a,O,vel=82,ring=.8); s.pad('day',20,a,'2 3 4 5',vel=70); s.pad('tr',20,a,'0 1',vel=74); rh(20,8,'X..xx.xxX..xx.xx')
    s.arp('nen',28,['6','6'],O,vel=60,ring=.8); rh(28,1,'X...............')
    return s

@song
def bac_minh():
    # Biển Bắc Minh: sóng lớn, dàn dây rộng
    s=Song('bac-minh',84,58,beats=3,seed=10)
    s.part('song','harp',gain=.7,pan=-.25,rev=.5).part('day','strings',gain=.8,rev=.55,lp=6000).part('gd','strings',gain=.85,pan=.12,rev=.5).part('ca','choir',gain=.4,rev=.7,lp=3800).part('ken','horn',gain=.6,pan=.25,rev=.55).part('tram','contra',gain=.6,rev=.35).part('timp','timp',gain=.4,rev=.5).part('sao','flute',gain=.6,pan=.3,rev=.6)
    A="6:2 1':1 | 2'~:3 | 3':1 2':.5 1':1 6:.5 | 5~:3 | 6:2 5:1 | 3:2 5:1 | 6:1 5:.5 3:1 2:.5 | 3~:3 | 6:2 1':1 | 2':2 3':1 | 5':1.5 3':1.5 | 2'~:3 | 1':1 2':.5 1':1 6:.5 | 5:1 6:.5 3:1 5:.5 | 6~:3 | 0:3"
    a=fit(A,['6','2','6','1','4','6','2','3','6','4','1','5','4','3','6','6']); W='0 2 3 4 5 8'
    s.arp('song',0,['6','4','6','5'],W+' 5 4 3 2 1 0',vel=56,ring=3); s.pad('tram',0,['6','4','6','5'],'0',vel=56)
    s.lead('sao',4,A,vel=78); s.arp('song',4,a,W+' 5 4 3 2 1 0',vel=56,ring=3); s.pad('day',4,a,vel=46); s.pad('tram',4,a,'0',vel=56)
    s.lead('gd',20,A,vel=92); s.arp('song',20,a,W+' 5 4 3 2 1 0',vel=60,ring=3); s.pad('day',20,a,'1 2 3 4',vel=58); s.pad('ca',20,a,'2 4 5',vel=62); s.pad('tram',20,a,'0',vel=70)
    s.lead('gd',36,A,vel=100,shift=0); s.lead('ken',36,A,vel=84,shift=-12); s.arp('song',36,a,W,vel=66,ring=3); s.pad('day',36,a,'1 2 3 4',vel=70); s.pad('ca',36,a,'2 4 5',vel=76); s.pad('tram',36,a,'0',vel=80)
    for b in range(36,52): s.note('timp',b*3,2,s.key-15,64+8*(b%4==0))
    s.arp('song',52,['6','6'],W+' 5 4 3 2 1 0',vel=48,ring=3); s.pad('tram',52,['6','6'],'0',vel=48)
    return s

@song
def khe_truc():
    # Võ Quán Khê Trúc: nhẹ, nhảy nhót, sáo pan và đàn gảy
    s=Song('khe-truc',92,62,seed=11)
    s.part('sao','pan',gain=.9,pan=.15,rev=.45).part('dan','koto',gain=.75,pan=-.3,rev=.3).part('bat','pizz',gain=.6,pan=.2,rev=.3).part('mo','wood',gain=.18,pan=.45,rev=.35).part('nen','warm',gain=.32,rev=.5,lp=2800).part('go','marim',gain=.45,pan=-.1,rev=.35)
    A="3:.5 5:.5 6:1 5^:1 3:1 | 2:.5 3:.5 5:1 3~:2 | 6:.5 5:.5 3:1 2^:1 1:1 | 2~:4 | 3:.5 5:.5 6:1 1'^:1 6:1 | 5:.5 6:.5 3:1 2~:2 | 1:.5 2:.5 3:1 2:.5 1:.5 6,:1 | 1~:4"
    B="6:1 6:.5 1':.5 2'^:1 1':1 | 6:.5 5:.5 6~:3 | 5:1 5:.5 6:.5 1'^:1 6:1 | 5:.5 3:.5 5~:3 | 3:1 5:.5 3:.5 2:1 1:1 | 2:.5 3:.5 5:1 6^:2 | 5:.5 3:.5 2:1 3:.5 2:.5 6,:1 | 1~:4"
    a=fit(A,['1','5','6','5','1','2','6/5','1']); b=fit(B,['6','6','1','1','6','2','5','1']); P='0 . 3 . 2 4 . 3'
    s.arp('dan',0,['1','6','2','5'],P,vel=62); s.drum('mo',2,2,'x.....x...x.....',pitch=76,vel=64,dur=.3)
    s.lead('sao',4,A,vel=82,shift=12); s.arp('dan',4,a,P,vel=60); s.arp('bat',4,a,'0 . . . 1 . . .',vel=70,ring=.9); s.drum('mo',4,8,'x.....x...x.....',pitch=76,vel=64,dur=.3)
    s.lead('dan',12,A,vel=86,shift=12,swell=False); s.arp('go',12,a,'0 . 3 2 . 3 4 .',vel=58,ring=1); s.pad('nen',12,a,vel=48); s.arp('bat',12,a,'0 . . . 1 . . .',vel=70,ring=.9)
    s.lead('sao',20,B,vel=88,shift=12); s.arp('dan',20,b,'0 2 3 4 3 2 4 3',vel=62); s.arp('go',20,b,'0 . 3 2 . 3 4 .',vel=56,ring=1); s.pad('nen',20,b,vel=54); s.arp('bat',20,b,'0 . 2 . 1 . 2 .',vel=70,ring=.9); s.drum('mo',20,8,'x...x.x...x.x...',pitch=76,vel=64,dur=.3)
    s.lead('sao',28,A,vel=80,shift=12); s.arp('dan',28,a,P,vel=58); s.pad('nen',28,a,vel=48); s.arp('dan',36,['1'],'0 2 3 4 5 8 9 11',vel=56)
    return s

@song
def tran_uyen():
    # Trấn Uyên: công thành, trống trận dồn
    s=Song('tran-uyen',138,65,seed=12)
    s.part('ty','shami',gain=.6,pan=-.3,rev=.22,lp=7000).part('day','strings',gain=.75,rev=.35).part('cat','trem',gain=.5,rev=.35).part('ken','horn',gain=.8,pan=.2,rev=.45).part('dong','brass',gain=.55,rev=.4).part('trong','taiko',gain=.95,rev=.4).part('phu','drums',gain=.5,rev=.35).part('tram','cello',gain=.7,rev=.25)
    A="6,:2 1:1 2:1 | 3~:3 2:1 | 1:1 2:1 1:1 6,:1 | 5,~:4 | 6,:2 1:1 2:1 | 3:2 5:1 6:1 | 5:1 3:1 2:1 1:1 | 6,~:4"
    B="6:2 5:1 6:1 | 1'~:3 6:1 | 5:1 6:1 5:1 3:1 | 2~:4 | 3:2 5:1 6:1 | 1':1 6:1 5:1 3:1 | 2:1 3:1 1:1 5,:1 | 6,~:4"
    a=fit(A,['6','6','4','5','6','1','5','6']); b=fit(B,['6','4','1','5','6','4','5','6']); R='0 3 3 4 3 3 4 3 0 3 3 4 5 4 3 4'
    def rh(b0,n,f=0):
        s.drum('trong',b0,n,'X..xx..xX..xx.xx' if not f else 'X.xxX.xxX.xxXxxx',pitch=45,vel=100); s.drum('trong',b0,n,'....X.......X...',pitch=57,vel=92); s.drum('phu',b0,n,'x.......x.......',pitch=36,vel=96)
    rh(0,2); s.arp('ty',0,['6']*4,R,step=.25,vel=70,ring=1.1); s.arp('tram',0,['6']*4,'0 . 0 0 . 0 0 0',vel=80,ring=.8); rh(2,2)
    for k,(m,c,b0) in enumerate(((A,a,4),(A,a,12),(B,b,20),(B,b,28),(A,a,36))):
        s.lead('ken',b0,m,vel=92+3*(k==3)); s.arp('ty',b0,c,R,step=.25,vel=66,ring=1.1); s.arp('tram',b0,c,'0 . 0 0 . 0 0 0',vel=82,ring=.8); rh(b0,8,k==3)
        if k: s.lead('day',b0,m,vel=94,shift=12)
        s.pad('cat',b0,c,'2 3 4',vel=62+4*k)
        if k in(1,3): s.arp('dong',b0,c,'2+3+4 . . 2+3+4 . . . .',vel=88,ring=.9)
        s.note('phu',b0*4,4,49,96)
    s.note('trong',44*4,3,40,118); s.note('phu',44*4,4,49,100); s.pad('cat',44,['6'],'0 2 3 4',vel=70)
    return s

@song
def van_moc():
    # Vạn Mộc Bí Cảnh: rừng già, bí ẩn, gõ gỗ
    s=Song('van-moc',78,58,seed=13)
    s.part('go','marim',gain=.7,pan=-.25,rev=.4).part('sao','shaku',gain=.85,pan=.2,rev=.7).part('nen','cello',gain=.6,rev=.4,lp=2400).part('day','trem',gain=.35,rev=.5,lp=3200).part('trong','taiko',gain=.55,rev=.5,lp=1500).part('kal','kalim',gain=.45,pan=.4,rev=.5).part('ca','choir',gain=.25,rev=.8,lp=2200)
    A="6,/:3 1:1 | b3~:4 | 2^:1.5 1:.5 6,~:2 | 5,:1 6,~:3 | 6,:1 1:1 2:1 b3:1 | 5/:2 3:1 2:1 | b3:1 2:.5 1:.5 2~:2 | 6,~:4"
    a=fit(A,['6','6','2','6','6','5','2','6']); O='0 . 3 4 . 3 . 5'
    def rh(b0,n): s.drum('trong',b0,n,'X.....x.....o...',pitch=43,vel=82)
    s.arp('go',0,['6']*4,O,vel=64,ring=1.2); s.pad('nen',0,['6']*4,'0 1',vel=54); rh(2,2)
    s.lead('sao',4,A,vel=78); s.arp('go',4,a,O,vel=62,ring=1.2); s.pad('nen',4,a,'0 1',vel=56); rh(4,8)
    s.arp('go',12,a,'0 3 4 3 5 3 4 3',vel=64,ring=1.2); s.arp('kal',12,a,'5 . . 4 . 5 . 3',vel=60,ring=2,shift=12); s.pad('nen',12,a,'0 1',vel=60); s.pad('day',12,a,'2 3 4',vel=56); s.drum('trong',12,8,'X..x..x.X..x.oo.',pitch=43,vel=84)
    s.lead('sao',20,A,vel=90); s.arp('go',20,a,'0 3 4 3 5 3 4 3',vel=64,ring=1.2); s.pad('nen',20,a,'0 1',vel=62); s.pad('day',20,a,'2 3 4',vel=60); s.pad('ca',20,a,'2 4',vel=60); s.drum('trong',20,8,'X..x..x.X..x.oo.',pitch=43,vel=88)
    s.arp('go',28,['6','6'],O,vel=54,ring=1.2); s.pad('nen',28,['6','6'],'0 1',vel=48)
    return s

@song
def xich_diem():
    # Xích Diễm Địa Cung: hầm lửa, nhịp đi quân
    s=Song('xich-diem',112,61,seed=14)
    s.part('ty','shami',gain=.7,pan=-.3,rev=.25,lp=6500).part('tram','cello',gain=.75,rev=.25).part('ken','trom',gain=.7,pan=.2,rev=.45).part('day','trem',gain=.45,rev=.4).part('trong','taiko',gain=.95,rev=.4).part('dong','horn',gain=.6,rev=.45).part('phu','drums',gain=.35,rev=.35)
    A="6,:1 6,:.5 1:.5 7,:1 6,:1 | 3,~:4 | 6,:1 6,:.5 1:.5 2:1 3:1 | 4:1 3:1 1~:2 | 4:1 4:.5 3:.5 1:1 3:1 | 2:1 1:.5 7,:.5 1~:2 | 7,:1 1:.5 7,:.5 6,:1 #5,:1 | 6,~:4"
    a=fit(A,['6','3M','6','4','4','2','3M','6']); R='0 3 4 3 0 3 4 5'
    def rh(b0,n,f=0): s.drum('trong',b0,n,'X..x..x.X..x..xx' if not f else 'X.xx.xx.X.xx.xxx',pitch=43,vel=98); s.drum('trong',b0,n,'....x.......x...',pitch=55,vel=86); s.drum('phu',b0,n,'x...............',pitch=36,vel=92)
    s.arp('tram',0,['6','6','4','3M'],'0 0 . 0 0 . 1 0',vel=78,ring=.8); rh(0,4)
    s.lead('ty',4,A,vel=92,shift=12,swell=False); s.arp('tram',4,a,'0 0 . 0 0 . 1 0',vel=78,ring=.8); rh(4,8)
    s.lead('ken',12,A,vel=92); s.arp('ty',12,a,R,step=.5,vel=66,ring=1); s.arp('tram',12,a,'0 0 . 0 0 . 1 0',vel=80,ring=.8); s.pad('day',12,a,'2 3 4',vel=62); rh(12,8)
    s.lead('ken',20,A,vel=100); s.lead('dong',20,A,vel=92,shift=12); s.arp('ty',20,a,R+' 4 3 4 5 4 3 4 3',step=.25,vel=64,ring=1); s.arp('tram',20,a,'0 0 0 0 0 0 1 0',vel=86,ring=.8); s.pad('day',20,a,'2 3 4 5',vel=72); rh(20,8,1); s.note('phu',80,4,49,92)
    s.lead('ty',28,A,vel=84,shift=12,swell=False); s.arp('tram',28,a,'0 0 . 0 0 . 1 0',vel=74,ring=.8); rh(28,8); s.note('trong',36*4,3,40,110)
    return s

@song
def thien_loi():
    # Thiên Lôi Cổ Điện: hợp xướng, trống định âm, uy nghi
    s=Song('thien-loi',96,62,seed=15)
    s.part('ca','choir',gain=.8,rev=.7,lp=5000).part('day','strings',gain=.7,rev=.45).part('cat','trem',gain=.45,rev=.45).part('timp','timp',gain=.75,rev=.5).part('dong','brass',gain=.65,pan=.15,rev=.5).part('trong','taiko',gain=.75,rev=.45).part('chuong','bells',gain=.35,pan=-.3,rev=.7).part('tram','contra',gain=.6,rev=.3).part('phu','drums',gain=.35,rev=.4)
    A="6:3 7:1 | 1'~:4 | 7:2 6:1 5:1 | 3~:4 | 4:2 6:2 | 5:1 3:1 6~:2 | 7:2 #5:2 | 6~:4"
    a=fit(A,['6','4','5','6','4','1','3M','6']); O='0 1 2 1 3 1 2 1'
    def rh(b0,n,f=0): s.drum('timp',b0,n,'X.....x.X.....xx',pitch=s.key-15,vel=84); s.drum('trong',b0,n,'X...x...X..xx.x.' if f else 'X.......X.......',pitch=43,vel=94)
    s.pad('ca',0,['6','4','2','3M'],'1 2 3',vel=62); rh(0,4); s.note('chuong',0,4,s.key-3,76)
    s.lead('ca',4,A,vel=88); s.arp('day',4,a,O,vel=66,ring=.9); s.pad('tram',4,a,'0',vel=70); rh(4,8)
    s.lead('dong',12,A,vel=92,shift=0); s.arp('day',12,a,O,vel=74,ring=.9); s.pad('ca',12,a,'2 3 4',vel=72); s.pad('cat',12,a,'3 4 5',vel=64); s.pad('tram',12,a,'0',vel=76); rh(12,8,1)
    s.lead('ca',20,A,vel=100); s.lead('dong',20,A,vel=94); s.arp('day',20,a,'0 1 2 3 4 3 2 1 5 4 3 2 4 3 2 1',step=.25,vel=70,ring=.9); s.pad('cat',20,a,'3 4 5',vel=74); s.pad('tram',20,a,'0',vel=84); rh(20,8,1)
    for b in(4,12,20,28): s.note('chuong',b*4,4,s.key-3,80); s.note('phu',b*4,4,49,88 if b>4 else 60)
    s.pad('ca',28,['6','6'],'0 1 2 3',vel=66); s.note('timp',28*4,3,s.key-15,100)
    return s

@song
def dong_bang_mach():
    # Động Băng Mạch: hang băng, chỉ có ngân và khoảng lặng, để dành chỗ cho tiếng hang
    s=Song('dong-bang-mach',52,57,seed=16)
    s.part('bang','ice',gain=.5,pan=-.2,rev=.7,lp=6500).part('chuong','celesta',gain=.6,pan=.3,rev=.8).part('nen','bow',gain=.55,rev=.6,lp=2400).part('tram','contra',gain=.5,rev=.4,lp=900).part('sao','shaku',gain=.6,pan=.1,rev=.9).part('ca','choir',gain=.3,rev=.9,lp=2600)
    M="0:2 3:2 | 6,~:4 | 0:1 1:1 7,:2 | 6,~:4 | 0:2 6,:1 1:1 | 4~:3 3:1 | 2:2 7,:2 | 6,~:4"; c=fit(M,['6','6','2','6','4','4','3M','6'])
    s.pad('nen',0,c*2+['6'],'0 1 2',vel=54); s.pad('tram',0,c*2+['6'],'0',vel=56)
    s.arp('chuong',0,c,'. 5 . . 4 . . 3',vel=56,ring=5,shift=12); s.arp('bang',2,c[:6],'0 . . . . 3 . .',vel=48,ring=6)
    s.lead('sao',8,M,vel=68); s.arp('chuong',8,c,'5 . 4 . . 3 . 4',vel=54,ring=5,shift=12); s.pad('ca',8,c,'2 3',vel=56)
    return s

@song
def chien_boss():
    # Đánh boss
    s=Song('chien-boss',146,62,seed=17)
    s.part('ty','shami',gain=.75,pan=-.3,rev=.2,lp=7500).part('day','strings',gain=.8,rev=.35).part('ken','brass',gain=.7,pan=.1,rev=.4).part('sung','horn',gain=.6,pan=.25,rev=.45).part('trong','taiko',gain=1.05,rev=.35).part('phu','drums',gain=.55,rev=.3).part('tram','cello',gain=.8,rev=.2).part('cat','trem',gain=.45,rev=.35).part('sao','flute',gain=.55,pan=.3,rev=.4).part('ca','choir',gain=.4,rev=.6,lp=5000)
    A="6,:1 3:1 2:.5 3:.5 1:1 | 2:.5 1:.5 6,~:3 | 6,:1 3:1 5:.5 6:.5 3:1 | 2~:4 | 6:1 5:.5 6:.5 3:1 5:1 | 2:.5 3:.5 1~:3 | 7,:1 1:.5 2:.5 3:1 #5,:1 | 6,~:4"
    B="6:1.5 1':.5 7:1 6:1 | 5:1 3~:3 | 4:1.5 6:.5 5:1 4:1 | 3~:4 | 6:1.5 1':.5 2':1 3':1 | 2':1 1':.5 7:.5 6~:2 | 7:1 6:.5 7:.5 #5:1 3:1 | 6~:4"
    a=fit(A,['6','6','6','5','4','1','3M','6']); b=fit(B,['6','1','4','3M','6','2','3M','6']); R='0 0 3 0 0 4 0 3 0 0 5 0 4 0 3 0'
    def rh(b0,n,f=0):
        s.drum('trong',b0,n,'X.x.X..xX.x.X.xx' if not f else 'XxxXxxXxXxxXxxXX',pitch=43,vel=102); s.drum('trong',b0,n,'....X.......X...',pitch=57,vel=94); s.drum('phu',b0,n,'X..x..x.X..x..x.',pitch=36,vel=92); s.drum('phu',b0,n,'....x.......x...',pitch=38,vel=70)
    s.arp('tram',0,['6']*4,'0 0 0 0 0 0 1 0',vel=84,ring=.7); rh(0,4); s.arp('ty',2,['6']*2,R,step=.25,vel=74,ring=1)
    for k,(m,c,b0) in enumerate(((A,a,4),(A,a,12),(B,b,20),(A,a,28),(B,b,36))):
        s.arp('tram',b0,c,'0 0 0 0 0 0 1 0',vel=86,ring=.7); s.arp('ty',b0,c,R,step=.25,vel=66+4*(k%2),ring=1); rh(b0,8,k==4); s.note('phu',b0*4,4,49,98)
        s.pad('cat',b0,c,'2 3 4',vel=60+3*k)
        if k==0: s.lead('ty',b0,A,vel=100,shift=12,swell=False)
        elif k in(1,3): s.lead('day',b0,m,vel=98,shift=12); s.lead('sung',b0,m,vel=86); s.arp('ken',b0,c,'2+3+4 . . 2+3+4 . . 2+3+4 .',vel=88,ring=.8)
        else: s.lead('ken',b0,m,vel=96); s.lead('day',b0,m,vel=98,shift=12); s.pad('ca',b0,c,'2 3 4',vel=80); s.lead('sao',b0,m,vel=80,shift=12)
    s.note('trong',44*4,3,38,120); s.note('phu',44*4,4,49,104); s.pad('cat',44,['6'],'0 2 3 4',vel=72)
    return s

@song
def giao_dau():
    # PK: hai kiếm khách đối đầu
    s=Song('giao-dau',134,64,seed=18)
    s.part('ty','shami',gain=.95,pan=-.2,rev=.22,lp=8000).part('trong','taiko',gain=1.1,rev=.35).part('sao','flute',gain=.8,pan=.2,rev=.4).part('tram','cello',gain=.75,rev=.2).part('day','strings',gain=.65,rev=.35).part('phu','drums',gain=.45,rev=.3).part('dan','koto',gain=.6,pan=.35,rev=.25).part('mo','wood',gain=.14,pan=.4,rev=.3)
    A="6:.5 6:.5 5:.5 6:.5 1':1 6:1 | 5:.5 3:.5 5:.5 6:.5 3:2 | 2:.5 3:.5 5:.5 3:.5 2:1 1:1 | 6,:.5 1:.5 2:.5 1:.5 6,:2 | 6:.5 6:.5 5:.5 6:.5 1':1 2':1 | 3':.5 2':.5 1':.5 2':.5 6:2 | 5:.5 6:.5 5:.5 3:.5 2:.5 3:.5 5:1 | 6*:4"
    B="3':2 2':1 1':1 | 2':1 1':.5 2':.5 6~:2 | 1':2 6:1 5:1 | 6:1 5:.5 6:.5 3~:2 | 2:1 3:.5 5:.5 6:1 1':1 | 2':1 3':.5 2':.5 1'~:2 | 6:.5 1':.5 6:.5 5:.5 3:1 5:1 | 6~:4"
    a=fit(A,['6','1','2','6','6','4','5','6']); b=fit(B,['6','2','4','6','2','4','5','6'])
    def rh(b0,n,f=0):
        s.drum('trong',b0,n,'X..X..x.X..X.xx.' if not f else 'X.xX.xX.X.xX.xxx',pitch=43,vel=104); s.drum('trong',b0,n,'......x.......x.',pitch=60,vel=88); s.drum('phu',b0,n,'x.......x.......',pitch=36,vel=94); s.drum('mo',b0,n,'x.x.x.x.x.x.x.xx',pitch=70,vel=60,dur=.2)
    rh(0,2,1); s.arp('tram',2,['6','6'],'0 0 . 0 0 . 0 1',vel=86,ring=.7); rh(2,2)
    for k,(m,c,b0) in enumerate(((A,a,4),(A,a,12),(B,b,20),(A,a,28),(B,b,36))):
        s.arp('tram',b0,c,'0 0 . 0 0 . 0 1',vel=86,ring=.7); rh(b0,8,k>2); s.note('phu',b0*4,4,49,90)
        if m is A: s.lead('ty',b0,A,vel=100,shift=0,swell=False)
        else: s.lead('sao',b0,B,vel=98,shift=0); s.arp('ty',b0,c,'0 3 3 4 3 3 5 3',step=.25,vel=64,ring=1)
        if k in(1,3): s.lead('sao',b0,A.replace('*','~'),vel=84,shift=12)
        if k: s.pad('day',b0,c,'2 3 4',vel=62+4*k); s.arp('dan',b0,c,'0 3 4 5 4 3 5 4',step=.5,vel=62)
    s.note('trong',44*4,3,38,120); s.note('phu',44*4,4,49,100); s.lead('ty',44,"6*:4",vel=90,swell=False)
    return s

@song
def thap():
    # Thông Thiên Tháp: giữ đúng giai điệu cũ của Tháp, phối lại bằng nhạc cụ thật
    s=Song('thap',146,62,seed=19)
    s.part('dan','koto',gain=.95,pan=-.2,rev=.3).part('day','strings',gain=.65,rev=.45,lp=6000).part('trong','taiko',gain=.95,rev=.4).part('tram','cello',gain=.65,rev=.25).part('sao','shaku',gain=.75,pan=.2,rev=.5).part('ty','shami',gain=.45,pan=.35,rev=.25,lp=6000).part('phu','drums',gain=.35,rev=.35).part('sung','horn',gain=.55,rev=.45)
    M="1:2 5:1 6:1 | 1':2 6:1 5:1 | 2:2 1:2 | 5,~:4 | 6,:2 1:1 2:1 | 5:2 1':1 2':1 | 6:2 5:2 | 1~:4"
    a=fit(M,['1','6','2','5','4','1','5','1'])
    def rh(b0,n,f=0): s.drum('trong',b0,n,'X...x..xX...x.x.' if not f else 'X.xxx.xxX.xxx.xx',pitch=43,vel=98); s.drum('phu',b0,n,'x.......x.......',pitch=36,vel=90)
    s.arp('tram',0,['1','1','6','5'],'0 . 0 1 . 0 1 .',vel=76,ring=.8); rh(0,4)
    for k,b0 in enumerate((4,12,20,28,36)):
        s.arp('tram',b0,a,'0 . 0 1 . 0 1 .',vel=78,ring=.8); rh(b0,8,k in(2,4)); s.arp('ty',b0,a,'0 3 4 3 5 3 4 3',step=.5,vel=56+3*k,ring=1)
        s.lead('dan',b0,M.replace('~','*' if k%2 else ''),vel=92,shift=0,swell=False)
        if k: s.pad('day',b0,a,'2 3 4',vel=54+4*k)
        if k in(1,3,4): s.lead('sao',b0,M,vel=88,shift=12 if k>2 else 0)
        if k in(2,4): s.lead('sung',b0,M,vel=88,shift=0)
        s.note('phu',b0*4,4,49,78)
    s.note('trong',44*4,3,40,112); s.arp('dan',44,['1'],'0 2 3 4 5 8 9 11',vel=66)
    return s

if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ids=sys.argv[1:] or list(S)
    with ProcessPoolExecutor(4) as ex:
        for f in ex.map(run:=__import__('dung').run,ids): print(f)
