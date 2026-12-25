// Vị trí cảnh vật Hồi II trên Liên Vụ Đàm.
// Ba cọc báo lũ của đội tuần, mỗi cọc bị một bầy yêu thú chiếm.
export const floodPosts = [
  {x:1362, y:1650, art:'flood-post-1'}, {x:1262, y:1508, art:'flood-post-2'}, {x:1010, y:1380, art:'flood-post-1'}
];
// Cọc gãy giữa ba tảng đá, nơi rễ giữ chân Mạc Tầm.
export const brokenPost = {x:1482, y:1186};
export const riverRocks = [
  {x:1431, y:1176, art:'rock-a'}, {x:1531, y:1172, art:'rock-b'}, {x:1487, y:1146, art:'rock-c'}
];
// Mạc Tầm ngồi nghỉ cạnh cọc sau khi được cứu.
export const patrolSpot = {x:1512, y:1222};
// Lối lội vào bãi rễ nằm giữa hai vòm rễ, mọc lên khi các cọc lũ đã dọn xong.
export const vineGate = {x:1398, y:1268};
export const vineArches = [{x:1362, y:1262, kind:0}, {x:1436, y:1270, kind:1}, {x:1402, y:1236, kind:2}];
// Ổ Thanh Đằng Trùng ở Lạch sen cũ: gốc liễu mục và rễ non quanh đó.
export const wormNest = {x:1330, y:620};
export const nestRoots = [{x:1286, y:566, kind:2}, {x:1392, y:572, kind:1}];

// Chân đá và gốc cây không đi xuyên qua được. Máy chủ dùng chung danh sách này.
export const storySolids = [
  ...riverRocks.map(({x, y}) => ({x, y:y - 3, rx:17, ry:8})),
  {x:wormNest.x, y:wormNest.y - 3, rx:11, ry:6}
];
