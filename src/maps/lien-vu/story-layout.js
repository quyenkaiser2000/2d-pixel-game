// Vị trí cảnh vật Hồi II trên Liên Vụ Đàm. Nước chảy từ đông sang tây, gió thổi ngược lại.
export const floodPosts = {
  'coc-mot':{x:760, y:1640, art:'flood-post-1'},
  'coc-hai':{x:1230, y:960, art:'flood-post-2'}
};
// Cọc thứ ba gãy giữa ba tảng đá ở đầu dòng.
export const brokenPost = {x:1482, y:1186};
export const riverRocks = [
  {x:1431, y:1176, art:'rock-a'}, {x:1531, y:1172, art:'rock-b'}, {x:1487, y:1146, art:'rock-c'}
];
export const westPool = {x:640, y:1190};
export const northStump = {x:1330, y:640};
// Bè sen trôi từ cọc gãy về vũng phía tây.
export const raftLane = {from:1424, to:690, y:1196, sway:26, speed:15, count:6};
export const lookout = {x:1080, y:1196, radius:44};

// Chân đá và gốc cây không đi xuyên qua được. Máy chủ dùng chung danh sách này.
export const storySolids = [
  ...riverRocks.map(({x, y}) => ({x, y:y - 3, rx:17, ry:8})),
  {...northStump, y:northStump.y - 3, rx:11, ry:6}
];
