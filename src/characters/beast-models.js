// UV rectangles in linh-trang.webp. Anchors are offsets from each animated
// saddle in world pixels, with the mount facing left. Rows are ordered by view
// (front, front diagonal, profile, rear diagonal, rear).
export const models={
  crane:{
    crops:[[1,23,626,257],[634,19,618,261]],
    anchors:[[0,12,32],[-11,9,43],[-13,7,50],[-1,10,46],[0,12,38]]
  },
  deer:{
    crops:[[7,289,615,305],[642,290,599,315]],
    anchors:[[0,18,33],[-13,14,36],[-15,13,40],[4,16,36],[0,12,35]]
  },
  tiger:{
    crops:[[20,595,603,337],[640,595,610,335]],
    anchors:[[0,26,43],[-21,16,54],[-32,6,69],[-11,15,54],[0,15,42]]
  },
  kun:{
    crops:[[10,938,610,297],[633,938,619,297]],
    anchors:[[0,12,53],[-11,17,72],[-14,14,89],[0,12,70],[0,10,59]]
  }
};

// Lower half of the same atlas. The first number is the longitudinal
// attachment behind the hip, followed by height offset and painted span.
export const trains={
  crane:{crops:[[9,10,612,284],[640,10,612,279]],size:[16,8,79]},
  deer:{crops:[[8,309,614,264],[639,300,605,281]],size:[21,5,62]},
  kun:{crops:[[6,889,611,358],[634,889,619,358]],size:[6,1,91]}
};
