import {valley} from './valley.js';
import {landing,moonGarden} from './shore-art.js';
import {paintBoulder} from '../maps/dong-bang-mach/frost-boulder.js';
import {ellipse,randomFrom} from '../engine/pixels.js';
import {arc,diamond,TAU,wash} from '../maps/tong-mon/inlay-art.js';
import {gold,ink,line,prism,sample,shape} from '../maps/dong-bang-mach/halls-stone.js';
import {drawLotusBank,drawSubmergedPlants} from '../maps/lien-vu/reeds.js';
import {drawLotus} from '../maps/lien-vu/foliage.js';
import {drawPine,pawPrint} from './snow-ground.js';
import {at,lantern} from './craft.js';
import {laneAt} from './escort-stage.js';
import {nest} from './vine-stage.js';

function crag(g,x,y,r,h,ice,random){
  at(g,x,y,1,()=>{
    g.scale(r/40,h/60);
    paintBoulder(g,Math.floor(random()*6),ice?'frost':'cavern');
  });
}

export function ravine(g){
  const random=randomFrom(159);
  valley(g,'pine');
  for(const side of [-1,1]){
    for(let i=0;i<7;i++)crag(g,480+side*(454+random()*22),156+i*68,66,72+random()*95,true,random);
    for(let i=0;i<12;i++)drawPine(g,480+side*(110+random()*330),random()*70,7+i,.72+random()*.45);
    for(let i=0;i<14;i++)pawPrint(g,480+side*(164+i*13),185+i*19+Math.sin(i*.43)*33,i*.12,1.32);
  }
  for(let i=0;i<35;i++){
    const x=102+i*22,y=67+Math.sin(i*.43)*9;
    ellipse(g,'#cbf6ff',x,y,random()*11+4,1.5);
  }
  for(let i=0;i<43;i++){
    const a=random()*TAU, x=433+Math.cos(a)*147,y=262+Math.sin(a)*83;
    line(g,[[x,y],[x+random()*32-15,y+9],[x+4,y+random()*29]],'#5283a752',1.3);
  }
  for(let i=0;i<6;i++)prism(g,272+i*12,48,6,10+random()*16,i);
  // The den is recessed in the north bank, on the other side of the ice.
  for(let i=0;i<7;i++)crag(g,278+i*26,49,45,78+random()*37,true,random);
  ellipse(g,'#152137',359,29,48,38);
  ellipse(g,'#060f20',358,34,40,32);
  for(let i=0;i<11;i++){
    const x=308+10*i;
    const y=35-38*Math.sin(i*Math.PI/10);
    ellipse(g,'#dfedf9',x,y,11,6);
    if(i>0&&i<10)diamond(g,x,y+6,3,5+random()*9,'#b4e8ff');
  }
  for(let i=0;i<44;i++){
    const x=70+random()*820,y=60+Math.sin(x/82)*9;
    if(Math.abs(x-360)<65)continue;
    ellipse(g,'#4b849b77',x,y+7,random()*9+5,3);
    ellipse(g,'#daefff',x,y+5,random()*8+4,2);
  }
  for(let i=0;i<18;i++)pawPrint(g,361+i*3+Math.sin(i*.4)*7,45+i*7,.56,1.1);
}

function lilies(g,x,y,count,seed){
  const random=randomFrom(seed);
  for(let i=0;i<count;i++){
    const u=x+(random()-.5)*124,v=y+(random()-.5)*40;
    drawSubmergedPlants(g,u,v,.75,seed+i);
    if(i%4===0)drawLotusBank(g,u,v,.9,seed+i);
    else drawLotus(g,u,v,.58+random()*.5,seed+i);
  }
}

export function vineBanks(g){
  valley(g,'grove');
  for(const [x,y] of [[126,66],[464,41],[776,45],[60,256],[903,410],[154,602],[403,600],[834,602]])lilies(g,x,y,32,x);
  wash(g,nest.x,nest.y,94,52,'#98de4778');
}

function skiff(g){
  ellipse(g,'#112532b0',0,2,99,21);
  shape(g,[[-110,-31],[-60,-14],[72,-19],[108,-38],[75,1],[-70,4]],'#532e27');
  for(let i=0;i<4;i++)line(g,[[-98+i*7,-24+i*6],[-65,-13+i*5],[68,-17+i*5],[101-i*7,-33+i*7]],i?'#945631':gold,2);
  for(let i=0;i<12;i++){
    const x=-53+i*8;
    const y=-21-41*Math.sqrt(1-((i-5.5)/6)**2);
    g.fillStyle=i%2?'#916447':'#bb8957';g.fillRect(x,y,8,-18-y);
    line(g,[[x,y],[x,-18]],ink,1);
  }
  line(g,[[-77,-45],[-24,22]],'#c08856',4);
  line(g,[[66,-20],[66,-86],[98,-86]],ink,5);
  lantern(g,89,-50,'#ff6532');
}

export function ferry(g){
  const random=randomFrom(628);
  for(let i=0;i<28;i++){
    const x=i*62-42;
    if(i%2)lilies(g,x,566,10,i+31);
    else if(Math.abs(x-257)>185&&Math.abs(x-1256)>128)lilies(g,x,106,12,i+31);
    for(let j=0;j<7;j++){
      const u=x+random()*66,y=laneAt(u)+(j%2?1:-1)*(88+random()*30);
      drawSubmergedPlants(g,u,y,.9,i*17+j);
    }
  }
  landing(g,skiff);
  for(let i=0;i<110;i++){
    const x=i*15;
    for(const s of [-1,1])ellipse(g,'#62452c46',x,laneAt(x)+s*25+random()*6,5,2);
  }
}

export function lunar(g){
  for(const [r,c,w] of [[398,ink,10],[398,gold,2],[390,'#c7eeff',3],[365,'#37437a',5],[365,'#dfd5aa',1]])
    arc(g,480,330,r,r*.634,0,TAU,c,w);
  for(let i=0;i<72;i++){
    const a=i*TAU/72,x=480+380*Math.cos(a),y=330+241*Math.sin(a);
    diamond(g,x,y,7,5,ink);diamond(g,x,y,5,3,i%3?gold:'#c2ffff');
  }
  moonGarden(g);
}

export function rapids(g){
  const random=randomFrom(893);
  valley(g,'storm');
  for(const s of [-1,1]){
    for(let i=0;i<38;i++){
      const x=480+s*(295+random()*154),y=111+random()*72;
      arc(g,x,y,18+random()*41,6+random()*8,0,2.6,'#a0deeb72',1.4);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<4;i++)crag(g,480+side*(302+i*46),150-i*10,46,56+i*12,false,random);
    for(let i=0;i<6;i++)prism(g,480+side*(322+random()*35),124+random()*23,9,18+random()*30,i);
  }
  for(let i=0;i<7;i++){
    let a=i*TAU/7;
    const path=sample(21,t=>{
      a+=.06*random();
      return [480+Math.cos(a)*(375-213*t),348+Math.sin(a)*(216-123*t)];
    });
    line(g,path,'#14364f',5);line(g,path,'#7cd5de89',1.3);
  }
}
