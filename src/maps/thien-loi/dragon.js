// Paths are sampled in world coordinates so a stroke follows the sloped court.
const tau=Math.PI*2;
const violet=['#5225c966','#b36cff','#c6faff'];
const gold=['#ff492466','#ff8e38','#fff7b9'];
function stroke(g,color,width){
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}
function flare(g,x,y,r,color){
  const glow=g.createRadialGradient(x,y,0,x,y,r);
  g.save();
  g.globalCompositeOperation='lighter';
  glow.addColorStop(0,color);
  glow.addColorStop(1,'transparent');
  g.fillStyle=glow;
  g.fillRect(x-r,y-r,2*r,2*r);
  g.restore();
}
function bolt(g,a,b,seed,palette,width=1){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  if(length<1)return;
  const count=Math.ceil(length/17);
  g.beginPath();
  g.moveTo(...a);
  for(let i=1;i<count;i++){
    const t=i/count;
    const d=(Math.sin(seed+i*24.19)*9+Math.cos(seed*7+i*2.8)*6)*Math.sin(t*Math.PI)/length;
    const x=Math.round(a[0]+dx*t-dy*d),y=Math.round(a[1]+dy*t+dx*d);
    if(i%6===3){
      g.lineTo(x,y);
      g.lineTo(x+dx*.04-dy*d*2,y+dy*.04+dx*d*2);
      g.moveTo(x,y);
    }else g.lineTo(x,y);
  }
  g.lineTo(...b);
  stroke(g,palette[0],16*width);
  stroke(g,palette[1],6*width);
  stroke(g,palette[2],3*width);
  stroke(g,'#ffffff',1.3*width);
}

export function dragonSpell(g,hunt,skill,project,reduced){
  const cast=hunt.attack,casting=hunt.phase==='windup';
  const age=cast.duration-cast.remaining;
  const life=skill.linger??420;
  if(!casting && age>=life)return;
  const f=casting?Math.max(0,Math.min(1,age/cast.duration)):1;
  const palette=hunt.hp*2<=hunt.maxHp?gold:violet;
  const seed=reduced?1:Math.floor(age/85);
  const strike=!casting && age<260;
  const edge=casting && f<.76?palette[2]:'#fff2aa';
  g.save();
  g.lineJoin='round';
  if(!casting)g.globalAlpha*=Math.min(1,(life-age)/250);
  for(const zone of cast.zones??[cast]){
    const {x,y}=zone;
    const point=(u,v,z=0)=>project(x+u,y+v,z);
    const r=skill.reach;
    function mark(){
      g.fillStyle=casting?'rgba(184,27,82,'+(.19+.25*f)+')':palette[0];
      g.fill('evenodd');
      stroke(g,'#3b103bcc',6);
      stroke(g,edge,2.5);
    }
    if(skill.shape==='line'){
      const dx=zone.dx??hunt.dx,dy=zone.dy??hunt.dy;
      const lane=(u,v)=>point(u*dx-v*dy,u*dy+v*dx);
      g.beginPath();
      for(const side of [-1,1]){
        for(let i=0;i<=20;i++)g.lineTo(...lane(r*(side<0?i:20-i)/20,side*skill.width));
      }
      g.closePath();
      mark();
      if(skill.basic){
        if(!casting)for(const v of [-16,0,16]){
          g.beginPath();
          g.moveTo(...lane(20,v-19));
          g.quadraticCurveTo(...lane(95,v-15),...lane(r,v+19));
          stroke(g,'#ffc65a',5);
          stroke(g,'#fffde0',2);
        }
      }else if(casting){
        for(let i=0;i<4;i++){
          const u=r*(i+f)/4;
          g.beginPath();
          g.moveTo(...lane(u-19,-skill.width*.68));
          g.lineTo(...lane(u,0));
          g.lineTo(...lane(u-19,skill.width*.68));
          stroke(g,edge,3);
        }
      }else{
        bolt(g,lane(0,0),lane(r,0),seed+dx,palette,1.6);
        if(!reduced)bolt(g,lane(0,0),lane(r,skill.width*.5),seed+dy,palette,.68);
        flare(g,...lane(r,0),50,palette[2]);
      }
      continue;
    }
    const polar=(radius,a,z)=>point(radius*Math.cos(a),radius*Math.sin(a),z);
    function circle(radius){
      g.moveTo(...polar(radius,0));
      for(let i=1;i<=72;i++)g.lineTo(...polar(radius,i*tau/72));
      g.closePath();
    }
    g.beginPath();
    circle(r);
    if(skill.inner)circle(skill.inner);
    mark();
    const inner=skill.inner??0;
    g.beginPath();
    circle(inner+(r-inner)*(casting?f:Math.min(1,age/230)));
    stroke(g,palette[2],casting?2:4);
    const count=skill.aim?6:12;
    for(let i=0;i<count;i++){
      const a=i*tau/count;
      if(casting){
        const reach=r-9;
        g.beginPath();
        g.moveTo(...polar(reach,a-.045));
        g.lineTo(...polar(r-25,a));
        g.lineTo(...polar(reach,a+.045));
        g.closePath();g.fillStyle=edge;g.fill();
      }else if(!reduced || i%2===0){
        bolt(g,polar(inner||r*.12,a),polar(r,a),seed+i,palette,.79);
        if(strike&&!skill.aim && i%2===0)bolt(g,polar(r*.88,a,290),polar(r*.88,a),seed+i,palette,1.2);
      }
    }
    if(skill.aim){
      if(casting){
        g.beginPath();
        g.moveTo(...point(-20,0));g.lineTo(...point(20,0));
        g.moveTo(...point(0,-20));g.lineTo(...point(0,20));
        stroke(g,edge,3);
      }else if(strike){
        bolt(g,point(-64,0,570),point(0,0),seed,palette,2.6);
        flare(g,...point(0,0),100,palette[2]);
      }
    }
  }
  g.restore();
}

