import {clamp} from '../engine/pixels.js';

const turn = Math.PI * 2;
const groundDepth = .56;
const jade = {deep:'#23695e', body:'#459e82', edge:'#9cebc1', core:'#efffd7', gold:'#ffe398'};
const stone = {deep:'#735548', body:'#b47d4a', edge:'#ffc777', core:'#fff2bd', dust:'#d6aa79'};

function ease(t) {
  const p = clamp(t,0,1);
  return p*p*(3-2*p);
}

function groundPoint(project,x,y,angle,radius,z=0) {
  return project(x+Math.cos(angle)*radius,y+groundDepth*Math.sin(angle)*radius,z,x,y);
}

function arc(project,x,y,start,length,radius,z=0) {
  return Array.from({length:11},(_,i)=>groundPoint(project,x,y,start+length*i/10,radius,z));
}

// Draw an orbit across two actor-depth passes without covering the sprite with its far edge.
function filament(ink,project,x,y,start,sweep,shape,palette,opacity,width,rear) {
  if (opacity<=0) return;
  const segment=[];
  for (let i=0;i<=12;i++) {
    const step=i/12;
    const angle=start+step*sweep;
    if ((Math.sin(angle)<0)!==rear) continue;
    const [radius,z]=shape(step);
    segment.push(groundPoint(project,x,y,angle,radius,z));
  }
  ink.ribbon(segment,palette.body,width,opacity*.72);
  ink.ribbon(segment,palette.edge,width*.49,opacity);
}

function mote(ink,x,y,paint,opacity,size=1.5) {
  ink.dot(x-size*.5,y-size*.5,size,size,paint,opacity);
}

function leaf(ink,x,y,angle,size,opacity) {
  const c=Math.cos(angle),s=Math.sin(angle);
  const p=(u,v)=>[x+(u*c-v*s)*size,y+(u*s+v*c)*size];
  ink.fill([p(-1,0),p(-.36,-.46),p(.48,-.39),p(1,0),p(.28,.29),p(-.48,.33)],jade.edge,opacity);
  ink.ribbon([p(-.73,.02),p(-.11,.02),p(.74,-.03)],jade.core,1.05,opacity);
}

function windingPetal(ink,project,x,y,z,angle,length,width,lift,soft,opacity) {
  const c=Math.cos(angle), s=Math.sin(angle);
  const point=(r,w,h)=>project(x+c*r-s*w,y+groundDepth*(s*r+c*w),z+h,x,y);
  const root=point(0,0,0), tip=point(length,0,lift);
  const left=point(length*.56,-width,lift*.47), right=point(length*.58,width,lift*.58);
  const shoulders=[root,point(length*.25,-width*.62,lift*.18),left,
    point(length*.80,-width*.57,lift*.71),tip,point(length*.84,width*.49,lift*.87),right,
    point(length*.24,width*.58,lift*.27)];
  ink.fill(shoulders,soft ? jade.body : jade.deep,opacity*.72);
  const ridge=point(length*.59,width*.03,lift*.69);
  ink.fill([root,left,shoulders[3],tip,ridge],soft ? jade.core : jade.edge,opacity*.82);
  ink.fill([root,ridge,tip,shoulders[5],right],soft ? jade.edge : jade.body,opacity*.86);
  ink.ribbon([root,point(length*.32,-width*.1,lift*.35),ridge,tip],jade.core,soft ? 1.7 : 1.25,opacity);
}

function jadeHeart(ink,px,py,scale,opacity) {
  ink.fill([[px-scale,py],[px,py-scale*.88],[px+scale,py],[px,py+scale*.65]],jade.gold,opacity*.90);
  ink.fill([[px-scale*.64,py],[px,py-scale*.56],[px+scale*.57,py],[px,py+scale*.23]],jade.core,opacity);
  mote(ink,px,py,jade.core,opacity,1.6);
}

function lotus(ink,project,x,y,z,opening,opacity,reduced,rear) {
  const bud=1-opening;
  for (const [ring,count,sweep] of [[0,reduced ? 6 : 8,.26],[1,reduced ? 4 : 6,.63]]) {
    for (let i=0;i<count;i++) {
      const angle=i*turn/count+sweep+bud*.26;
      if ((Math.sin(angle)<0)!==rear) continue;
      const stretch=.23+.77*ease((opening-i*.017)/.86);
      windingPetal(ink,project,x,y,z,angle,(ring ? 14 : 22)*stretch,
        (ring ? 4.1 : 5.2)*(.53+.47*stretch),(ring ? 11 : 7)*stretch+8*bud,
        Boolean(ring),opacity*(ring ? .93 : .77));
    }
  }
  if (!rear) jadeHeart(ink,...project(x,y+3,z+2+4*opening,x,y),2.6+opening*2.7,opacity);
}

