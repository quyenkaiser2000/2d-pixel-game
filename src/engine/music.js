/* Nhạc nền: mỗi bản đồ một bản, đánh boss và PK đổi sang nhạc chiến đấu rồi quay lại đúng chỗ đang nghe dở.
   Nhạc phát thẳng từ tệp nén, không giải mã cả bài vào bộ nhớ. */
import {activeAudio,audioBus,onAudioChange,wantsMusic} from './audio.js';

export const mapTracks=Object.freeze(['tong-mon','tieu-vu','lien-vu','vong-trieu','sa-mac','rung-tuyet','dung-nham','bac-minh','khe-truc',
  'tran-uyen','van-moc','xich-diem','thien-loi','dong-bang-mach']);
// Trấn Uyên vốn đã là nhạc trận thì PK giữ nguyên, không đổi bài.
const battleMaps=new Set(['tran-uyen']);
// Bản đồ chưa có bài riêng thì mượn bài hợp cảnh.
const borrowed={'tran-uyen-thu-trieu':'tran-uyen','kiem-trung':'dong-bang-mach'};
export const trackOf=map=>borrowed[map] ?? (mapTracks.includes(map) ? map : undefined);
const fadeIn=1.6, fadeOut=1.1, kept=3;
// Tăng số này khi thay tệp nhạc: trình duyệt giữ tệp cũ một ngày.
const edition=2;
export const holdMs=Object.freeze({boss:4000,duel:11_000});

/** Chọn bài theo cảnh. scene: {map,tower,bossUntil,duelUntil} */
export function chooseTrack({map,tower,bossUntil=0,duelUntil=0},now) {
  if (tower) return 'thap';
  if (bossUntil>now) return 'chien-boss';
  if (duelUntil>now && !battleMaps.has(trackOf(map))) return 'giao-dau';
  return trackOf(map);
}

const scene={}, files=new Map(), positions=new Map();
let current;

async function fileFor(track) {
  let entry=files.get(track);
  if (!entry) {
    entry=fetch(new URL(`../../assets/audio/nhac/${track}.mp3?v=${edition}`,import.meta.url)).then(response=>{
      if (!response.ok) throw Error('Nhạc '+response.status);
      return response.blob();
    }).then(blob=>URL.createObjectURL(blob));
    entry.catch(()=>setTimeout(()=>files.delete(track),20_000));
    files.set(track,entry);
  } else { files.delete(track); files.set(track,entry); }
  // Giữ vài bài gần nhất để đổi qua đổi lại không phải tải.
  for (const [name,old] of files) {
    if (files.size<=kept) break;
    if (name===track || name===current?.track) continue;
    files.delete(name);
    void old.then(url=>setTimeout(()=>URL.revokeObjectURL(url),4000)).catch(()=>{});
  }
  return entry;
}

function stop(voice) {
  if (!voice || voice.stopped) return;
  voice.stopped=true;
  const audio=voice.audio;
  if (!voice.element) return;
  positions.set(voice.track,voice.element.currentTime);
  voice.level.gain.cancelScheduledValues(audio.currentTime);
  voice.level.gain.setTargetAtTime(0,audio.currentTime,fadeOut/3.5);
  setTimeout(()=>{
    voice.element.pause();
    voice.node.disconnect();
    voice.level.disconnect();
    voice.element.removeAttribute('src');
  },fadeOut*1000+500);
}

async function start(track,audio) {
  const voice=current={track,audio};
  try {
    const url=await fileFor(track);
    if (voice.stopped || current!==voice) return;
    const element=new Audio();
    element.loop=true;
    element.preload='auto';
    element.src=url;
    // Nhạc chiến đấu luôn vào từ đầu cho mạnh, nhạc bản đồ nghe tiếp chỗ cũ.
    const resume=mapTracks.includes(track) ? positions.get(track) ?? 0 : 0;
    if (resume>4) element.currentTime=resume;
    const node=audio.createMediaElementSource(element), level=audio.createGain();
    level.gain.value=0;
    node.connect(level).connect(audioBus('music'));
    Object.assign(voice,{element,node,level});
    await element.play();
    if (voice.stopped) return;
    level.gain.setTargetAtTime(1,audio.currentTime,(mapTracks.includes(track)?fadeIn:.5)/3);
  } catch {
    // Trình duyệt chưa cho phát hoặc mất mạng: vòng kiểm tra sau thử lại.
    if (current===voice) { stop(voice); current=undefined; voice.retry=true; blockedUntil=performance.now()+6000; }
  }
}

let blockedUntil=0;
function refresh() {
  const audio=activeAudio(), now=performance.now();
  if (!audio) return;
  const track=wantsMusic() ? chooseTrack(scene,now) : undefined;
  if (current?.track===track || now<blockedUntil) return;
  stop(current);
  current=undefined;
  if (track) void start(track,audio);
}

export const music={
  setMap(map) { scene.map=map; scene.bossUntil=scene.duelUntil=0; refresh(); },
  setTower(on) { scene.tower=Boolean(on); refresh(); },
  // Gọi liên tục khi còn đánh; ngừng gọi một lúc thì nhạc tự về bản đồ.
  boss() { scene.bossUntil=performance.now()+holdMs.boss; refresh(); },
  duel() { scene.duelUntil=performance.now()+holdMs.duel; refresh(); },
  refresh,
  // Tải sẵn nhạc trận khi vào nơi sắp đánh nhau, để vào trận là có ngay.
  prepare(track) { if (activeAudio() && wantsMusic() && !files.has(track)) void fileFor(track).catch(()=>{}); },
  playing:()=>current?.track
};
onAudioChange(refresh);
