import {swordDomainEffect} from './sword-domain.js';

export const fiveElements=[{id:'moc',name:'Mộc',color:'#87f4b7',effect:'Hồi 1,5% Máu tối đa mỗi giây trong 10 giây'},
  {id:'hoa',name:'Hỏa',color:'#ff754e',effect:'Đốt thêm tổng cộng 12% sát thương đòn kích hoạt trong 5 giây'},
  {id:'tho',name:'Thổ',color:'#e8a15a',effect:'Hộ thể bằng 10% Máu tối đa trong 5 giây'},
  {id:'kim',name:'Kim',color:'#fff1be',effect:'Xuyên thêm 10% Phòng ngự từ đòn kích hoạt, trong 10 giây'},
  {id:'thuy',name:'Thủy',color:'#68c8ff',effect:'Hồi thêm 5 Chân khí mỗi giây trong 10 giây'}];

export const convergence=Object.freeze({
  radius:swordDomainEffect.radius, windupMs:680, lifeMs:1680,
  stepMs:1500, stunMs:2000, cooldownMs:30_000, damage:3,
  heal:.015, healMs:10_000, burn:.12, burnMs:5_000, shield:.10, shieldMs:5_000,
  pierce:.10, pierceMs:10_000, qi:5, qiMs:10_000
});
export const hasFiveElements=profile=>Boolean(profile?.awakened &&
  fiveElements.every(({id})=>profile.rootIds.includes(id)));

export const hasAwakenedConvergence=profile=>profile?.convergenceAwakened === true && hasFiveElements(profile);