function woodOrbit(ink,event,project,opacity,reduced,rear) {
  const {x,y}=event.hero ?? event;
  const speed=reduced ? .36 : .68;
  const count=reduced ? 2 : 5;
  for (let i=0;i<count;i++) {
    const flow=(event.age*speed+i/count)%1;
    const angle=i*2.38+flow*4.6;
    const lift=(reduced ? 18 : 46)*flow;
    const radius=14+14*Math.sin(flow*Math.PI);
    const alpha=opacity*Math.sin(Math.PI*flow);
    filament(ink,project,x,y,angle-.93,.93,step=>[radius+3*(1-step),
      Math.max(0,lift-18*(1-step)+2.5*Math.sin(step*Math.PI))],jade,alpha,3.8,rear);
    if ((Math.sin(angle)<0)!==rear) continue;
    const [px,py]=groundPoint(project,x,y,angle,radius,lift);
    if (!reduced && i%2===0) leaf(ink,px,py,-.42+.54*Math.sin(angle),2.7,alpha*.82);
    mote(ink,px+2,py-4,i%3 ? jade.core : jade.gold,alpha*.95,i%3 ? 1.6 : 2.2);
  }
}

function woodCast(ink,event,project,t,reduced,layer) {
  const {x,y}=event.hero ?? event;
  const {age}=event;
  const rear=layer==='back';
  const root=ease((age-.05)/.24), opening=ease((age-.18)/.42);
  const fade=1-ease((t-.84)/.16);
  const flower=root*(1-ease((age-.75)/.64));
  const peak=Math.max(0,1-Math.abs(age-.58)/.24);
  if (rear && peak>0) ink.glow(...project(x,y,9+4*opening),15,jade.edge,peak);
  if (flower>0) {
    const height=2.5+9*opening;
    const [sx,sy]=project(x,y+3,1+3.5*opening,x,y);
    const width=45+51*opening;
    const artwork=ink.artwork?.('heal',{x:sx,y:sy,width,height:width*.87,opacity:flower*(reduced ? .82 : .95),
      angle:reduced ? 0 : .065*(1-opening),anchorY:.76,portion:layer});
    if (!artwork) lotus(ink,project,x,y+1,height,opening,flower*.87,reduced,rear);
    for (const angle of rear ? [3.26,4.87] : [.21,1.92]) {
      const span=.88+.48*opening;
      const wave=arc(project,x,y,angle+.19*opening,span,11+opening*20);
      ink.ribbon(wave,jade.body,3.6,flower*.62);
      ink.ribbon(wave,jade.edge,1.5,flower*.90);
    }
  }
  if (!reduced && age>.56 && age<1.46) {
    for (let i=0;i<6;i++) {
      const angle=.29+i*turn/6;
      if ((Math.sin(angle)<0)!==rear) continue;
      const drift=ease((age-.56-i*.035)/.71);
      const alpha=Math.sin(drift*Math.PI);
      const [px,py]=groundPoint(project,x,y,angle+.31*drift,12+16*drift,8+32*drift);
      leaf(ink,px,py,angle+drift*2,3.1-drift,alpha*.8);
      mote(ink,px+2,py-3,i%2 ? jade.core : jade.gold,alpha*.88);
    }
  }
  woodOrbit(ink,event,project,root*fade*(reduced ? .31 : .51+.33*peak),reduced,rear);
}

function woodPulse(ink,event,project,t,reduced,layer) {
  const {x,y}=event.hero ?? event;
  const rear=layer==='back';
  const crest=1-(1-t)**2.4;
  const strength=ease((t+.02)/.10)*(1-ease((t-.31)/.69));
  const opening=ease(t/.48);
  const z=8+(reduced ? 15 : 30)*crest;
  const at=(u,v,w)=>project(x+u,y+v,z+w,x,y);
  for (const angle of rear ? [3.41,5.25] : [.21,1.93]) {
    const wave=arc(project,x,y,angle+crest*.40,1.08+crest*.24,11+24*crest);
    ink.ribbon(wave,jade.body,3.6,strength*.76);
    ink.ribbon(wave,jade.edge,1.65,strength);
  }
  if (rear) {
    ink.glow(...at(0,0,0),15,jade.edge,strength);
    return;
  }
  for (const side of [-1,0,1]) {
    const tip=at(side*(5+7*opening),2,8+6*opening-Math.abs(side)*4);
    const base=at(0,2,0), fold=at(side*6,2,4+4*opening);
    ink.fill([base,at(side*4-2,2,5),tip,at(side*6+2,2,4),fold],jade.edge,strength*.72);
    ink.ribbon([base,fold,tip],jade.core,2.1,strength*.93);
  }
  jadeHeart(ink,...at(0,2,2),3.7,strength);
  if (!reduced) for (const side of [-1,1]) {
    const [px,py]=at(side*(5+19*crest),3,4+9*crest);
    leaf(ink,px,py,side*(.4+1.4*t),2.8,strength*.72);
    mote(ink,px+side*2,py-4,jade.gold,strength*.95);
  }
}

