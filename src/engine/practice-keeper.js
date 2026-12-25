// Giữ phiên vận công trên máy chủ khớp với nhân vật đang ngồi ở màn hình, kể cả khi tab bị ẩn.
//
// Kết nối rớt một nhịp (mạng chớp, máy chủ cập nhật) thì máy chủ chốt tu vi và đóng phiên. Nhân vật
// vẫn ngồi thiền tiếp sau khi nối lại, nên nếu không xin mở lại thì thanh trên màn hình cứ chạy mà
// máy chủ không tính nữa. Vì vậy: hỏi lại trạng thái thật sau mỗi lần nối lại và định kỳ, thấy phiên
// đã đóng mà vẫn đang ngồi thì mở lại, bị từ chối thì thử thưa dần.
const checkEveryMs = 60_000, firstRetryMs = 5000, lastRetryMs = 60_000;

export function createPracticeKeeper(send) {
  let practicing = false, checkAt = 0, retryAt = 0, wait = firstRetryMs;

  // eligible: nhân vật đang ngồi vận công và tu vi chưa đầy. active: máy chủ báo phiên đang chạy.
  function tick(now, eligible, active) {
    if (eligible !== practicing) {
      practicing = eligible;
      wait = firstRetryMs;
      retryAt = now + wait;
      checkAt = now + checkEveryMs;
      if (!eligible) send('stop');
      else if (!active) send('start');
      return;
    }
    if (!eligible) return;
    if (active) {
      wait = firstRetryMs;
      retryAt = 0;
      if (now < checkAt) return;
      checkAt = now + checkEveryMs;
      send('sync');
    } else if (now >= retryAt) {
      send('start');
      retryAt = now + wait;
      wait = Math.min(lastRetryMs, wait * 2);
    }
  }

  return {
    tick,
    reconnected() { if (practicing) send('sync'); },
    // Nơi khác đã tự gửi lệnh dừng.
    forget() { practicing = false; },
    get practicing() { return practicing; }
  };
}
