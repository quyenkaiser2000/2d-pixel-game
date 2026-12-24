import {activeAudio,audioBus,duckMusic,unlockAudio,wantsEffects} from '../engine/audio.js';
import {soundBank,syncAt} from './sound-bank.js';

export {activeAudio};
export const unlockCombatAudio=()=>{ unlockAudio(); prepareSounds(); };

const several=(name,count)=>Array.from({length:count},(_,i)=>name+(i+1));
/* Tên tiếng trong code → mẫu đã thu. gain: to nhỏ. gap: khoảng nghỉ tối thiểu giữa hai lần (giây).
   hit: tiếng va chạm, đổi cao độ từng lần và chặn tiếng máu tụt lặp lại ngay sau. duck: ép nhạc xuống. */
const cue=(samples,gain=1,extra)=>Object.freeze({samples:[samples].flat(),gain,gap:.04,jitter:.03,...extra});
const hit=(samples,gain,extra)=>cue(samples,gain,{hit:true,gap:.055,jitter:.07,...extra});
export const cues=Object.freeze({
  'sword-swish':cue(several('vung',3),.62,{jitter:.08}),
  'sword-thrust':cue('dam-kiem',.7,{jitter:.06}),
  'sword-swing-heavy':cue('vung-nang',.85),
  'sword-hit':hit(several('chem',4),.86),
  'sword-heavy':hit(several('nang',3),1.05,{duck:.32}),
  'sword-critical':hit(several('chi-mang',2),1.12,{duck:.45,gap:.09}),
  hurt:hit(several('bi-dau',3),.95,{gap:.09}),
  'sword-guard':cue(several('do',3),.95,{gap:.08,jitter:.05}),
  'guard-break':hit('vo-ho-the',1.05,{duck:.4}),
  'sword-dodge':cue('ne',.75), 'sword-perfect':cue('ne-dep',.9), 'sword-dash':cue('luot',.7,{jitter:.06}),
  'knocked-out':hit('guc',1.1,{duck:.6}), 'knock-out':hit('ha-guc',1.15,{duck:.65}),

  'flying-sword':cue('phi-kiem',.8), 'flying-plant':hit(several('kiem-cam',3),.5,{gap:.045}), 'flying-blast':hit('phi-kiem-no',1.12,{duck:.5}),
  'sword-domain':cue('kiem-vuc',.95), 'domain-rain':cue('kiem-vuc-mua',.62), 'domain-blast':hit('kiem-vuc-no',1.2,{duck:.62}),
  'guard-raise':cue('ho-the',.85),
  'heaven-blade':cue('thien-kiem-tu',.85), 'heaven-blade-land':hit('thien-kiem-chem',1.2,{duck:.6}),
  'moon-sword':cue('luong-nghi',.85), 'moon-recall':hit('luong-nghi-ve',1),
  'heaven-sword':cue('liet-dia',.85), 'heaven-sword-hit':hit('liet-dia-no',1.2,{duck:.6}),
  'guardian-sword':cue('linh-kiem',.8),
  'sword-lunge':cue('pha-phong',.9),
  'sword-sweep':hit('hoanh-tao',1.05,{duck:.35}),
  'myriad-swords':cue('van-kiem',.95), 'sword-wave':hit('van-kiem-dot',.9,{gap:.12}), 'myriad-swords-hit':hit('van-kiem-no',1.25,{duck:.7}),
  'rift-charge':cue('cach-the-tu',.6,{held:true}), 'rift-slash':cue('cach-the',.95), 'rift-slash-hit':hit('cach-the-no',1.1,{duck:.45}),
  'star-vortex':cue('tinh-ha',.85), 'star-vortex-hit':hit('tinh-ha-no',1.15,{duck:.55}),
  'luu-tinh-kiem':cue('luu-tinh',.9), 'phong-loi-bo-kiem':cue('phong-loi',.95), 'kinh-hong-nhat-thuan':cue('kinh-hong',.95),
  'tam-tai-phi-kiem':cue('tam-tai',.85), 'truy-tinh-kiem':cue('truy-tinh',.85), 'thien-ha-dao-quyen':cue('thien-ha',.95),
  'ban-thach-kiem-the':cue('ban-thach',.95), 'thuy-kinh-hoi-phong':cue('thuy-kinh',.85), 'kim-cuong-tran-kiem':cue('kim-cuong',1),
  'kiem-quang-phan-hoa':cue('truy-tinh',.95), 'ban-menh-phi-kiem':cue('linh-kiem',.9), 'chu-thien-kiem-tran':cue('tinh-ha',.95),
  'kiem-cuong-bat-hoai':cue('ho-the',1), 'nhat-kiem-khai-thien':cue('thien-kiem-tu',1),
  convergence:hit('ngu-hanh',1.1,{duck:.5}),
  'bao-thanh-lien':cue('bao-thanh-lien',.85), 'bao-huyen-chung':cue('bao-huyen-chung',1.05,{duck:.4}), 'bao-xich-ho-lo':cue('bao-xich-ho-lo',.95),
  'bao-bang-kinh':cue('bao-bang-kinh',.85), 'bao-loi-an':hit('bao-loi-an',1.05,{duck:.45}), 'bao-nhat-nguyet':cue('bao-nhat-nguyet',.95),

  'mob-die':hit(several('quai-guc',2),.8,{gap:.09,jitter:.1}),
  'mob-growl':cue(['quai-gam1','quai-gam2'],.5,{gap:.55,jitter:.16}), 'mob-hiss':cue('quai-gam3',.45,{gap:.55,jitter:.16}),
  'mob-strike':cue('quai-danh',.5,{gap:.12,jitter:.1}),
  'boss-charge':cue('van-luc',.8,{gap:.4}), 'boss-swipe':hit('boss-vo',1,{gap:.12}), 'boss-slam':hit('dap-dat',1.2,{gap:.12,duck:.5}),
  'boss-fire':hit('boss-lua',1.05,{gap:.12,duck:.35}), 'boss-poison':hit('boss-doc',.9,{gap:.12}), 'boss-ice':hit('boss-bang',1.05,{gap:.12,duck:.35}),
  'boss-thunder':hit('boss-set',1.1,{gap:.12,duck:.45}), 'boss-water':hit('boss-nuoc',1.1,{gap:.12,duck:.4}),
  'boss-die':hit('boss-guc',1.25,{duck:.7}),
  'roar-tree':cue('gam-cay',1,{gap:4}), 'roar-ape':cue('gam-vuon',1,{gap:4}), 'roar-dragon':cue('gam-rong',1.1,{gap:4}),
  'roar-beast':cue('gam-thu',1,{gap:4}), 'roar-whale':cue('gam-ngu',1.1,{gap:4}),

  'rite-gather':cue('nghi-tu',.85), 'rite-bell':cue('nghi-chuong',1), 'rite-storm':cue('nghi-bao',1), ascend:cue('thang-cap',1,{duck:.5}),
  'lava-burst':cue('nham-no',.32,{gap:.2,jitter:.1}), 'lava-crackle':cue('nham-tach',.3,{gap:.1,jitter:.15}),

  loot:cue('nhat-do',.7,{gap:.12}), stones:cue('linh-thach',.6,{gap:.18}), 'loot-rare':cue('do-hiem',.9,{gap:.6}), reward:cue('nhan-thuong',.75,{gap:.3}),
  notice:cue('thong-bao',.7,{gap:.5}), 'forge-hammer':cue(several('dap-bua',2),.8,{gap:.12,jitter:.05}),
  'forge-success':cue('ren-duoc',.95), 'forge-failure':cue('ren-hong',.9), brew:cue('lo-dan',.85), 'brew-success':cue('dan-thanh',.95), 'brew-failure':cue('dan-hong',.9)
});
// Tiếng cũ của Thể Tu trong phần xem trước dùng chung mẫu mới.
const shared={fist:'sword-hit',elbow:'sword-hit','dragon-palm':'sword-heavy',horn:'boss-charge','rush-stop':'sword-dash',guard:'sword-guard',slam:'boss-slam',
  'dragon-launch':'sword-heavy','dragon-hit':'sword-heavy','field-start':'boss-charge','form-start':'guard-raise'};

