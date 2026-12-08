import {canvas, detailLine, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';

// All sprites share a foot origin. The same silhouette can cast a shadow and
// be sorted against a character without baking either into the ground tiles.
const tileWidth=198, tileHeight=178, footX=96, footY=166;

function pedestal(g,y,r,thickness) {
  const corners=[[-r,y],[-r*.58,y-4],[r*.54,y-4],[r,y],[r*.58,y+5],[-r*.58,y+5]];
  const shades=['#82948a','#97aa97','#6c847b','#405e61','#657e78','#82958a'];
  for(let i=0;i<corners.length;i++) {
    const [x1,y1]=corners[i], [x2,y2]=corners[(i+1)%corners.length];
    polygon(g,shades[i],[[x1,y1],[x2,y2],[x2,y2+thickness],[x1,y1+thickness]]);
  }
  polygon(g,'#bdc5ab',corners);
  detailLine(g,-r,y,-r*.58,y-4,'#d8d8b8');
  detailLine(g,-r*.58,y+5,r*.58,y+5,'#91a494');
}

function petal(g,x,y,dx,dy,halfWidth,light,fold) {
  const mx=x+dx*.50, my=y+dy*.42;
  const left=[mx-halfWidth,my-2], right=[mx+halfWidth,my+1];
  const tip=[x+dx,y+dy], ridge=[mx-1,my];
  polygon(g,light,[[x,y],left,tip,ridge]);
  polygon(g,fold,[[x,y],ridge,tip,right]);
  detailLine(g,...left,...tip,'#e1d8af');
}

function lantern(g) {
  pedestal(g,-6,24,5);
  pedestal(g,-11,22,4);
  pedestal(g,-15,17,3);
  // Carved jade column, with the chisel cuts on the face in shadow.
  polygon(g,'#5d7771',[[-12,-13],[-10,-23],[-12,-38],[12,-38],[10,-23],[12,-13],[6,-10],[-6,-10]]);
  polygon(g,'#91a794',[[-12,-14],[-10,-25],[-12,-38],[-5,-37],[-5,-12]]);
  polygon(g,'#405d5c',[[5,-12],[6,-37],[12,-38],[10,-23],[12,-14]]);
  polygon(g,'#395e60',[[-3,-30],[0,-33],[3,-30],[0,-26]]);
  pixel(g,-1,-30,2,2,'#bfa979');
  pedestal(g,-40,15,3);
  pedestal(g,-44,19,2);
  for(const side of [-1,1]) petal(g,side*2,-44,side*11,-24,5,'#92aa9e','#607e7e');
  petal(g,0,-45,2,-27,5,'#a9bab0','#6d8b84');

  const glow=g.createRadialGradient(0,-64,2,0,-62,27);
  glow.addColorStop(0,'#fff1a7a8');
  glow.addColorStop(.4,'#ffc78064');
  glow.addColorStop(1,'#f7bb7100');
  ellipse(g,glow,0,-62,27,27);
  polygon(g,'#e5a35e',[[-5,-54],[-6,-60],[-3,-64],[-3,-68],[1,-71],[3,-77],[5,-70],[4,-65],[7,-61],[6,-56],[2,-52]]);
  polygon(g,'#fff3b9',[[-3,-55],[-3,-60],[0,-63],[2,-69],[3,-63],[4,-59],[2,-55]]);
  for(const side of [-1,1]) {
    petal(g,0,-42,side*24,-16,6,side===-1?'#bec8ad':'#a5b8a2','#69877e');
    petal(g,side*2,-42,side*12,-17,6,'#b2be9e','#708b7f');
  }
  petal(g,0,-41,-1,-16,6,'#c6c9a8','#8b9e88');
  detailLine(g,-13,-9,-7,-8,'#b7b98c');
  pixel(g,-14,-8,5,1,'#73876c');
}

function bamboo(g,x,y,height,lean,random,back) {
  const stem=t=>x+lean*(.24*t+.76*t*t);
  const joints=6;
  for(let j=1;j<=joints;j++) {
    const t=j/joints, prev=(j-1)/joints;
    const bx=stem(t), by=y-t*height;
    detailLine(g,stem(prev),y-prev*height,bx,by,back?'#54766b':'#315c52',back?2:3);
    detailLine(g,stem(prev),y-prev*height-1,bx,by,back?'#96a783':'#93a477');
    pixel(g,bx-1,by+1,back?3:4,1,'#385c50');
    if(j<3) continue;
    const side=(j%2===0?-1:1)*(lean<0?-1:1);
    const length=(13+random()*14)*(1.10-t*.31);
    const tipX=bx+side*length, tipY=by-(4+random()*8);
    detailLine(g,bx,by,tipX,tipY,'#577a5f');
    for(let leaf=0;leaf<6;leaf++) {
      const tLeaf=(leaf+1)/6;
      const sx=bx+(tipX-bx)*tLeaf, sy=by+(tipY-by)*tLeaf;
      const dx=side*(5+random()*11), dy=leaf%2 ? 5+random()*10 : -6-random()*5;
      const light=leaf%3===0?'#a7b886':back?'#82a187':'#69946e';
      const dark=back?'#6c9281':'#416e5d';
      polygon(g,dark,[[sx,sy],[sx+dx*.39,sy+dy*.24-1.5],[sx+dx,sy+dy],[sx+dx*.4,sy+dy*.42+2]]);
      detailLine(g,sx,sy,sx+dx*.64,sy+dy*.56,light);
    }
  }
}

// Angular limestone, with broken strata following the faces of the stone.
function crag(g,x,y,width,height,seed) {
  const random=randomFrom(seed);
  g.save();
  g.translate(x,y);
  g.scale(width,height);
  const silhouette=[[-.5,-.08],[-.47,-.33],[-.32,-.41],[-.28,-.69],[-.18,-.76],[-.11,-.94],[.06,-1],
    [.19,-.94],[.17,-.79],[.30,-.73],[.27,-.57],[.42,-.45],[.36,-.28],[.50,-.17],[.46,-.05],[.19,.01],[-.17,.04]];
  polygon(g,'#547370',silhouette);
  polygon(g,'#82958a',[...silhouette.slice(0,8),[.08,-.78],[-.13,-.70],[-.06,-.61],[-.24,-.43],[-.13,-.33],[-.34,-.15],[-.36,-.05],[-.5,-.08]]);
  polygon(g,'#aeb5a0',[[.06,-1],[.19,-.94],[.11,-.90],[-.02,-.92],[-.11,-.80],[-.18,-.76],[-.11,-.94]]);
  polygon(g,'#405e63',[[.19,-.94],[.17,-.79],[.30,-.73],[.27,-.57],[.42,-.45],[.35,-.31],[.17,-.39],[.25,-.53],[.10,-.6],[.21,-.71],[.09,-.78]]);
  polygon(g,'#73897f',[[-.23,-.43],[.02,-.47],[.21,-.55],[.25,-.53],[.17,-.41],[-.10,-.35],[-.16,-.32]]);
  g.restore();
  g.save();
  g.translate(x,y);
  g.beginPath();
  for(const [u,v] of silhouette) g.lineTo(u*width,v*height);
  g.closePath();
  g.clip();
  for(let i=0;i<55;i++) {
    const u=(random()-.5)*width, v=-random()*height, len=2+random()*width*.17;
    detailLine(g,u,v,u+len,v-len*(.12+random()*.33),i%3===0?'#c3c0a167':'#35565455');
  }
  for(let i=0;i<26;i++) {
    const u=(random()-.5)*width, v=-height*(.04+random()*.14);
    pixel(g,u,v,3+random()*6,2,i%3?'#779071':'#9da87d');
  }
  g.restore();
}

function planting(g,seed,withBamboo=true) {
  const random=randomFrom(seed);
  const height=65+random()*18;
  for(let i=0;i<(withBamboo?7:0);i++) {
    const x=(i-3)*10+random()*6, y=-3-random()*8;
    bamboo(g,x,y,height*(.67+random()*.48),x*.76+(random()-.5)*17,random,i<4);
  }
  crag(g,-17,-3,42,45+random()*12,seed+5);
  crag(g,11,-5,27,39,seed+28);
  crag(g,-31,0,21,16,seed+9);
  crag(g,24,0,32,20,seed+35);
  for(let i=0;i<44;i++) {
    const x=(random()-.5)*84, y=random()*7-Math.abs(x)*.07;
    const dx=(random()-.5)*12, h=3+random()*9;
    polygon(g,i%3?'#59795e':'#97a977',[[x-1,y],[x+dx,y-h],[x+2,y-1]]);
  }
}

function limb(g,joints) {
  const left=[],right=[],ridge=[];
  for(let i=0;i<joints.length;i++) {
    const [x,y,r]=joints[i], a=joints[Math.max(0,i-1)], b=joints[Math.min(i+1,joints.length-1)];
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const nx=(b[1]-a[1])/length, ny=(a[0]-b[0])/length;
    left.push([x+nx*r,y+ny*r]);
    right.push([x-nx*r,y-ny*r]);
    ridge.push([x+nx*r*.42,y+ny*r*.42]);
  }
  polygon(g,'#503f43',[...left,...right.reverse()]);
  polygon(g,'#886c59',[...left,...ridge.reverse()]);
  for(let i=1;i<left.length;i++) {
    if(joints[i-1][2]>2) detailLine(g,...left[i-1],...left[i],'#bc9a77');
  }
}

function floweringPlum(g,seed,sparse) {
  const random=randomFrom(seed);
  const sprays=[];
  const branches=[
    [[-5,1,10],[-11,-14,9],[-10,-28,8],[2,-42,7],[10,-53,5],[12,-66,4],[27,-79,3],[44,-82,2],[61,-90,1]],
    [[-7,-28,7],[-20,-39,5],[-21,-53,4],[-36,-61,3],[-48,-62,2],[-61,-74,1]],
    [[-21,-48,3],[-18,-65,2],[-22,-78,1],[-33,-90,.6]],
    [[7,-50,4],[24,-51,3],[38,-59,2.7],[52,-64,1.7],[68,-61,.8]],
    [[12,-67,3.7],[8,-81,3],[13,-90,2.5],[12,-101,1.8],[21,-114,1]],
    [[29,-79,2.8],[38,-92,1.9],[45,-103,1.4],[57,-108,.7]],
    [[-20,-40,4],[-33,-43,3],[-45,-48,1.7],[-56,-45,1]],
  ];
  if(sparse) g.transform(.89,0,-.1,.91,0,0);
  for(const joints of branches) {
    limb(g,joints);
    for(let i=1;i<joints.length;i++) {
      const [x,y,r]=joints[i];
      if(r>3.2) continue;
      const side=x>0?1:-1;
      const bx=x+side*(4+random()*8), by=y-4-random()*9;
      const tx=bx+side*(3+random()*9), ty=by+random()*8-9;
      detailLine(g,x,y,bx,by,'#634e4a',1.5);
      detailLine(g,bx,by,tx,ty,'#715650');
      detailLine(g,bx,by,bx-side*2,by-6,'#745650');
      if(r<2.9) {
        sprays.push([bx,by,5+random()*3]);
        sprays.push([tx,ty,3+random()*4]);
      }
    }
  }
  // Exposed root and weathered grain curl around the crook in the lower trunk.
  limb(g,[[-9,-13,6],[-15,-6,4],[-23,-2,2],[-32,0,.5]]);
  limb(g,[[-8,-6,6],[-1,-1,3],[10,0,2],[21,2,.4]]);
  for(const [x,y,u,v] of [[-9,-8,-12,-20],[-12,-20,-9,-28],[-8,-29,-1,-37],
    [-3,-41,2,-47],[-15,-36,-19,-42],[6,-54,10,-62]]) detailLine(g,x,y,u,v,'#b29374');
  ellipse(g,'#342f35',-9,-23,2.4,3.7);
  crag(g,-22,2,22,12,seed);
  for(const [x,y,size] of sprays) {
    const n=sparse?12:18;
    for(let i=0;i<n;i++) {
      const theta=random()*Math.PI*2, dist=Math.sqrt(random())*size;
      const px=x+Math.cos(theta)*dist, py=y+Math.sin(theta)*dist*.63;
      const value=(py-y)/size+random()*.77;
      const shade=value>.58?'#9e6065':value>.24?'#ce827e':value>-.07?'#eaa296':'#f3c1ac';
      pixel(g,px,py,2+random()*3,1+random()*3,shade);
      if(i%6===0) {
        pixel(g,px,py-1,2,2,'#ffdbc3');
        pixel(g,px+2,py,1,1,'#f8c189');
      }
    }
  }
  for(let i=0;i<30;i++) {
    const x=(random()-.39)*74,y=random()*9-Math.abs(x)*.08;
    pixel(g,x,y,2,1,i%3?'#c88080':'#e5aa9f');
  }
}

function sprite(draw) {
  const art=canvas(tileWidth,tileHeight), g=art.getContext('2d');
  g.translate(footX,footY);
  draw(g);
  const shadow=canvas(tileWidth,tileHeight), s=shadow.getContext('2d');
  s.drawImage(art,0,0);
  s.globalCompositeOperation='source-in';
  s.fillStyle='#243e4e';
  s.fillRect(0,0,tileWidth,tileHeight);
  return {art,shadow};
}

export function createRetreatScenery() {
  const lamp=sprite(lantern);
  const gardens=[731,256,933].map(seed=>sprite(g=>planting(g,seed)));
  const rocks=sprite(g=>planting(g,574,false));
  const plum=sprite(g=>floweringPlum(g,358,false));
  const youngPlum=sprite(g=>floweringPlum(g,981,true));
  const objects=[
    [342,308,1.58,plum], [968,267,1.05,gardens[1]],
    [192,488,.98,rocks], [1075,494,1.2,gardens[0]],
    [312,695,1.13,gardens[1]], [939,718,1.22,youngPlum],
    [523,132,.85,rocks], [793,142,.93,gardens[2]],
    [355,873,.98,rocks], [920,896,.82,rocks],
    [421,233,.95,lamp], [859,233,.95,lamp], [427,681,1.02,lamp], [853,681,1.02,lamp]
  ].sort((a,b)=>a[1]-b[1]);
  function visible(x,y,scale,b) {
    return x+192*scale>b.x && x-98*scale<b.x+b.width && y+64*scale>b.y && y-166*scale<b.y+b.height;
  }
  function drawGround(g,bounds) {
    g.save();
    for(const [x,y,scale,s] of objects) {
      if(!visible(x,y,scale,bounds)) continue;
      g.save();
      g.translate(x,y);
      g.scale(scale,scale);
      ellipse(g,'#293e4636',2,2,s===lamp?24:43,s===lamp?8:10);
      g.transform(1,0,-.62,-.29,0,0);
      g.globalAlpha=.26;
      g.drawImage(s.shadow,-footX,-footY);
      g.restore();
    }
    g.restore();
  }
  function drawObjects(g,bounds,time,minY=-Infinity,maxY=Infinity) {
    for(const [x,y,scale,s] of objects) {
      if(y<minY || y>=maxY || !visible(x,y,scale,bounds)) continue;
      g.drawImage(s.art,Math.round(x-footX*scale),Math.round(y-footY*scale),tileWidth*scale,tileHeight*scale);
      if(s===plum || s===youngPlum) {
        const breeze=s===plum?1:-1;
        g.save();
        for(let i=0;i<5;i++) {
          const age=(time*(.10+i*.009)+i*.219+.07)%1;
          const sway=age*Math.PI*3+i*1.7;
          const dx=(i*29%80)-32 + breeze*(age*(23+i*3)+Math.sin(sway)*4);
          const dy=-88+i*5+age*(68+i*2);
          const flutter=Math.cos(sway*1.65);
          g.globalAlpha=Math.sin(Math.PI*age)**.7*.90;
          pixel(g,x+dx*scale,y+dy*scale,1+2*Math.abs(flutter)*scale,scale,
            flutter>0?'#f6b0a1':'#bc7880');
        }
        g.restore();
      }
      if(s!==lamp) continue;
      g.save();
      for(let i=0;i<3;i++) {
        const age=(time*.34+i/3+x*.013)%1;
        g.globalAlpha=Math.sin(age*Math.PI)*.76;
        pixel(g,x+(Math.sin(age*5+i+x)*3+age*4)*scale,y-(72+age*17)*scale,1.6,2,'#fff1bd');
      }
      g.restore();
    }
  }
  return {drawGround,drawObjects};
}
