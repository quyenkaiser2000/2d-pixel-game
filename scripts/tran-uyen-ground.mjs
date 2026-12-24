// Địa hình Trấn Uyên tính sẵn cho máy chủ. Dựng đảo mất khoảng một giây và chặn
// mọi người chơi đang online, nên máy chủ chỉ đọc file này.
// Sau khi sửa layout.js, rifts.js hoặc fringes.js trong src/maps/tran-uyen, chạy lại:
//   node scripts/tran-uyen-ground.mjs
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createIsland,walkSurvey} from '../src/maps/tran-uyen/layout.js';
import {useGround} from '../src/maps/tran-uyen/event.js';

export const groundFile=new URL('./data/tran-uyen-ground.bin.gz',import.meta.url);

// Bốn byte độ dài, rồi JSON (cầu, cây, đá), rồi một bit cho mỗi ô đất đi được.
export function packSurvey({bits,...objects}){
  const text=Buffer.from(JSON.stringify(objects)),size=Buffer.alloc(4);
  size.writeUInt32LE(text.length);
  return Buffer.concat([size,text,bits]);
}
export function readSurvey(file=groundFile){
  const data=gunzipSync(readFileSync(file)),end=4+data.readUInt32LE(0);
  return {...JSON.parse(data.toString('utf8',4,end)),bits:new Uint8Array(data.subarray(end))};
}
// Thiếu hoặc hỏng file thì đảo vẫn được dựng ở lượt vào đầu tiên như trước.
export function loadGround(){
  try{useGround(walkSurvey(readSurvey()));}
  catch(error){console.warn('Không đọc được địa hình Trấn Uyên tính sẵn:',error.message);}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const data=gzipSync(packSurvey(createIsland().survey()),{level:9});
  writeFileSync(groundFile,data);
  console.log(`Đã ghi ${Math.round(data.length/1024)} KB vào ${fileURLToPath(groundFile)}`);
}