function mineral(ink,x,y,rotation,width,height,opacity) {
  const c=Math.cos(rotation),s=Math.sin(rotation);
  const p=(u,v)=>[x+u*width*c-v*height*s,y+u*width*s+v*height*c];
  const left=p(-1,-.22), crown=p(-.16,-1), right=p(.77,-.32), base=p(.14,.79);
  ink.fill([left,crown,right,base],stone.body,opacity*.74);
  ink.fill([left,crown,right,p(-.04,-.12)],stone.edge,opacity*.75);
  ink.stroke([p(-.65,-.25),crown,p(.53,-.42)],stone.core,.88,opacity);
}

function groundFractures(ink,project,x,y,reveal,opacity,reduced,rear) {
  const count=reduced ? 4 : 7;
  for (let i=0;i<count;i++) {
    const angle=i*turn/count+.41;
    if ((Math.sin(angle)<0)!==rear) continue;
    const grow=ease((reveal-i*.014)/.90);
    if (grow<=0) continue;
    const distance=(19+i%3*4)*grow;
    const at=(d,s=0)=>groundPoint(project,x,y,angle+s,7+distance*d);
    const crack=[at(0),at(.23,.14),at(.49,-.13),at(.66,.035),at(.84,-.09),at(1,.04)];
    ink.stroke(crack,stone.deep,2.1,opacity*.72);
    ink.ribbon(crack,stone.edge,2.55,opacity*.90);
    if (!reduced && grow>.57) {
      ink.ribbon([crack[3],at(.78,.21),at(.89,.30)],stone.body,1.8,opacity*.86);
      mote(ink,...crack[5],stone.core,opacity*.85,1.7);
    }
  }
}

function amberPlate(ink,project,x,y,angle,radius,z,width,height,opacity) {
  const c=Math.cos(angle), s=Math.sin(angle);
  const at=(u,v,d=0)=>project(x+c*(radius+d)-s*u*width,
    y+groundDepth*(s*(radius+d)+c*u*width),z+v*height,x,y);
  const left=at(-.96,.28), high=at(-.36,1), crest=at(.49,.84), right=at(.91,.03);
  const low=at(.41,-.70), tip=at(-.24,-1), base=at(-.79,-.56);
  const behind=at(.44,-.68,2.5), off=at(.90,.02,2.5), ridge=at(.22,.31);
  ink.fill([crest,right,low,tip,behind,off,at(.47,.87,2.5)],stone.deep,opacity*.76);
  ink.fill([left,high,crest,right,low,tip,base],stone.body,opacity*.83);
  ink.fill([left,high,crest,right,ridge],stone.edge,opacity*.76);
  ink.fill([left,ridge,low,tip,base],stone.deep,opacity*.55);
  ink.ribbon([base,left,high,crest,right],stone.core,1.65,opacity*.88);
  ink.ribbon([left,ridge,low],stone.edge,1.4,opacity*.83);
}

