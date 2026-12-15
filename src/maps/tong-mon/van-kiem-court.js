import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {swordPlaza} from './island-layout.js';
import {trainingLocations} from './layout.js';
import {drawSwordFoundation,drawSwordApproach,drawSwordExit} from './van-kiem-architecture.js';
import {drawSwordPondRails} from './van-kiem-art.js';
import {swordPalette} from './van-kiem-palette.js';

const {x:cx,y:cy,plaza,platform}=swordPlaza;
const pitch=plaza.ry/plaza.rx;
const {ink,lapis,blue,gold,ivory,silver,ice,glow}=swordPalette;
const bronze='#ad774b';
const sides=[-1,1];

function lozenge(g,x,y,w,h) {
  diamond(g,x,y,w+1.3,h+1.3,ink);
  diamond(g,x,y,w,h,gold);
  diamond(g,x,y,w*.74,h*.76,lapis);
  diamond(g,x,y,w*.4,h*.46,ice);
  diamond(g,x-.6,y-.6,w*.15,h*.2,'#e5faff');
}

function ring(g,r,c,line=1) {
  arc(g,0,0,r,r,0,TAU,c,line);
}

// A dressed ring of wedge-shaped slabs. Joints break on alternate courses.
function flags(g,random) {
  const tones=['#778bad','#7188a6','#7c93b3','#859cbb','#8199b5','#7d92af'];
  ellipse(g,'#364868',0,0,200,200);
  for(const [r,w,count,offset] of [[98,28,24,.5],[126,28,32,0],[155,30,40,.5],[185,30,48,0]]) {
    const step=TAU/count;
    for(let k=0;k<count;k++) {
      const a=(k+offset)*step,b=a+step;
      arc(g,0,0,r,r,a+.003,b-.003,tones[Math.floor(random()*tones.length)],w-1.5);
      const inner=r-w/2+1.5;
      arc(g,0,0,inner,inner,a+.004,b-.004,'#d8eaff97',1.25);
      for(let j=0;j<4;j++) {
        const v=r+(random()-.5)*(w-6),u=a+step*(.1+random()*.8);
        arc(g,0,0,v,v,u,u+random()*.027,j%2?'#e1efff49':'#21345935',.9);
      }
    }
  }
  const weather=g.createLinearGradient(-55,-198,55,198);
  for(const [t,c] of [[0,'#102049a6'],[.29,'#ffefc824'],[.55,'#88ccff15'],[1,'#0c193b6e']]) weather.addColorStop(t,c);
  ellipse(g,weather,0,0,200,200);
  for(const r of [115,165,196]) {
    ring(g,r,ink,5);
    ring(g,r,gold,1.5);
    ring(g,r-2.7,'#f6e7bcad',.9);
  }
  ring(g,186,lapis,13);
  ring(g,186,blue,8);
  for(const r of [180,191]) ring(g,r,'#d7ad68',1.3);
  for(let i=0;i<32;i++) {
    g.rotate(TAU/32);
    if(i%4===0) lozenge(g,0,-186,10,13);
    else {
      outline(g,[[-15,-184],[-9,-184],[0,-189],[9,-184],[15,-184]],'#dcb977',1.7,false);
      diamond(g,0,-184,3.5,2.5,i%2?ice:ivory);
    }
  }
}

function wings(g) {
  g.beginPath();
  g.moveTo(9,19);
  g.bezierCurveTo(31,16,21,-6,41,-10);
  g.bezierCurveTo(58,-13,54,6,43,2);
  g.bezierCurveTo(37,0,44,-6,46,-2);
  g.moveTo(17,23);
  g.bezierCurveTo(34,21,33,6,49,8);
  g.bezierCurveTo(60,9,56,16,49,14);
  g.moveTo(11,11);
  g.bezierCurveTo(22,5,13,-15,33,-23);
  g.quadraticCurveTo(42,-28,39,-35);
  for(const [w,c] of [[4,ink],[1.65,gold]]) {
    g.lineWidth=w;
    g.strokeStyle=c;
    g.stroke();
  }
}

