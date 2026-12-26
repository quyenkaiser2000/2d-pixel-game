import {polygon} from '../../engine/pixels.js';
import {outline,wash} from '../tong-mon/inlay-art.js';

// A broken colonnade hangs below the walkable edge, lit from the lava below.
export function bridgeFace(g,front,lip,rng){
  for(const [x,y] of lip)wash(g,x,y+4,46,19,'#260f24ac');
  for(let i=1;i<front.length;i++){
    const a=front[i-1],b=front[i],c=lip[i],d=lip[i-1];
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const foot=[(c[0]+d[0])/2-2,(c[1]+d[1])/2+5*rng()];
    polygon(g,'#241627',[a,b,c,foot,d]);
    polygon(g,i%2?'#513040':'#62373c',[a,mid,foot,d]);
    polygon(g,'#130f1e99',[a,b,[b[0]-1,b[1]+8],[a[0],a[1]+5]]);
    for(let j=0;j<9;j++){
      const u=rng(),x=a[0]+u*(b[0]-a[0]),y=a[1]+u*(b[1]-a[1]);
      polygon(g,j%2?'#150f218c':'#ffa27342',[[x,y+3],[x+rng()*4,y+5],[x+1,y+14+rng()*12]]);
    }
    outline(g,[d,foot,c],'#ff7636',1.4,false);
    outline(g,[a,d],'#140f1e',1.2,false);
    wash(g,...foot,38,19,'#ff48136b');
  }
}
