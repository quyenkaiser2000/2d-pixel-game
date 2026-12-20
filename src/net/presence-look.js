// Những trường ít đổi của người chơi khác (tên, ngoại hình, cảnh giới…). Khách đã báo {t:'caps',lean:1}
// chỉ nhận chúng lần đầu thấy người đó hoặc khi chúng đổi; các nhịp sau gói người đó mang ls:1 và khách tự ghép lại.
export const presenceLookFields = ['n','appearance','skin','huntLooks','adornment','artifact','flightLevel','flightId','flightLook','r','cp','mh','achievement'];

export function splitPresenceLook(entry) {
  const {n, appearance, skin, huntLooks, adornment, artifact, flightLevel, flightId, flightLook, r, cp, mh, achievement, ...live} = entry;
  return {look:{n, appearance, skin, huntLooks, adornment, artifact, flightLevel, flightId, flightLook, r, cp, mh, achievement}, lean:{ls:1, ...live}};
}

// Khách: ghép gói gọn với phần đã nhớ; gói đầy đủ thì nhớ lại phần ít đổi.
export function mergePresenceLook(looks, state) {
  if (!state.ls) {
    const look = {};
    for (const key of presenceLookFields) if (key in state) look[key] = state[key];
    looks.set(state.id, look);
    return state;
  }
  const {ls, ...live} = state;
  return {...looks.get(state.id), ...live};
}
