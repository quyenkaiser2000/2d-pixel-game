import {randomFrom} from '../../engine/pixels.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';

function sameFace(columns,x,y){
  let best,delta=32;
  for(const w of columns[Math.floor(x/2)]??[]){
    const d=Math.abs(w.lip-y);
    if(d<delta){best=w;delta=d;}
  }
  return best;
}

// Small outcrops, hanging glaze and exposed veins. They belong to the front
// of the bank, never to the horizon or the next island in the same column.
export function iceShelves(data,left,top,size,columns){
  const right=left+size,bottom=top+size;
  function tint(x,y,wall,r,g,b,opacity){
    if(!wall||x<left||x>=right||y<top||y>=bottom||y<wall.lip-2||y>=wall.base)return;
    const a=opacity*Math.min(1,(wall.reach+wall.lip-y)/82,wall.width/14);
    if(a<=0)return;
    const i=((y-top)*size+x-left)*4;
    data[i]+=(r-data[i])*a;
    data[i+1]+=(g-data[i+1])*a;
    data[i+2]+=(b-data[i+2])*a;
  }

  // Damp seams grow in groups. The reflective side of each taper is on
  // the same side as the highlights on the rock, regardless of its length.
  function fringe(cx,cy,lip,rand,amethyst){
    const length=9+rand()**2*43,w=1+Math.floor(length*.058+rand());
    for(let j=-w;j<=w;j++){
      const x=cx+j,wall=sameFace(columns,x,lip);
      if(!wall||cy<wall.lip+1||cy>=wall.base)continue;
      const height=Math.round(length*(1-.86*Math.abs(j)/w));
      const shine=j===-1?1:j<0?.58:j===0?.77:.11;
      for(let k=0;k<height;k++){
        const y=cy+k;
        const light=(k<3?.32:shine)*84+fieldNode(x,y,153)*12+(k===height-1?32:0);
        tint(x+2,y+2,sameFace(columns,x+2,lip),6,30,59,.23);
        tint(x,y,wall,97+light+amethyst*32,155+light-amethyst*24,191+light,.85-k*.28/height);
      }
    }
  }

  function crystals(x,y,lip,rand,purple){
    const lean=rand()*.46-.23;
    const fan=rand()<.46?[-1,0]:[-1,1,0];
    for(const side of fan){
      const height=Math.round((12+rand()*9)*(side?.42+.33*rand():1));
      const slope=lean+side*(.24+rand()*.36);
      const radius=side?2:2+Math.floor(rand()*2);
      for(let h=0;h<height;h++){
        const mid=x+Math.round(side*3+h*slope);
        const width=Math.min(radius,Math.floor((height-h)*.56));
        for(let dx=-width;dx<=width;dx++){
          const u=mid+dx,v=y-h;
          const gleam=h>height-radius*2?37:h<3?-44:0;
          const light=(dx===-width?81:dx<0?41:dx>0?-39:25)+gleam;
          const wall=sameFace(columns,u,lip);
          tint(u,v,wall,76+light+purple*72,154+light-purple*53,205+light,.94);
        }
      }
    }
  }

  for(let j=Math.floor((left-54)/42);j*42<right+54;j++){
    const x=42*j+2*Math.floor(fieldNode(j,3,421)*21);
    for(const wall of columns[x/2]??[]){
      const {lip,base,herb,ore,frozen,width}=wall;
      if(lip<top-225||lip>bottom+16||base-lip<38||width<18)continue;
      const rand=randomFrom(x*1951+Math.floor(lip*127));
      const high=rand()<.55;
      if(rand()<(high?.24:.48))continue;
      const ledge=Math.round(lip+(high?rand()*9:34+rand()*89));
      const radius=10+Math.floor(rand()*(high?14:25));
      const thickness=5+rand()*7,rise=13+rand()*27;
      const slope=high?wall.side*-.6:rand()*.39-.24;
      const tintOre=ore*(.44+rand()*.56),cold=rand()*.45+frozen*.55;
      const shape=rand()*13;
      const outer=u=>Math.round(ledge+slope*(u-x)+field(u/9,lip/29,721)*3+
        shape*(field(u/22,ledge/13,745)-.5)+fieldNode(u,ledge,84));
      for(let u=x-radius;u<=x+radius;u++){
        const w=sameFace(columns,u,lip);
        if(!w)continue;
        const t=(u-x)/radius,turn=Math.max(0,Math.abs(t)*2.6-1.6);
        const nose=outer(u)-Math.round(turn*3);
        if(nose<w.lip+1||nose>w.base-3)continue;
        const back=Math.max(Math.ceil(w.lip-2),nose-Math.ceil(thickness*(1-.77*turn)));
        const cut=field(u/8,nose/28,456);
        const foot=nose+Math.ceil((1-.8*turn)*rise*(.45+cut));
        const plane=t<-.68?24:t<-.4?11:t<.15?0:t<.7?-12:-26;
        const lichen=herb*Math.max(0,Math.min(1,(cut+rand()*.24-.25)*2));
        const crust=Math.max(0,Math.min(1,(cut+.6*cold-.4)*2.7));
        const tip=Math.round((nose-back)*(.17+crust*.68));
        for(let v=back;v<=foot;v++){
          const h=v-nose,grain=fieldNode(u,v,514);
          const ice=h<0&&h>=-tip?(.17+.58*crust)*(1-.6*lichen):0;
          const chink=field(u/5,v/18,556);
          const rim=h===-1?19+ice*22:h===0?-31:h<0?4:h<3?-12:-8;
          const light=plane*(h<0?.64:1)+grain*14+cut*12+rim+(chink<.21?-27:chink<.5?-8:6);
          const face=h<0?.92:.96*Math.min(1,(foot-v)/(foot-nose)*1.6);
          tint(u,v,w,35+light+ice*112+tintOre*17,60+light+ice*117+lichen*33-tintOre*13,
            86+light+ice*102+tintOre*22,face);
        }
      }
      if(ledge<lip||ledge>base-14)continue;
      if(cold>.49){
        const n=2+Math.floor(rand()*4);
        for(let i=0;i<n;i++){
          const u=x+Math.round((rand()-.5)*1.41*radius);
          fringe(u,outer(u),lip,rand,tintOre);
        }
      }
      if(!high&&rand()<.2+.47*ore)crystals(x,outer(x)-2,lip,rand,tintOre);
    }
  }
}
