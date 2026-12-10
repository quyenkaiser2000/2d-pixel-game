import {swordDomainEffect} from './sword-domain.js';

export const fiveElements=[{id:'moc',name:'Mộc',color:'#87f4b7',effect:'Hồi 1,5% Máu trong 3 giây'},
  {id:'hoa',name:'Hỏa',color:'#ff754e',effect:'Đốt thêm 12% sát thương trong 3 giây'},
  {id:'tho',name:'Thổ',color:'#e8a15a',effect:'Hộ thể bằng 4% Máu trong 4 giây'},
  {id:'kim',name:'Kim',color:'#fff1be',effect:'Đòn kích hoạt xuyên thêm 10% Phòng ngự'},
  {id:'thuy',name:'Thủy',color:'#68c8ff',effect:'Hồi 3% Chân khí'}];

export const convergence=Object.freeze({
  radius:swordDomainEffect.radius, windupMs:360, lifeMs:1200,
  stepMs:1500, stunMs:2000, damage:2,
  heal:.015, burn:.12, shield:.04, pierce:.10, qi:.03
});
export const hasFiveElements=profile=>Boolean(profile?.awakened &&
  fiveElements.every(({id})=>profile.rootIds.includes(id)));
