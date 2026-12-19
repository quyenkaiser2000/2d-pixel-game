// Local coordinates: nose along +x, paired limbs along y, height along z.
// Each model owns its proportions, pose cycle, silhouette and material ramp.
export const models={
 tiger:[
  {name:'Bạch Hổ',period:.48,seat:50,coat:['182440','425884','87b2db','dbf4ff','ffffff','ffc565','59edff'],pose:whiteTiger},
  {name:'Tu La Ma Hổ',period:.36,seat:46,coat:['210f28','481431','8e2540','e44233','ff9571','ffba39','fff0a0'],pose:asura}],
 deer:[
  {name:'Thần Lộc',period:.43,seat:52,coat:['14313a','226155','5d9870','aece87','fff6c9','ffcd63','66ffe3'],pose:forest},
  {name:'Nguyệt Lộc',period:.58,seat:55,coat:['23153d','503075','8663bd','cfaff7','fff1ff','f8d58c','66faff'],pose:moon}],
 crane:[
  {name:'Tiên Hạc',period:1.32,seat:48,coat:['321d3c','883a4c','d68b66','ffe7b5','fffdf5','ffbf42','fc5340'],pose:celestial},
  {name:'Phong Hạc',period:.59,seat:45,coat:['142746','20537e','279697','79e8d6','dffffb','f9dc88','56edff'],pose:wind}],
 kun:[
  {name:'Côn Bằng',period:.82,seat:78,coat:['0e224f','175395','179fc5','6fe8ea','e9ffff','ffbf52','bffff9'],pose:peng},
  {name:'Huyền Côn',period:1.31,seat:74,coat:['190f37','30245e','6645ac','ad87eb','dfdcff','ffdf91','67eaff'],pose:abyss}]
};
const {sin,cos,PI}=Math;
const sides=[-1,1];
function legs(m,span,hip,radius,lag,reach,hoof) {
 const {ball,rod,t,run,bob}=m;
 for(const end of sides) for(const side of sides){
  const phase=t+(end<0?lag:0)+side*.56;
  const step=cos(phase)*reach*run;
  const h=Math.max(0,sin(phase))*run;
  const x=end*span,y=side*hip;
  const root=[x,y,bob+27], knee=[x+step*.47-end*(5-h*6),y,16+h*8],foot=[x+step,y,end*y*.04+3+h*14];
  ball(...root,radius*1.5,radius,10,2);
  rod(root,knee,radius,radius*.64,3);
  rod(knee,foot,radius*.68,radius*.38,2);
  ball(foot[0],y,foot[2]+3,radius*.63,radius*.6,2,5);
  ball(foot[0]+1.5,y,foot[2],hoof?3:6,hoof?2.6:4,3,hoof?0:4);
 }
}
function muzzle(m,x,z,r,ears) {
 const {ball,rod,t}=m;
 ball(x,0,z,r,r,r,3);
 for(const s of sides){
  rod([x-3,s*r*.64,z+5],[x-ears,s*r,z+r+ears*.5],4,1,1);
  ball(x+r*.7,s*r*.56,z+1,2.6,2.5,2,0);
  ball(x+r*.8,s*r*.63,z+1,1.4,1.3,1.2,6);
  rod([x+r*.9,s*2,z+5],[x+r*.45,s*r*.95,z+6],1.9,.7,1);
  ball(x+r*.9,s*3,z-4,5,4,4,4);
 }
 ball(x+r+3,0,z-2,2,3,2,0);
 ball(x+2,0,z+r,2,3,2+sin(t)*.4,5);
}
function stripes(m,z,n) {
 for(const s of sides) for(let i=0;i<n;i++) {
  const x=i*8-24;
  m.rod([x,s*9,z+9],[x+5,s*14,z-4],2.8,.4,0);
 }
}
function whiteTiger(m) {
 const {ball,rod,t,bob:b,run,stream,fan}=m;
 legs(m,23,10,7,PI,17,false);
 ball(-2,0,35+b,36,14,14,3);
 stripes(m,35+b,7);
 ball(25,0,40+b,16,16,16,4);
 for(const s of sides){
  fan([16,s*8,44+b],[-35,s*56,70+b+sin(t)*18],7,4,3);
  for(let i=0;i<5;i++) rod([31,s*10,45+b-i*3],[17-i,s*19,53+b-i*6],5,.4,i%2?3:4);
  rod([42,s*5,39+b],[45,s*5,30+b],2,.3,4);
 }
 muzzle(m,35,45+b+run*cos(t)*2,12,4);
 stream([-29,0,35+b],50,13,5,3,0);
}
function asura(m) {
 const {ball,rod,stream,bob:b,t}=m;
 legs(m,25,11,8,2.5,21,false);
 ball(-1,0,30+b,38,15,13,2);
 stripes(m,30+b,8);
 ball(26,0,35+b,19,17,17,1);
 for(const s of sides){
  for(let i=0;i<6;i++) {
   rod([26,s*11,29+b+i*3],[3-i*3,s*(19+i),33+b+i*5+sin(t+i)*4],5,0,i%2?3:5);
  }
  rod([37,s*7,47+b],[26,s*15,68+b],4,0,5);
  stream([-27,s*4,33+b],55,19,6,3,s*1.3);
 }
 muzzle(m,39,39+b,13,8);
 for(let i=0;i<4;i++) ball(31,0,51+b+i*2,3-i*.6,2,2,6);
}
function hart(m,span,y,z) {
 const {ball,rod,bob:b}=m;
 ball(-2,0,z-26+b,span+10,11,11,3);
 rod([span,0,z-26+b],[span+9,0,z+b],10,6,3);
 rod([span+7,0,z-22+b],[span+12,0,z+b],5,3,4);
 muzzle(m,span+11,z+b,7,10);
 for(const s of sides) {
  for(let j=0;j<6;j++) ball(j*4-span,s*10,z-25+b+(j%2)*3,1.5,1.6,1.5,4);
  rod([span+6,s*6,z-11+b],[span+7,s*9,z-19+b],1,1,5);
  ball(span+7,s*9,z-20+b,2,2,3,6);
 }
}
function forest(m) {
 const {rod,ball,bob:b,stream}=m;
 legs(m,18,7,4,PI,15,true);
 hart(m,18,7,66);
 for(const s of sides){
  let p=[26,s*3,70+b];
  for(let i=1;i<=5;i++){
   const tip=[27-i*4,s*(5+i*4),70+b+i*5];
   rod(p,tip,2.3,.9,5);
   rod(tip,[tip[0]+4,s*(8+i*4),tip[2]+7],1.4,0,5);
   ball(tip[0]-1,tip[1],tip[2]+3,3,2,2,6);
   p=tip;
  }
  stream([-20,4*s,43+b],33,13,5,2,s);
 }
}
function moon(m) {
 const {rod,ball,t,bob:b,stream}=m;
 legs(m,21,7,3.8,2.8,19,true);
 hart(m,21,7,69);
 for(const s of sides) {
  let p=[30,s*4,73+b];
  for(let i=1;i<=11;i++){
   const angle=i*.255;
   const tip=[30-14*sin(angle),s*(6+11*sin(angle)),87+b-14*cos(angle)];
   rod(p,tip,3.5-i*.27,3.3-i*.28,4);
   p=tip;
  }
  for(let i=0;i<3;i++) stream([-20,s*(4+i*3),42+b],40+6*i,17-i*8,3,3,s+i);
 }
 ball(29,0,88+b+sin(t)*2,4,4,4,6);
}
function bird(m,length,neck,sweep) {
 const {rod,ball,bob:b,t,run}=m;
 ball(0,0,37+b,length,11,11,4);
 rod([length-5,0,37+b],[length+8,0,48+b],8,4,3);
 rod([length+8,0,48+b],[neck,0,66+b+cos(t)*2],4,4,4);
 ball(neck,0,66+b+cos(t)*2,8,6,6,4);
 ball(neck-2,0,71+b+cos(t)*2,5,4,2,6);
 rod([neck+6,0,66+b+cos(t)*2],[neck+26,0,63+b+cos(t)*2],2.7,0,5);
 for(const s of sides){
  ball(neck+3,s*5,67+b+cos(t)*2,1.6,1.6,1.5,0);
  const knee=[-6-12*run,s*4,16+b],foot=[-3-sweep*run,s*5,2+b*run+run*13];
  rod([-3,s*4,32+b],knee,1.8,1.3,1);
  rod(knee,foot,1.3,1,5);
  rod(foot,[foot[0]+6,s*5,foot[2]-1],1.3,.3,1);
 }
}
function celestial(m) {
 const {bob:b,t,run,fan,stream}=m;
 bird(m,23,29,39);
 for(const s of sides){
  fan([5,s*8,37+b],[-33,s*(23+40*run),46+b+run*38*sin(t)+5*cos(t)],10,4,5);
  stream([-15,s*6,37+b],56,9,4,4,s);
  stream([-17,s*3,37+b],68,6,2,5,s*2);
 }
}
function wind(m) {
 const {bob:b,t,run,fan,stream,rod}=m;
 bird(m,28,42,48);
 for(const s of sides){
  fan([8,s*9,38+b],[-49,s*(25+32*run),44+b+run*30*sin(t)+6*cos(t)],7,2,4);
  rod([44,0,68+b+cos(t)*2],[22,s*4,78+b],3,0,2);
  for(let i=0;i<3;i++) stream([-19,s*(2+i*2),36+b],42+12*i,4+i*4,3,2+i,s+i);
 }
}
function leviathan(m,width,length,depth) {
 const {ball,rod,bob:b,t}=m;
 const z=55+b;
 ball(2,0,z,length,width,depth,2);
 ball(21,0,z-8,length*.67,width*.93,depth*.68,4);
 ball(23,0,z+5,length*.69,width,depth*.73,3);
 for(const s of sides){
  ball(34,s*width*.85,z+4,5,4,4,0);
  ball(35,s*width*.95,z+5,2,2,2,6);
  for(let j=0;j<5;j++) rod([j*7-21,s*width,z+6],[j*7-29,s*width,z-5],2,.3,5);
 }
 let last=[-22,0,z];
 for(let i=1;i<=9;i++){
  const next=[-22-i*6,8*sin(t-i*.5),z+13*cos(t-i*.44)];
  rod(last,next,15-i,14-i,2);
  last=next;
 }
 for(const s of sides) rod(last,[-96,s*23,last[2]+10],8,0,3);
}
function peng(m) {
 const {fan,rod,bob:b,t}=m;
 leviathan(m,20,40,22);
 for(const s of sides){
  fan([9,s*14,54+b],[-42,s*68,67+b+26*sin(t)],9,3,5);
  rod([28,s*8,70+b],[12,s*19,90+b],5,0,5);
 }
}
function abyss(m) {
 const {stream,ball,rod,t,bob:b}=m;
 leviathan(m,24,44,19);
 for(let i=0;i<6;i++) rod([-15-i*5,0,70+b-i],[-25-i*6,0,94+b-i*4],6,0,3);
 for(const s of sides){
  for(let i=0;i<4;i++) stream([14,s*(21+i*3),54+b],56+i*9,-12+i*7,6-i,2+i,s+i);
  rod([18,s*16,68+b],[36,s*11,74+b],4,2,5);
  ball(37,s*11,76+b+sin(t)*2,4,4,5,6);
 }
}
