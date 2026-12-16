import {clamp,polygon} from '../../engine/pixels.js';
import {dab,groveSprite,rootFan,wood} from './grove-tree-art.js';

// Height is positive above the root. The long leader bends away from the
// cliff, the smaller return limbs keep their weight over the root flare.
// Each branch starts on a numbered joint, then passes the elbow to its tip.
const forms={
  pine:{
    breadth:246,height:158,aspect:.31,
    stem:[[0,0,11],[-3,14,8],[7,28,7],[19,38,6],[17,51,5.4],[10,64,4.5],
      [20,75,4],[39,82,3],[43,96,2.6],[39,108,2],[51,119,.8]],
    back:[[2,-7,40,-29,46,20],[4,38,58,59,56,23],[6,4,85,-17,88,19],[8,61,105,71,101,17]],
    front:[[3,39,39,58,42,26],[5,-4,66,-20,64,23],[7,54,78,76,78,25],[8,20,97,7,104,18]],
    crown:26,
    shades:['#10293a','#113944','#185054','#207164','#41917a','#72b490','#b3dec1','#e5f7c6']
  },
  jade:{
    breadth:180,height:147,aspect:.40,
    stem:[[0,0,9],[4,13,6],[-6,29,5],[-6,42,4.2],[5,57,3.7],[9,72,2.4],[3,87,2],[11,104,.8]],
    back:[[2,-25,34,-39,38,17],[3,15,51,34,55,18],[5,27,80,38,78,15]],
    front:[[2,12,34,34,32,21],[3,-18,54,-34,57,21],[4,19,68,27,72,16],[6,-9,90,-20,86,16]],
    crown:21,
    shades:['#102940','#123f51','#165365','#206c79','#338f90','#6bc3b6','#a8e6d3','#d9f4e6']
  },
  silver:{
    breadth:184,height:148,aspect:.53,
    stem:[[0,0,8],[5,16,5.4],[2,31,4.8],[-7,47,4.2],[-1,61,3],[16,72,2.6],[12,86,1.6],[19,101,.5]],
    back:[[2,21,43,40,59,17],[4,-19,77,-31,86,19],[5,33,87,46,83,17]],
    front:[[2,-17,43,-45,54,22],[3,-27,65,-49,71,16],[4,18,61,31,56,20],
      [5,4,79,-11,75,18],[6,-1,99,-15,101,13]],
    crown:23,
    shades:['#203351','#314d77','#4875a0','#6098c0','#89bde0','#a9daf2','#d2edff','#f4fdff']
  },
  fern:{
    breadth:162,height:120,aspect:.62,
    stem:[[0,0,7],[-2,11,5],[6,24,4],[8,42,3],[-2,55,2],[1,71,.8]],
    back:[[1,-16,24,-28,35,18],[3,23,52,37,61,15]],
    front:[[2,23,30,34,30,17],[3,-9,42,-30,52,22],[4,9,54,17,48,18]],
    crown:21,
    shades:['#26303c','#3a4642','#556855','#838852','#b2a950','#d9be65','#f7da84','#fff1bc']
  }
};
// The exposed trees reach out over the void. Sheltered pines grow
// vertically behind the eaves and above the western terrace.
forms.ridge={
  ...forms.pine,
  stem:[[0,0,12],[7,15,8],[1,29,7],[8,43,6],[27,52,5],[35,66,4.6],
    [30,79,4],[44,89,3],[56,93,2.6],[68,107,.7]],
  back:[[2,-13,42,-28,40,18],[4,52,62,69,59,24],[6,13,90,-9,93,20]],
  front:[[3,29,42,50,38,23],[5,14,67,-15,66,26],[7,63,83,79,79,23],[8,40,99,30,109,16]],
  crown:28
};
forms.spire={
  ...forms.pine,height:174,breadth:202,
  stem:[[0,0,11],[4,17,8],[18,32,7],[14,47,6],[3,57,5],[1,72,4.4],
    [14,83,3.6],[20,99,3.1],[16,114,2.5],[25,127,2],[22,139,.65]],
  back:[[2,-5,38,-32,41,22],[5,29,79,44,76,15],[7,0,113,-21,109,17]],
  front:[[3,38,48,53,48,25],[4,-16,64,-38,69,21],[6,-1,96,-20,94,19],
    [7,37,102,55,96,19],[8,25,118,36,122,15]],
  crown:20
};
const oldWood=['#122033','#2c2831','#483838','#684936','#9b7250','#dbb881'];
const paleWood=['#172339','#2d3040','#49414a','#6b6263','#a49280','#ddc697'];