function stoneCast(ink,event,project,t,reduced,layer) {
  const {x,y}=event.hero ?? event;
  const {age}=event;
  const rear=layer==='back';
  const lifetime=1-ease((t-.86)/.14);
  const arrival=ease((age-.12)/.52);
  const eruption=ease((age-.13)/.14)*(1-ease((age-.38)/.58));
  const crackFade=ease((age-.05)/.10)*(1-ease((age-.42)/.76));
  if (crackFade>0) groundFractures(ink,project,x,y,ease((age-.035)/.28),crackFade,reduced,rear);

  const crest=ease((age-.20)/.49);
  const shell=eruption*lifetime;
  if (shell>0) {
    for (const [i,start] of (rear ? [3.18,5.1] : [.21,1.61]).entries()) {
      const wave=arc(project,x,y,start+crest*.40,1.10+crest*.23,12+23*crest,1+i*3);
      ink.ribbon(wave,stone.deep,4.0,shell*.74);
      ink.ribbon(wave,stone.edge,2.35,shell);
      ink.ribbon(wave.slice(2,9),stone.core,1.35,shell*.82);
    }
    if (rear) ink.glow(...project(x,y,5),15,stone.edge,shell);
    if (!reduced) for (let i=0;i<8;i++) {
      const angle=i*turn/8+.22;
      if ((Math.sin(angle)<0)!==rear) continue;
      const drift=clamp((age-.19-i*.016)/.70,0,1);
      const dist=12+24*drift;
      const z=4+38*drift*(1-drift);
      const [px,py]=groundPoint(project,x,y,angle,dist,z);
      mote(ink,px,py,i%2 ? stone.dust : stone.core,shell*(1-drift),i%2 ? 2.4 : 1.6);
    }
  }

  const count=reduced ? 3 : 5;
  const assembly=1-ease((age-.68)/.65);
  const pictureRise=ease((age-.16)/.42);
  const pictureFade=pictureRise*lifetime*(1-ease((age-.97)/.50));
  const [sx,sy]=project(x,y+2,5+8*pictureRise,x,y);
  const width=50+54*pictureRise;
  const artwork=pictureFade>0 && ink.artwork?.('shield',{x:sx,y:sy,width,height:width*.76,
    opacity:pictureFade*(reduced ? .80 : .97),angle:reduced ? 0 : -.052*(1-pictureRise),anchorY:.65,portion:layer});
  const plateFade=artwork ? 1-pictureFade : 1;
  for (let i=0;i<count;i++) {
    const angle=.43+i*turn/count+(reduced ? 0 : age*.89+.12*Math.sin(age*2.7+i));
    const rise=ease((age-.18-i*.035)/.47);
    const alpha=rise*lifetime*(reduced ? .44 : .40+.40*assembly);
    if (alpha<=0) continue;
    const radius=11+12*rise+i%2;
    const height=2+(reduced ? 12 : 13+5*Math.sin(age*3.1+i*1.7))*rise;
    const plateWidth=3.0+2.0*arrival+i%2*.7;
    filament(ink,project,x,y,angle-1.08,1.08,step=>[radius+(1-step)*(4+5*assembly),
      height-7*(1-step)+Math.sin(step*Math.PI)*6],stone,alpha*.67,3.8,rear);
    if ((Math.sin(angle)<0)!==rear) continue;
    amberPlate(ink,project,x,y,angle,radius,height,plateWidth,5+5*rise,alpha*plateFade);
    if (!reduced) mote(ink,...groundPoint(project,x,y,angle-.34,radius+4,height-7),stone.core,alpha*.84,1.65);
  }
}

function stoneImpact(ink,event,project,t,reduced,layer) {
  const {x,y}=event;
  const rear=layer==='back';
  const blocked=event.phase==='blocked';
  const broken=event.broken===true;
  const crest=1-(1-t)**3;
  const bright=(1-t)**1.4;
  const start=rear ? 3.32 : .15;
  if (blocked || broken) {
    const distance=16+crest*(broken ? 23 : 12);
    const height=blocked ? 12+crest*8 : 4+crest*3;
    const wave=arc(project,x,y,start+crest*.21,blocked ? 2.18 : 1.67,distance,height);
    ink.ribbon(wave,stone.deep,5.1,bright*.65);
    ink.ribbon(wave,stone.edge,3.15,bright*.97);
    ink.ribbon(wave.slice(2,9),stone.core,1.7,bright);
  }
  if (rear && blocked) ink.glow(...project(x,y,13),15,stone.core,bright);
  if (broken && t<.69) groundFractures(ink,project,x,y,crest,bright*.68,reduced,rear);

  const count=reduced ? 3 : broken ? 9 : blocked ? 6 : 4;
  for (let i=0;i<count;i++) {
    const angle=i*turn/count+.44;
    if ((Math.sin(angle)<0)!==rear) continue;
    const range=broken ? 18+i%4*7 : blocked ? 9+i%3*4 : 5;
    const dist=13+range*(.65*t+.35*crest);
    const z=blocked ? 12+14*crest : 6+Math.sin(t*Math.PI)*(broken ? 19+i%3*5 : 6);
    const [px,py]=groundPoint(project,x,y,angle,dist,z);
    if (broken && !reduced) {
      const width=(2.0+i%3*.56)*(1-.57*t);
      const trail=[groundPoint(project,x,y,angle-.14*t,dist-9,z-2),
        groundPoint(project,x,y,angle-.07*t,dist-5,z+1),[px,py]];
      ink.ribbon(trail,stone.edge,2.65,bright*.71);
      mineral(ink,px,py,angle+t*(3+i%2*2),width,width*.75,bright);
    } else mote(ink,px,py,i%3 ? stone.core : stone.edge,bright*(blocked ? .98 : .69),blocked ? 1.9 : 1.5);
  }
}

export const spiritSupportArt = {
  heal:{cast:woodCast, impact:woodPulse},
  shield:{cast:stoneCast, impact:stoneImpact}
};