// Source rectangles, ground anchor (from the top), and scale for a constant chest size.
// The wings can extend well past the feet on the downstroke.
const frames=[
  [28,175,550,408,390,.72], [645,2,599,563,551,.66],
  [0,693,627,412,400,.68], [631,704,612,489,381,.68],
  [60,1474,540,337,320,.73], [635,1262,610,548,534,.66],
  [0,1915,620,495,475,.70], [630,1904,617,510,485,.70],
  [28,2608,461,324,310,.94], [494,2635,530,288,276,.94],
  [1030,2629,478,298,282,.94], [40,3036,416,387,375,.94],
  [514,3103,496,300,288,.94], [1044,3164,444,310,296,.94]
];
const flight=[1,8,2,9,10,3,10,9,2,8];
const casts=[
  [0,4,4,1,11],  // pounce
  [0,4,0,5,5],   // slam
  [0,6,6,5,5],   // lightning call
  [0,1,5,6,6],   // radial discharge
  [4,0,1,5,5],   // outer ring
  [0,0,4,4,4]    // claw swipe
];
const release=[
  [11,12,12,13,4,0],
  [7,7,7,4,13,0],
  [5,5,6,13,0,0],
  [6,6,7,7,4,0],
  [7,7,7,4,13,0],
  [13,13,4,0,0,0]
];

export function dragonFrame(hunt,now,reduced){
  const a=hunt.attack;
  if(hunt.phase==='chase')return reduced?2:flight[Math.floor(now/(hunt.hp*2<=hunt.maxHp?74:92))%flight.length];
  if(hunt.phase==='windup'){
    const poses=casts[a.index];
    return poses[reduced?3:Math.min(4,Math.floor(5*(1-a.remaining/a.duration)))];
  }
  if(hunt.phase==='recovery'){
    const age=a.duration-a.remaining;
    const duration=Math.min(540,a.duration*.85);
    if(age<duration)return release[a.index][reduced?1:Math.floor(6*age/duration)];
  }
  return 0;
}

