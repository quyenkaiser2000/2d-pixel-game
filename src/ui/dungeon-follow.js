// Khi cả đội xác nhận, mọi người cùng vào phòng. Nếu đang chuyển bản đồ thì thử lại.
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
    if (data?.dungeonCheck?.started) void follow(data.dungeonCheck);
    else if (data?.dungeonStart?.dungeon) void follow(data.dungeonStart);
  });
  return {follow};
}