const banks={}, lastPlayed=new Map(), holding=new Map();
let voices=0, lastHit=-Infinity, ear;
export const setEar=position=>{ ear=position; };
// Đã có tiếng va chạm trong khoảng này chưa, để máu tụt do chính cú đó không kêu thêm lần nữa.
export const heardHit=(seconds=.3)=>{ const audio=activeAudio(); return Boolean(audio && audio.currentTime-lastHit<seconds); };

export function loadBank(name) {
  const audio=activeAudio();
  const bank=banks[name] ??= {};
  if (!audio || bank.buffer || bank.loading || bank.retry>audio.currentTime) return;
  bank.loading=true;
  fetch(new URL(`../../assets/audio/${name}.mp3`,import.meta.url)).then(response=>{
    if (!response.ok) throw Error('Âm thanh '+response.status);
    return response.arrayBuffer();
  }).then(data=>audio.decodeAudioData(data)).then(buffer=>{
    // Mỗi trình duyệt chèn một khoảng lặng khác nhau ở đầu tệp MP3. Đo bằng tiếng tách rồi trừ đi.
    const data=buffer.getChannelData(0), end=Math.min(data.length,Math.floor(buffer.sampleRate*.21));
    let i=0;
    while (i<end && Math.abs(data[i])<.3) i++;
    bank.shift=i<end ? i/buffer.sampleRate-syncAt : 0;
    bank.buffer=buffer;
  }).catch(()=>{ bank.retry=audio.currentTime+30; }).finally(()=>{ bank.loading=false; });
}
export function prepareSounds() { if (wantsEffects()) loadBank('chieu'); }

