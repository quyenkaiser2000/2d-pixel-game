export const tasks=[
  {id:'herbs',name:'Hái linh thảo',detail:'Thu hoạch tại Linh Dược Các',goal:2,reward:10},
  {id:'basic',name:'Luyện Khí Đan · Sơ kỳ',detail:'Luyện thành một mẻ ở Đan Phòng',goal:1,reward:10},
  {id:'quality',name:'Đan thành Trung phẩm',detail:'Luyện một mẻ từ Trung phẩm trở lên',goal:1,reward:15}
];

export const formulas=[
  {id:'tu-khi',name:'Tụ Khí Đan',price:10,costs:{herb:3,'tuyet-lien':1},chance:.8,xp:5,effect:'pool',
    description:'Linh Trì ×1,5 trong 90–180 giây khi hết tăng tốc.'},
  {id:'ngung-than',name:'Ngưng Thần Đan',price:20,costs:{herb:4,core:1,'bang-tam':1},chance:.72,xp:8,effect:'study',
    description:'Mẻ kế tiếp +20–50% kinh nghiệm nghề, kể cả khi thất bại.'},
  {id:'thanh-tam',name:'Thanh Tâm Đan',price:30,costs:{herb:5,frost:2,'tru-dam':1},chance:.65,xp:12,effect:'focus',
    description:'Mẻ kế tiếp +4–10 điểm % luyện thành, không vượt mức tối đa của loại đan.'}
];

const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
export const orderDay=now=>Math.floor((now+7*3600000)/86400000);
export function restoreOrders(data) {
  if (!data) return {};
  const orders={merit:count(data.merit),known:formulas.filter(f=>Array.isArray(data.known)&&data.known.includes(f.id)).map(f=>f.id)};
  if (Number.isSafeInteger(data.day)) {
    orders.day=data.day;
    for (const {id,goal} of tasks) orders[id]=data[id]===-1?-1:Math.min(goal,count(data[id]));
  }
  if (['focus','study'].includes(data.buff) && ['ha','trung','thuong','cuc'].includes(data.grade)) {
    orders.buff=data.buff;
    orders.grade=data.grade;
  }
  return {orders};
}

export function orderView(player,now=Date.now()) {
  const state=player.cultivation.initiation.alchemy.orders;
  const day=orderDay(now),accepted=day===state?.day;
  return {day,accepted,merit:state?.merit??0,known:state?.known??[],buff:state?.buff,grade:state?.grade,
    jobs:tasks.map(task=>({...task,progress:accepted?state[task.id]:0}))};
}

export function recordOrder(state,id,n,now) {
  if (!state || state.day!==orderDay(now) || state[id]===-1) return;
  state[id]=Math.min(tasks.find(t=>t.id===id).goal,state[id]+n);
}