function frostFlower(g,x,y,s,lit) {
  const petal=lit?'#fffeef':'#c7edff';
  dab(g,x-2*s,y-s,s*4,s*2,'#5e8dc6');
  dab(g,x-s,y-1.6*s,s*2,s*4,'#9fcfff');
  for(const [dx,dy] of [[-2,.4],[1,.6],[-1.3,-1.2],[.65,-.95],[-.45,1.55]]) {
    dab(g,x+dx*s,y+dy*s,s*1.45,s*1.4,petal);
  }
  dab(g,x-.5*s,y,1.6*s,1.3*s,'#d29954');
  dab(g,x-s,y+.5*s,1.3*s,s,'#ffeda2');
}

// Dark horizontal shelves with broken, upturned needle edges. In the
// flowering crowns the same light falls on separate rounded sprays.
function fan(g,kind,x,y,r,rear,rand) {
  const {aspect,shades}=forms[kind],h=r*aspect;
  const needle=kind==='pine'||kind==='jade';
  const tilt=(rand()-.5)*.49;
  const bank=[];
  for(let i=0;i<8;i++) {
    const t=(i%4)/3,u=t*1.55-.78+(rand()-.5)*.31;
    const v=(i<4?-.25:.36)+(rand()-.5)*.46-.45*u*u+tilt*u;
    const w=r*(.33+rand()*.18)*(1-.17*Math.abs(u));
    const depth=h*(.48+rand()*.37);
    const px=x+u*r,py=y+v*h;
    const light=(i<4?0:2)+(u<.3?1:0)+(rear?0:1);
    bank.push({px,py,w,depth,light});
    g.fillStyle=shades[0];
    g.beginPath();
    g.ellipse(px,py-.8,w,depth,0,0,Math.PI*2);
    g.fill();
  }
  for(const {px,py,w,depth,light} of bank) {
    for(let i=0;i<2;i++) {
      g.fillStyle=shades[light+i];
      g.beginPath();
      g.ellipse(px-.7*i,py+depth*.25*i,w*(.94-.18*i),depth*(.85-.24*i),0,0,Math.PI*2);
      g.fill();
    }
    for(let i=0;i<Math.ceil(w*2.8);i++) {
      const t=i*2.4,d=Math.sqrt(i/(w*2.8));
      const u=Math.cos(t)*d,v=Math.sin(t)*d;
      const a=px+w*u,b=py+depth*v;
      const shade=clamp(light+Math.floor(rand()*2.1+1.3*v-u*.7),1,6);
      const dir=u>0?1:-1;
      const len=1+rand()*(needle?2.4:1.4),start=a+(u>0?0:-len);
      dab(g,start,b-1,len+1,1.5,shades[shade-1]);
      dab(g,start+dir,b,len,1.5,shades[shade]);
      dab(g,start+dir*1.7,b+1,len*.75,1,shades[shade+1]);
      if(needle && v>.06 && i%3===1) {
        dab(g,a,b+.5,1,2,shades[shade]);
        dab(g,a+.5*dir,b+2,.5,1,shades[shade+1]);
      }
      if(kind==='silver' && i%7===2 && light>=2) frostFlower(g,a,b,rand()*.43+.61,light>3);
    }
  }
}

