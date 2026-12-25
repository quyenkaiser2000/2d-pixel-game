import {arrivals} from '../npcs/people.js';
import {groundBranches} from '../characters/mount-stable.js';
import {craneFlockGuide} from '../characters/crane.js';
import {huntCamps} from './regional-hunts.js';
import {arrivalCourt} from './snow-expansion.js';
import {snowElite} from './snow-camp-layout.js';
import {tideExchange} from './harvest-sites.js';
import {kunArena} from './bac-minh/boss-rules.js';
import {spring} from './tieu-vu/layout.js';
import {pavilionAnchor} from './lien-vu/layout.js';

const residents={
  ferry:'Người giữ đập',fruit:'Người bán quả',fish:'Ngư dân',lotus:'Người bán sen',
  apprentice:'Học việc lò rèn',accountant:'Chưởng quầy',lantern:'Người bán đèn',porter:'Phu khuân vác'
};
const names={shrine:'Miếu đá',outpost:'Trạm gác',hall:'Võ quán',gateTop:'Cổng võ quán'};
const snowLabels={shrine:{left:true},outpost:{left:false,dy:-6},gate:{left:false}};

// Keep the symbol on the building and route to the nearest accessible frontage.
function approach(world,x,y) {
  if(world.canWalk(x,y)) return {x,y};
  for(let radius=4;radius<=128;radius+=4) {
    for(let i=0;i<32;i++) {
      const angle=i*Math.PI/16;
      const px=Math.round(x+radius*Math.sin(angle)),py=Math.round(y+radius*Math.cos(angle));
      if(world.canWalk(px,py)) return {x:px,y:py};
    }
  }
}

export function mapMarkers(id,world) {
  if(world.minimapMarkers) return world.minimapMarkers;
  const pins=[];
  function add({x,y,name},kind='site',layout={}) {
    if(!name) return;
    pins.push({x,y,name,kind,target:approach(world,x,y),...layout});
  }
  const entry=arrivals[id];
  if(entry) add({name:entry.role,x:world.spawn[0]+entry.dx,y:world.spawn[1]+entry.dy},'npc',{left:true});
  for(const item of world.objects??[]) {
    if(item.kind==='person') {
      const dy={accountant:25,apprentice:9,porter:5}[item.sprite]??0;
      add({...item,name:residents[item.sprite]},'npc',{left:item.x<world.spawn[0],dy});
    }
    else if(item.type in names || ['gate','tower','area'].includes(item.type)) {
      if(id==='vong-trieu' && item.kind==='bell' && !world.overviewRevision()) continue;
      const layout=id==='vong-trieu'?{left:item.x<world.spawn[0],dy:item.kind==='beacon'?90:0}
        :id==='rung-tuyet'?snowLabels[item.type]:{};
      add({x:item.x,y:item.y,name:item.name??names[item.type]},'site',layout);
    }
  }
  if(id==='vong-trieu') add(tideExchange,'site',{left:false,dy:-20});
  if(id==='khe-truc') add(craneFlockGuide);
  for(const branch of groundBranches) if(branch.map===id) add(branch.flockGuide);
  if(id==='tieu-vu') add({...spring,name:'Tâm Linh Trì'});
  if(id==='lien-vu') {
    add({x:pavilionAnchor[0],y:pavilionAnchor[1],name:'Bãi Vọng Liên'});
    add({x:1400,y:350,name:'Chân Thác Liên Vũ'});
    add({x:world.spawn[0],y:world.spawn[1],name:'Bến Liễu'});
  }
  if(id==='sa-mac') {
    const oasis=world.objects?.find(item=>item.id==='oasis');
    if(oasis) add({...oasis,name:'Thanh Tuyền'});
  }
  if(id==='bac-minh') {
    add({x:world.spawn[0],y:world.spawn[1],name:'Bến Đá Bắc Minh'});
    add({x:kunArena.left,y:(kunArena.top+kunArena.bottom)/2,name:'Vùng Côn Tổ'});
  }
  if(id==='rung-tuyet') {
    add(arrivalCourt,'site',{left:false,dy:12});
    // Fixed hunting grounds, independent of live scan dots and respawn times.
    // The wolf and lake share one label. Keep every pack even near a landmark.
    add({...world.wolfArena.home,name:'Tuyết Lang'},'elite',{siteName:'Hồ băng',left:false});
    for(const camp of huntCamps.get(id)) {
      if(camp.elite) {
        if(world.snowHunts?.elite!==false) add({...snowElite,name:camp.name},'elite',{siteName:snowElite.name,left:true});
      } else if(world.snowHunts?.regular!==false && (!camp.shared || world.snowHunts?.elite!==false)) {
        for(const [index,site] of camp.sites.entries()) add({...site,name:camp.name},'hunt',{
          siteName:site.name,left:site.x<500 || site.x>1900,
          dy:index===0 && camp.id==='tuyet-dinh-trung'?34:0
        });
      }
    }
    return pins;
  }
  if(id!=='dung-nham') {
    for(const camp of huntCamps.get(id)??[]) {
      const [[x,y]]=camp.points;
      if(!pins.some(p=>p.kind==='site' && Math.hypot(p.x-x,p.y-y)<90)) add({x,y,name:camp.name});
    }
  }
  return pins;
}
