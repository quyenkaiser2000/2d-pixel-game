// Đội trưởng mở bí cảnh thì máy chủ báo cho đội viên (dungeonStart). Đội viên tự vào theo,
// không phải mở bảng Bí cảnh rồi bấm "Vào phòng đội". Đang bận (chuyển bản đồ, hội thoại…)
// thì thử lại vài lần; vẫn không được thì báo để người chơi tự bấm như trước.
export function bindDungeonFollow({presence, known, inside, enter, showStatus, attempts = 6, wait = 1500,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms))}) {
  let following;
  async function follow({dungeon, mode, leader}) {
    if (!known(dungeon) || inside(dungeon) || following === dungeon) return false;
    following = dungeon;
    showStatus?.((leader ? leader + ' đã mở bí cảnh' : 'Đội đã mở bí cảnh') + ', đang vào cùng đội…');
    try {
      for (let attempt = 1; ; attempt++) {
        if (inside(dungeon)) return true;
        try {
          await enter(dungeon, mode);
          if (inside(dungeon)) return true;
          throw new Error('Chưa thể vào bí cảnh lúc này.');
        } catch (error) {
          if (attempt >= attempts) {
            showStatus?.(error.message + ' Mở Bí cảnh và bấm "Vào phòng đội" để vào cùng đội.');
            return false;
          }
          await sleep(wait);
        }
      }
    } finally {
      following = undefined;
    }
  }
  presence?.onSocial?.(data => {
    if (data?.dungeonStart?.dungeon) void follow(data.dungeonStart);
  });
  return {follow};
}