// Keep the dragon opaque except directly over the local player's silhouette.
function paintBody(g,sprite,rect,overlap){
  if(!overlap){g.drawImage(sprite,...rect);return;}
  const [x,y]=overlap;
  for(const inside of [false,true]){
    g.save();
    g.beginPath();
    if(!inside)g.rect(-400,-540,800,800);
    g.ellipse(x,y-30,42,58,0,0,tau);
    g.clip('evenodd');
    if(inside)g.globalAlpha*=.28;
    g.drawImage(sprite,...rect);
    g.restore();
  }
}

export function drawDragon(g,hunt,image,size,now,charge,reduced,sheet,overlap){
  const rage=hunt.hp*2<=hunt.maxHp,palette=rage?gold:violet;
  const t=reduced?0:now/1000;
  const raised=hunt.phase==='windup' && hunt.attack.index!==5;
  const index=dragonFrame(hunt,now,reduced);
  const [x,y,sw,sh,foot,ratio]=frames[index];
  const airborne=hunt.phase==='chase'||index===1||index===11||index===12;
  const beat=t*tau/(rage ? .74 : .92);
  const lift=airborne ? (reduced?42:Math.round(56-13*Math.cos(beat))) : 0;
  const scale=size/352*ratio;
  const w=Math.round(sw*scale),h=Math.round(sh*scale);
  const left=-Math.round(w/2),top=-Math.round(foot*scale)-lift;
  const tick=Math.floor(t*11);
  if(rage || raised){
    const span=w*(.48+charge*.10);
    for(const side of [-1,1]){
      const u=side*span;
      bolt(g,[u*.48,top+28],[u,top+h*.52],tick+side,palette,.75);
      bolt(g,[u,top+h*.52],[u*.62,-lift-22],tick+side+4,palette,.6);
    }
  }
  if(sheet?.naturalWidth){
    paintBody(g,sheet,[x,y,sw,sh,left,top,w,h],overlap);
  }else{
    const width=Math.round(size*1.12);
    const height=Math.round(width*image.naturalHeight/image.naturalWidth);
    paintBody(g,image,[-Math.round(width/2),-height,width,height],overlap);
  }
  if(!reduced && (rage || raised)){
    for(let i=0;i<(rage?18:9);i++){
      const f=(i*.618+t*.48)%1;
      const px=(i%2?1:-1)*w*(.45+.09*Math.cos(i*7.2+t));
      g.fillStyle=i%3?palette[2]:'#fff';
      g.fillRect(Math.round(px),-Math.round(h*f)-lift,2,3+i%6);
    }
  }
}

export function dragonTitle(g,hunt,attack,size,name){
  const rage=hunt.hp*2<=hunt.maxHp,w=258;
  const top=-size-66;
  g.textAlign='center';
  g.lineWidth=5;
  g.strokeStyle='#170d2d';
  function title(text,y,color){
    g.strokeText(text,0,y);
    g.fillStyle=color;g.fillText(text,0,y);
  }
  g.font='bold 17px system-ui';
  title((rage?'CUỒNG NỘ  ·  ':'')+name,top-8,rage?'#ffcf77':'#f6ebff');
  g.fillStyle='#1a112c';g.fillRect(-w/2-2,top-2,w+4,12);
  g.fillStyle='#53344f';g.fillRect(-w/2,top,w,8);
  g.fillStyle=rage?'#ff6846':'#cd73ff';
  g.fillRect(-w/2,top,w*hunt.hp/hunt.maxHp,8);
  g.fillStyle='#ffecb8';g.fillRect(-1,top-2,2,12);
  if(attack && !attack.basic && hunt.phase==='windup'){
    const hint=attack.inner?'Áp sát':attack.rays?'Né giữa các tia':attack.party?'Tản ra':attack.charge?'Né ngang':'Lùi xa';
    title(attack.name+' · '+hint,top+32,'#ffeb9a');
  }
}
