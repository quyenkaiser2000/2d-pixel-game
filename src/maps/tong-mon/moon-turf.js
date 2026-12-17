import {clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {moonBank,moonGroves,moonPitch} from './moon-layout.js';
import {field} from './terrain-field.js';
import {outline,path,TAU,wash} from './inlay-art.js';

const unit=x=>clamp(x,0,1);

// Intersect at pixel centres. A row can enter and leave the same concave
// bank several times. Retain the exposed slate between successive lobes.
export function paintMoonTurf({data,width},left,top,marginAt) {
  const ys=moonBank.map(p=>p[1]),last=Math.ceil(Math.max(...ys));
  for(let y=Math.floor(Math.min(...ys));y<last;y++) {
    const stops=[];
    for(let i=0;i<moonBank.length;i++) {
      const [ax,ay]=moonBank.at(i-1),[bx,by]=moonBank[i];
      if((ay>y+.5)!==(by>y+.5)) stops.push(Math.round(ax+(bx-ax)*(y+.5-ay)/(by-ay)));
    }
    stops.sort((a,b)=>a-b);
    for(let j=0;j<stops.length;j+=2) {
      for(let x=stops[j];x<stops[j+1];x++) {
        const k=4*((y-top)*width+x-left);
        const d=y/moonPitch;
        const fleck=field(x,d,127),chaff=field(x/4,d/5,183);
        const swell=field((x+d*.2)/64,d/54,369);
        const folds=field((x-d*.35)/21+swell*.6,d/16,891)*.73+chaff*.27;
        // Humid pockets hold blue-green moss. Dry ridges expose pale shale.
        const moisture=field(x/48,d/37,218)+.55*(folds-.5)+.09*(fleck-.5);
        const moss=unit((moisture-.33)*2.9);
        const shale=unit((.33-moisture)*5);
        const terrace=swell*.58+folds*.42;
        const band=Math.floor(terrace*7)*3;
        const lip=terrace*7%1;
        const light=band+(lip<.085?-6:lip>.9?5:0)+10*(chaff-.5)+
          (fleck-.5)*6+7*folds+8*swell;
        const blend=data[k+3] && marginAt ? unit((marginAt(x,y)-1)/9) : 1;
        const shade=light+shale*13;
        data[k]+=(43+shade-moss*9-data[k])*blend;
        data[k+1]+=(60+shade+moss*25-data[k+1])*blend;
        data[k+2]+=(79+shade+moss*6+shale*9-data[k+2])*blend;
        data[k+3]=255;
      }
    }
  }
}

// Fractured outcrops barely break the turf. Project the upper planes
// and only expose the short, south-facing return of each stone.
function flake(g,x,y,r,rng) {
  const t=rng()*.38-.28,h=r*(.26+rng()*.17);
  const at=(u,v)=>[x+u*r,y+v*h+t*u*r];
  const surface=[at(-1,.17),at(-.8,-.44),at(-.3,-.9),at(.6,-.7),
    at(.96,-.1),at(.82,.47),at(-.02,.7),at(-.58,.44)];
  const face=surface.slice(4).concat([surface[0]]);
  const drop=1+r*.14;
  polygon(g,'#182a428c',surface.map(([u,v])=>[u+1,v+drop+1]));
  polygon(g,'#24354a',[...face,...face.map(([u,v])=>[u,v+drop]).reverse()]);
  polygon(g,rng()>.5?'#536673':'#566877',surface);
  polygon(g,'#7888959c',[...surface.slice(0,4),at(.29,-.26),at(-.37,.05)]);
  polygon(g,'#41556a',[...surface.slice(4,7),at(.3,.1)]);
  outline(g,surface.slice(1,4),'#b0c2c598',.94,false);
  outline(g,face,'#708389',.8,false);
  if(r>8) outline(g,[at(-.3,-.9),at(-.07,-.25),at(-.24,-.15),at(-.09,.14)],'#2d4259b5',.7,false);
}

function tuft(g,x,y,s,rng,lit) {
  ellipse(g,'#122d3977',x+1,y,5*s,1.6*s);
  const colors=lit?['#275760','#447b75','#7db599','#c0d7b1']:['#213f4f','#3c656d','#668f89','#96b9b1'];
  const wind=1.4-rng()*3;
  for(let i=0;i<6;i++) {
    const d=i/5-.5,h=(3+rng()*4-Math.abs(d)*3)*s;
    const x0=x+d*s*5,tip=x0+(wind+d*6)*s;
    polygon(g,colors[i%3],[[x0-1,y],[tip,y-h],[x0+1,y-.6]]);
    if(i%3) pixel(g,tip,y-h,1+rng(),1,colors[i%2?2:3]);
  }
}

// Broken slivers of rock and ferns follow damp seams in the same field
// as the moss. Draw these before the walkways and their contact shadows.
export function dressMoonTurf(g,marginAt) {
  const rng=randomFrom(67555);
  g.save();
  path(g,moonBank);
  g.clip();
  const patches=[];
  for(let j=0;j<1560;j++) {
    const x=2270+rng()*585,y=445+rng()*420;
    if((x>2462 && x<2803 && y<531) || (x>2430 && x<2690 && y>610 && y<713)) continue;
    const margin=marginAt(x,y);
    if(margin<3) continue;
    const wet=field(x/48,y/moonPitch/37,218);
    const light=field(x/31,y/17,367);
    const bright=light+wet*.38>.78;
    for(let i=0;i<3;i++) {
      const u=x+rng()*11-6,v=y+rng()*7-4;
      pixel(g,u+1,v+1,1+rng()*4,1,'#17293960');
      pixel(g,u,v,1+rng()*3,1,bright?'#b2d7be78':'#8aa2b256');
    }
    if(wet<.28 && rng()<.44) patches.push({x,y,rock:true,s:2+rng()**2*9});
    if(wet>.47 && rng()<.44) patches.push({x,y,bright,s:.45+rng()*.67});
  }
  for(const [x,y,r] of [[2292,553,12],[2310,698,13],[2330,751,9],[2466,843,13],[2518,839,15],
    [2588,812,9],[2628,829,11],[2702,780,10],[2771,739,8],[2818,667,12],[2804,554,9]]) {
    patches.push({x,y,rock:true,s:r},{x:x+r*.85,y:y+2,rock:true,s:r*.53},
      {x:x-r*.62,y:y+4,s:.86,bright:true});
  }
  for(const {x,y,s,rock,bright} of patches.sort((a,b)=>a.y-b.y)) {
    if(rock) {
      flake(g,x,y,s,rng);
      if(s>7) flake(g,x-s*.9,y+s*.29,s*.42,rng);
    } else {
      tuft(g,x,y,s,rng,bright);
      if(s>.87) tuft(g,x+6,y+1,s*.58,rng,false);
    }
  }
  for(const {x,y,size,form} of moonGroves) {
    wash(g,x+6,y,50*size,21*size,'#071930bf');
    const petals=form==='plum';
    for(let i=0;i<50;i++) {
      const a=rng()*TAU,r=Math.sqrt(rng())*40*size;
      pixel(g,x+Math.cos(a)*r,y+Math.sin(a)*r*.5,1+rng()*1.6,1,petals?'#dbcfff99':'#9bcebb60');
    }
  }
  g.restore();
}