// The crest has one axis shared by the steps, the centre dummy and the south walk.
function swordSeal(g) {
  wash(g,0,0,119,114,'#0d1a3cb5');
  const enamel=g.createLinearGradient(-18,-59,18,59);
  enamel.addColorStop(0,'#131f47');
  enamel.addColorStop(.55,'#294780');
  enamel.addColorStop(1,'#182851');
  for(const [r,c] of [[97,ink],[94,bronze],[92,lapis],[73,ink],[69,blue],[60,enamel]])
    ellipse(g,c,0,0,r,r);
  for(const r of [95,90,75,70,61,59]) ring(g,r,r===70?ice:gold,r===61?2:1.3);
  g.save();
  for(let i=0;i<16;i++) {
    g.rotate(TAU/16);
    for(const s of sides) outline(g,[[s*4,-79],[s*10,-85],[s*15,-85]],silver,1.6,false);
    if(i%4===3) {
      polygon(g,ink,[[0,-112],[13,-90],[0,-65],[-13,-90]]);
      lozenge(g,0,-89,9,19);
    } else lozenge(g,0,-82,i%2?6:3.2,i%2?9:5);
  }
  g.restore();
  for(const s of sides) {
    g.save();
    g.scale(s,1);
    wings(g);
    for(let i=0;i<3;i++) {
      const x=15+i*9,y=-46+i*4;
      diamond(g,x,y,1.7,2.9,i%2?gold:ice);
      diamond(g,x,-y,1.7,2.9,i%2?gold:ice);
    }
    g.restore();
  }
  const crest=[[0,-63],[9,-41],[5,21],[23,27],[26,34],[8,30],[4,34],[3,49],[0,55],
    [-3,49],[-4,34],[-8,30],[-26,34],[-23,27],[-5,21],[-9,-41]];
  outline(g,crest,ink,6);
  polygon(g,blue,crest);
  polygon(g,glow,[[0,-61],[8,-41],[5,21],[0,21]]);
  polygon(g,ice,[[0,-61],[0,21],[-5,22],[-8,-40]]);
  polygon(g,'#d5f7ff',[[0,-61],[-6,-40],[-5,21],[-8,-40]]);
  outline(g,crest,gold,2);
  outline(g,[[0,-57],[0,19]],'#edfbff',1.7,false);
  lozenge(g,0,25,8,12);
  lozenge(g,0,51,4,6);
}

function approaches(g) {
  for(const s of sides) {
    const x=cx+s*243;
    for(const d of sides) {
      const y=918+d*25;
      pixel(g,x-39,y-2,76,5,ink);
      pixel(g,x-39,y,76,1,gold);
      for(const u of [-21,7,31]) diamond(g,x+s*u,y,3,2,ice);
    }
    lozenge(g,x,918,14,7);
    for(const d of sides) outline(g,[[x+d*12,912],[x+d*23,918],[x+d*12,924]],bronze,1.4,false);
  }
  lozenge(g,cx,1032,13,6);
}

function drawTrainingRing(g) {
  const random=randomFrom(21087);
  g.save();
  g.translate(cx,cy);
  g.scale(1,pitch);
  flags(g,random);
  swordSeal(g);
  g.restore();
  for(const [x,y] of trainingLocations) {
    wash(g,x,y+2,37,16,'#0c1e40bb');
    for(const [r,c] of [[25,ink],[23,bronze],[21,blue],[17,lapis]])
      polygon(g,c,beveled(x,y,r,r*.48,r*.32));
    for(const s of sides) diamond(g,x+s*20,y,4,2.4,ice);
  }
}

export function drawSwordCourt(g) {
  g.save();
  g.lineJoin='round';
  approaches(g);
  drawSwordExit(g);
  drawSwordPondRails(g);
  drawTrainingRing(g);
  drawSwordFoundation(g);
  drawSwordApproach(g);
  g.restore();
}

function light(g,t) {
  g.save();
  g.globalCompositeOperation='screen';
  const pulse=.5+.5*Math.sin(t*1.26);
  wash(g,cx,cy,78,39,glow+'56');
  wash(g,cx,cy-7,9+6*pulse,35,ice+'9c');
  for(const s of sides) {
    const a=t*.39+(s<0?Math.PI:0);
    for(let j=0;j<5;j++) {
      const end=a-j*.093;
      arc(g,cx,cy,70,70*pitch,end-.095,end,ice+['ff','cc','94','65','37'][j],2.2);
    }
    const u=cx+70*Math.cos(a),v=cy+70*pitch*Math.sin(a);
    wash(g,u,v,18,11,glow+'ce');
    diamond(g,u,v,4,2.3,'#e9faff');
    for(let i=0;i<4;i++) {
      const angle=i*Math.PI/4+(s<0?Math.PI:0);
      const x=cx+186*Math.cos(angle),y=cy+186*pitch*Math.sin(angle);
      wash(g,x,y,13+6*pulse,9,ice+'80');
      const age=(t*.3+i*.25+(s<0?.13:0))%1;
      const glint=Math.sin(Math.PI*age);
      diamond(g,x+Math.sin(angle+age*3)*5,y-22*age,glint,glint*2.7,'#c6f5ff');
    }
  }
  const phase=t*.28%1;
  g.globalAlpha*=Math.sin(Math.PI*phase);
  wash(g,cx,cy+17-48*phase,13,4,'#efffffe5');
  g.restore();
}

export function drawSwordImpacts(g,targets) {
  for(const {x,y,recoil} of targets) {
    if(!recoil) continue;
    const age=1-recoil/.29;
    g.save();
    g.globalAlpha=(1-age)**1.4;
    wash(g,x,y,46,19,ice+'cd');
    const r=22+age*26;
    arc(g,x,y,r,r*.48,0,TAU,'#ceeaff',1.8);
    g.restore();
  }
}

export const swordCourtLayer={
  bounds:{x:platform.x-20,y:595,w:platform.w+40,h:505},scale:2,
  // Ánh sáng trộn 'screen' với nền nên phải vẽ thẳng lên cảnh, không qua ảnh tạm.
  paint:drawSwordCourt,motion:light,court:true,liveMotion:true
};