/** at: {x,y} chỗ phát ra trong thế giới; không có thì nghe ngay tại chỗ. gain, rate: nhân thêm. */
export function playCombatCue(kind,at) {
  const entry=cues[kind] ?? cues[shared[kind]], audio=activeAudio();
  if (!entry || !audio || !wantsEffects()) return false;
  const now=audio.currentTime;
  if (now-(lastPlayed.get(entry) ?? -Infinity)<entry.gap) return false;
  let gain=entry.gain*(at?.gain ?? 1), pan=0;
  if (at && ear && Number.isFinite(at.x) && Number.isFinite(at.y)) {
    const dx=at.x-ear.x, distance=Math.hypot(dx,(at.y-ear.y)*1.25);
    if (distance>620) return false;
    gain*=(1-(Math.max(0,distance-90)/530))**1.6;
    pan=Math.max(-.7,Math.min(.7,dx/420));
  }
  if (gain<.02 || voices>=26 && gain<.7) return false;
  const name=entry.samples[Math.floor(Math.random()*entry.samples.length)];
  const set=soundBank.chieu[name] ? 'chieu' : 'quai', bank=banks[set];
  if (!bank?.buffer) { loadBank(set); return false; }
  const [start,length]=soundBank[set][name];
  const source=audio.createBufferSource(), volume=audio.createGain();
  source.buffer=bank.buffer;
  source.playbackRate.value=(at?.rate ?? 1)*(1+(Math.random()*2-1)*entry.jitter);
  volume.gain.value=gain;
  source.connect(volume);
  if (pan && audio.createStereoPanner) {
    const side=audio.createStereoPanner();
    side.pan.value=pan;
    volume.connect(side).connect(audioBus('effects'));
  } else volume.connect(audioBus('effects'));
  source.start(now,start+bank.shift,length+.02);
  voices++;
  source.onended=()=>{ voices--; source.disconnect(); volume.disconnect(); };
  lastPlayed.set(entry,now);
  if (entry.hit) lastHit=now;
  if (entry.held) holding.set(kind,{source,volume});
  if (entry.duck && gain>.35) duckMusic(entry.duck*Math.min(1,gain),Math.min(.9,length*.4));
  return true;
}

/** Tắt tiếng đang giữ (vận lực Cách Thế) ngay khi thả tay. */
export function endCombatCue(kind) {
  const held=holding.get(kind), audio=activeAudio();
  holding.delete(kind);
  if (!held || !audio) return;
  held.volume.gain.setTargetAtTime(0,audio.currentTime,.02);
  held.source.stop(audio.currentTime+.12);
}
