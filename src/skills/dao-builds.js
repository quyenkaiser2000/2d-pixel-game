// Advice only. A dao never grants a skill or changes a slot by itself.
export const daoBuilds = {
  khi: {
    skills:['kiem-khi','tang-phong-bo','ngu-kiem-phi-hong','luong-nghi-hoi-kiem','kiem-vuc',
      'kiem-dan-tinh-ha','thien-kiem-liet-dia','van-kiem-quy-tong','tam-tai-phi-kiem','truy-tinh-kiem','thien-ha-dao-quyen'],
    passives:['van-kiem-dong-nguyen','kiem-hai-vo-bien','khi-quan-truong-hong','tu-khi'],
    forms:{'tam-tai-phi-kiem':'flow','truy-tinh-kiem':'focus','thien-ha-dao-quyen':'focus',
      'kiem-dan-tinh-ha':'flow','van-kiem-quy-tong':'flow','ngu-kiem-phi-hong':'flow','kiem-vuc':'focus'}
  },
  anh: {
    skills:['kiem-khi','tang-phong-bo','luu-tinh-kiem','linh-kiem-ho-than','phong-loi-bo-kiem',
      'thien-kiem-tram','nhat-kiem-cach-the','kinh-hong-nhat-thuan'],
    passives:['anh-bo-vo-tung','nhat-kich-tat-sat','tan-anh-hoi-phong','dap-tuyet','kiem-anh'],
    forms:{'luu-tinh-kiem':'focus','phong-loi-bo-kiem':'flow','kinh-hong-nhat-thuan':'focus',
      'nhat-kiem-cach-the':'flow','tang-phong-bo':'focus','thien-kiem-tram':'focus'}
  },
  cuong: {
    skills:['kiem-khi','kiem-khi-ho-the','ban-thach-kiem-the','linh-kiem-ho-than','thuy-kinh-hoi-phong',
      'kiem-vuc','thien-kiem-tram','thien-kiem-liet-dia','kim-cuong-tran-kiem'],
    passives:['kim-cuong-kiem-cot','ta-luc-da-luc','bat-dong-kiem-tam','thu-tran','kiem-tam'],
    forms:{'ban-thach-kiem-the':'focus','thuy-kinh-hoi-phong':'flow','kim-cuong-tran-kiem':'focus',
      'kiem-khi-ho-the':'focus','kiem-vuc':'flow','thien-kiem-liet-dia':'focus'}
  }
};
