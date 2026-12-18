// Giữ quyền điều khiển khi tab chỉ bị mất "giấy giữ chỗ" trên máy chủ.
//
// Máy chủ giữ quyền điều khiển cho một tab bằng một hạn 45 giây, được gia hạn qua nhịp ping của
// kết nối trực tiếp. Khi tab để yên mà kết nối rớt một lúc (máy ngủ, mạng chập chờn, trình duyệt
// tạm dừng tab nền, máy chủ khởi động lại) thì hạn đó trôi qua dù không có tab nào khác. Máy chủ
// lúc này trả 423 và game từng báo nhầm "Nhân vật đang hoạt động ở tab khác".
//
// Khi nhận 423 mà tab này vẫn đang giữ quyền, xin lại quyền một lần bằng 'claim'. Máy chủ chỉ cho
// 'claim' khi không có tab nào khác còn hạn, nên một tab khác đang chơi thật vẫn được giữ nguyên
// và người chơi vẫn thấy thông báo như cũ.
export function createPlayRecovery({claim, lose, resumed=()=>{}, now=()=>Date.now(), cooldownMs=30_000}) {
  let pending, lastRecovered=-Infinity;
  return function refused(code, {holding=true, sentAt}={}) {
    if (code!==423 || !holding) { lose(code); return Promise.resolve(false); }
    if (pending) return pending;
    // Yêu cầu (hay kết nối) bắt đầu trước lần xin lại vừa xong: câu trả lời đã cũ, chỉ cần nối lại.
    if (sentAt!==undefined && sentAt<=lastRecovered) { resumed(); return Promise.resolve(true); }
    // Vừa xin lại mà vẫn bị từ chối ngay: không thử vòng vòng nữa.
    if (now()-lastRecovered<cooldownMs) { lose(423); return Promise.resolve(false); }
    pending=Promise.resolve().then(claim).then(()=>{
      lastRecovered=now();
      resumed();
      return true;
    },error=>{
      lose(error?.status===401?401:423);
      return false;
    }).finally(()=>{ pending=undefined; });
    return pending;
  };
}
