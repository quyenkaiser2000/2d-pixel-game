// Luật PvP dùng chung cho server và client.
export const safeMaps = new Set(['tong-mon']);           // vùng an toàn: không PK
export const respawnPoint = {map:'tong-mon', x:1700, y:1095};   // giữa quảng trường Tông Môn, trước tế đàn
export const respawnSeconds = 3;
export const dashDodgeSeconds = .225;                   // đang lướt (bằng thời gian lướt trong combat.js) thì né được đòn PK
