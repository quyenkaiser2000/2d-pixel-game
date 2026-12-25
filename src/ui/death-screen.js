import { presence } from '../net/presence.js';
import { respawnSeconds } from '../net/pvp-rules.js';

/* Màn hình gục: cả khung game chuyển xám, giữa màn hình báo bị ai hạ và đếm ngược hồi sinh. */
export function createDeathScreen(world, panel) {
  const killer = panel.querySelector('[data-death-killer]');
  const destination=panel.querySelector('[data-death-destination]');
  const count = panel.querySelector('[data-death-count]');
  let timer, endsAt = 0;

  function hide() {
    clearInterval(timer);
    panel.hidden = true;
    world.classList.remove('knocked-out');
  }

  function tick() {
    if (!presence.me()?.ko) return hide();       // đã hồi sinh hoặc mất kết nối
    count.textContent = String(Math.max(1, Math.ceil((endsAt - performance.now()) / 1000)));
  }

  presence.onKnockout(name => {
    killer.textContent = name ? `Bởi ${name}` : '';
    killer.hidden = !name;
    const rallyIn=presence.me()?.rallyIn;
    destination.textContent=rallyIn?'Hồi sinh tại khu tập kết Trấn Uyên sau':'Truyền tống về Tông Môn sau';
    endsAt = performance.now() + (rallyIn ?? respawnSeconds * 1000);
    panel.hidden = false;
    world.classList.add('knocked-out');
    clearInterval(timer);
    tick();
    timer = setInterval(tick, 100);
  });
  // Cả đội thất bại: bảng kết toán thay cho đếm ngược về Tông Môn, khung game vẫn xám tới lúc rời.
  presence.onDungeonResult(({inside, outcome}) => {
    if (inside && outcome !== 'cleared') panel.hidden = true;
  });
  presence.onRespawn(hide);
}
