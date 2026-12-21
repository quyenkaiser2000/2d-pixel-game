export const smithSupplies=[
  {id:'vun-linh-thiet',name:'Vụn Linh Thiết',source:'Tháo trang bị tại mục Vật tư rèn'},
  {id:'phoi-tai-ren',name:'Phôi Tái Rèn',source:'Ghép Vụn Linh Thiết với Tùng Mộc Tâm',costs:{'vun-linh-thiet':5,'tung-moc-tam':1}},
  {id:'an-chuyen-ren',name:'Ấn Chuyển Rèn',source:'Chế từ Phôi Tái Rèn và Hỏa Tôi Thạch',costs:{'phoi-tai-ren':2,'hoa-toi-thach':1}},
  {id:'bang-toi-thach',name:'Băng Tôi Thạch',source:'Tôi Hàn tinh với Vảy Hàn Tinh',costs:{frost:3,scale:1}},
  {id:'hoa-toi-thach',name:'Hỏa Tôi Thạch',source:'Tôi Hỏa Tinh với Hắc Diệu Thạch',costs:{'hoa-tinh':3,'hac-dieu-thach':1}},
  // Trợ chế đồ Hạ phẩm: ngoài 2 viên ở bài nhập môn, tự ngưng từ lõi tùng Tông Môn và sương Linh Trì.
  {id:'tung-moc-chi-tuy',name:'Tùng Mộc Chi Tủy',source:'Ngưng Tùng Mộc Tâm với Linh Lộ',costs:{'tung-moc-tam':2,'linh-lo':1}},
  // Tàn trang kiếm phổ từ Thông Thiên Tháp: chép kiếm quyết lên giấy trúc thành phù giữ cấp rèn.
  {id:'phu-ho-ren',name:'Phù Hộ Rèn',source:'Chép Tàn Trang Kiếm Phổ lên Trúc Bì và bọc Da Trư Vương',costs:{'tan-trang-kiem-pho':3,'truc-bi':2,'han-tru-bi':1}}
];
