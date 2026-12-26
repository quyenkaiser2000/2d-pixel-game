import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {dab} from '../tong-mon/grove-tree-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {outline} from '../tong-mon/inlay-art.js';

// From deep occlusion to sunlit tips. The plum has pearly bark throughout,
// even in shadow. The blackened trees retain only a few copper-red buds.
const iron=['#10101e','#231927','#3a2832','#66423b','#a06a4f','#ddb582'];
const shale=['#101727','#212133','#3e3442','#635057','#9e7863','#dab892'];
const bone=['#18172c','#353146','#504865','#827492','#bfaabe','#f2dfcd'];
export const species={
  maple:{bark:iron,leaf:['#190e25','#391129','#58132e','#821831','#ad2437','#ce3d3c','#eb603c','#ff9953','#ffdd92']},
  cinder:{bark:iron,leaf:['#21111e','#451628','#691e24','#8f3023','#af4a24','#d26829','#f49237','#ffba52','#ffdf9f']},
  pine:{bark:shale,leaf:['#091627','#0d2231','#10323c','#124549','#1c6059','#30816b','#62a582','#96ceb0','#d5fadc']},
  willow:{bark:shale,leaf:['#09192b','#112d40','#0c474f','#0e5a60','#1b756e','#2f9780','#6fb997','#a8e1b1','#d9ffda']},
  plum:{bark:bone,leaf:['#251e43','#443661','#644b7a','#815d92','#ad82b1','#cc9aca','#e3bce0','#f8dbeb','#fffbee']},
  scar:{bark:iron,leaf:['#211326','#351828','#54212d','#802936','#98342f','#bc4433','#db6137','#fc9b50','#ffce81']}
};

const {sin,cos,PI}=Math;
const fans=new Map();

function blossom(g,x,y,r,c,light,rand){
  const angle=rand()*PI;
  for(let i=0;i<5;i++){
    const a=angle+i*PI*.4,u=x+cos(a)*r,v=y+sin(a)*r*.76;
    dab(g,u-r*.72,v-r*.86,r*1.53,r*1.52,c[light-2]);
    dab(g,u-r*.75,v-r*.38,r*1.45,r*1.23,c[light]);
  }
  dab(g,x-.7,y-.6,1.4,1.3,'#ffdb83');
}

// Each leaf bank is a handful of overlapping sprays, not a scaled tree
// image. Leave holes between the shoots for bark and sky to show through.
function crown(name,c,index){
  const pine=name==='pine',plum=name==='plum',willow=name==='willow';
  const sparse=name==='scar',back=index<3;
  return smallSprite(108,44,46,g=>{
    const rand=randomFrom(3157+index*5081);
    const tilt=rand()*.28-.14;
    const h=pine?6:willow?10:12;
    const lobes=[];
    for(let i=0;i<(sparse?5:13);i++){
      const row=Math.floor(i/5),s=i%5*.5-1;
      const u=(s+(row===2?.5:0))*(25-row*3)+rand()*7-3.5;
      const v=tilt*u+h*(row*.66-.48+rand()*.73-u*u*.00082);
      const size=.64+rand()*.62;
      lobes.push({u,v,w:(sparse?5:10)*size,r:h*size*(sparse?.38:.77),tone:1+row+(back?0:1)+(u<0?.56:0)});
    }
    // A single mass of shade under all the sprays. Break the silhouette
    // with split leaves instead of outlining each crown like a ball.
    if(!sparse)for(const {u,v,w,r} of lobes)ellipse(g,c[1],u,v-1,w*.92,r*.95);
    for(const {u,v,w,r,tone} of lobes){
      if(!sparse)ellipse(g,c[Math.floor(tone)],u,v,w*.82,r*.78);
      for(let i=0;i<(sparse?11:47);i++){
        const t=2.4*i+rand()*.44,d=Math.sqrt(rand())*(i%3?1:1.26);
        const a=cos(t)*d,b=sin(t)*d;
        const x=u+w*a,y=v+r*b;
        const light=clamp(Math.floor(tone+1.6*b-.87*a+rand()*2.26),1,7);
        const dir=x>0?1:-1;
        const len=1.6+rand()*3;
        dab(g,x-1.5,y-1.7,len+1.1,2.4,c[light-1]);
        dab(g,x-2,y-.6,len,1.7,c[light]);
        if(plum&&i%4===0){
          blossom(g,x,y,.69+rand()*.94,c,clamp(light+2,3,8),rand);
        }else if(pine){
          const dx=dir*(3+rand()*6);
          for(let j=0;j<3;j++){
            const dy=1+j*1.35+b*2.5;
            polygon(g,c[j===2?light+1:light],[[x,y-1],[x+dx*(1-j*.2),y+dy],[x+dir,y+1]]);
          }
        }else{
          const dy=willow?-len*1.82:len*(b+.32);
          polygon(g,c[light],[[x,y-1],[x+dir*len*1.12,y+dy],[x,y+1.6]]);
          if(!willow&&i%2===0){
            const yy=y+(d>.89&&b<0?-1:1)*len;
            polygon(g,c[light],[[x-4,yy],[x-1,y+1],[x,yy+2],[x+1,y+.7],[x+4,yy-1],[x,y-1]]);
          }
          dab(g,x-1,y+.93,len*.61,1,c[light+1]);
        }
      }
    }
  },{density:1.5});
}

export function spray(name,variant,rear){
  if(!fans.has(name))fans.set(name,Array.from({length:6},(_,i)=>crown(name,species[name].leaf,i)));
  return fans.get(name)[variant+(rear?0:3)];
}

// Flex the last third more strongly than the first two. These two lengths
// meet at their actual hinge so a gust cannot pull a willow apart.
const trails=Array.from({length:6},(_,i)=>smallSprite(28,27,5,g=>{
  const c=species.willow.leaf,rand=randomFrom(i*6757+27);
  const slope=rand()*4-2;
  outline(g,[[0,0],[slope,-9],[0,-22]],c[2],1,false);
  for(let j=0;j<10;j++){
    const u=slope*sin(j*.32),v=-j*2.14,s=j%2?-1:1;
    const l=3+rand()*4,k=1+Math.floor(rand()*3)+(i%2?2:1);
    polygon(g,c[k],[[u,v],[u+s*3,v-2],[u+s*3.5,v-l],[u+s,v-4]]);
    dab(g,u+s*2,v-2,1,1.7,c[k+2]);
  }
},{density:1.5}));

export function hangWillow(g,pad,t,wind){
  const {phase}=pad;
  for(let j=0;j<3;j++){
    const v=phase+j*2.37;
    const scale=.95+.73*cos(v)**2;
    g.save();
    g.translate((j-1)*20+5*cos(v),-6);
    g.scale(1,scale);
    g.rotate(.094*cos(v)+wind*.1);
    trails[j](g,0,0);
    g.translate(0,-22);
    g.rotate(wind*.14+.069*sin(t*2.2+v));
    trails[j+3](g,0,0);
    g.restore();
  }
}