function paintTree(g,kind,form,side,rand) {
  const silver=kind==='silver';
  const bark=silver?paleWood:oldWood;
  const lean=(rand()-.5)*.19;
  const reach=.90+rand()*.16;
  const point=(x,y)=>[(x*reach+lean*y+(rand()-.5)*5)*side,y+(rand()-.5)*5];
  const stem=form.stem.map(([x,y,r])=>y?[...point(x,y),r]:[0,0,r]);
  const pads=[];
  function branches(limbs,rear) {
    const clusters=[];
    for(const [joint,ex,ey,tx,ty,r] of limbs) {
      const [x,y,radius]=stem[joint],[px,py]=stem[joint-1];
      const [u,v]=point(ex,ey),[a,b]=point(tx,ty+rand()*6-3);
      const dir=Math.sign(a-x),base=radius*(rear?.62:.79);
      const crook=[u+(a-u)*.59,v+(b-v)*.56-3*rand(),base*.36];
      wood(g,[[x+(px-x)*.39,y+(py-y)*.39,.4],[x+dir*base*.47,y,base],
        [x+(u-x)*.5,y+(v-y)*.26,base*.81],[u,v,base*.61],crook,[a,b,.35]],rear,bark);
      // Extend the leading shoots towards light. Stagger the forks so
      // the branch can be seen through a gap in the upper foliage.
      const fx=u+dir*(rand()-.5)*16,fy=v+8+rand()*9;
      const bx=a+dir*(4+rand()*6),by=b+(rand()-.51)*r*.86;
      wood(g,[[u,v,base*.53],[u-dir*2,v+(fy-v)*.45,base*.29],[fx,fy,.24]],rear,bark);
      wood(g,[crook,[a-dir*3,b+(by-b)*.41,.7],[bx,by,.24]],rear,bark);
      clusters.push({x:fx,y:fy,r:r*.51},{x:bx,y:by,r:r*.47},{x:a,y:b,r:r*(.81+rand()*.26)});
      if(silver && !rear) {
        // Fine flowering spur on the exposed side of the limb.
        const qx=u+dir*10,qy=v-4;
        wood(g,[[u,v,1.2],[u+dir*4,v-3,.7],[qx,qy,.25]],false,bark);
        frostFlower(g,qx,qy,.96,true);
        frostFlower(g,qx-dir*3,qy+1.5,.72,false);
      }
    }
    if(!rear) clusters.push({x:stem.at(-1)[0],y:stem.at(-1)[1],r:form.crown});
    clusters.sort((a,b)=>b.y-a.y);
    for(const {x,y,r} of clusters) fan(g,kind,x,y,r,rear,rand);
    pads.push(...clusters);
  }
  branches(form.back,true);
  wood(g,stem,false,bark);
  rootFan(g,stem,rand,bark);
  branches(form.front,false);
  return {pads,stem};
}

// The silhouettes on the rear ridges are only a few pixels wide.
// Project the same skeleton with two tones instead of baking full trees.
export function distantPine(g,rand) {
  const {stem,back,front,crown,shades}=rand()<.5?forms.ridge:forms.spire;
  function tuft(x,y,r) {
    for(let i=-1;i<=1;i++) {
      const u=x+i*r*.53,v=y+(rand()-.4)*r*.28;
      for(let k=0;k<2;k++) {
        g.fillStyle=shades[1+k*3];
        g.beginPath();
        g.ellipse(u,v+k*r*.18,r*.62,r*(.27-k*.07),0,0,Math.PI*2);
        g.fill();
      }
    }
  }
  g.strokeStyle='#172e3c';
  g.lineWidth=7;
  g.beginPath();
  for(const [x,y] of stem) g.lineTo(x,y);
  g.stroke();
  g.lineWidth=4;
  for(const [index,u,v,x,y,r] of [...back,...front]) {
    g.beginPath();
    g.moveTo(stem[index][0],stem[index][1]);
    g.lineTo(u,v);
    g.lineTo(x,y);
    g.stroke();
    tuft(x,y,r);
  }
  tuft(stem.at(-1)[0],stem.at(-1)[1],crown);
}

export function swordTreeSprite(tree) {
  const {kind,lean,size,widthScale}=tree;
  const form=forms[tree.form??kind];
  return groveSprite(tree,{breadth:form.breadth,height:form.height,aspect:form.aspect,
    widthScale,scale:size,paint:(g,rand)=>paintTree(g,kind,form,lean,rand)});
}
