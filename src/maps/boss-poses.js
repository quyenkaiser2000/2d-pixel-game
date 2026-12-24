/* Dáng của các boss vẽ theo dải động tác. Mỗi động tác là một dải sáu khung 560x460, chân ở (280,420), quay sang trái.
   Đòn: khung 0-2 lấy đà, khung 3 đúng lúc gây sát thương, khung 4-5 thu về. */
export const bossFallMs=1700;
const breath=[0,1,2,1,0,3];

// cast: động tác của từng chiêu, theo số chiêu trong bossMoves. step: quãng đường của một khung đi.
function createPoses(folder,prefix,{step,cast}) {
  const file=pose=>`${folder}/boss/${prefix}-${pose}`;
  const names=['dung','di',...new Set(cast)].map(file);
  return {
    names,
    load(images) {
      for (const name of names) if (!images.has(name)) {
        const image=new Image();
        image.src=new URL(`../../assets/maps/${name}.webp`,import.meta.url).href;
        images.set(name,image);
      }
    },
    at(hunt,skill,run,now,reduced) {
      if (!hunt.hp) return [file('dung'),hunt.downAge<190 ? 4 : 5];
      const {phase,attack}=hunt;
      if (attack && skill && (phase==='windup' || phase==='recovery')) {
        const pose=file(cast[attack.index]), age=attack.duration-attack.remaining;
        if (phase==='windup') {
          const t=age/attack.duration;
          // Nhảy bổ: nhún lâu, bật lên lúc rời đất, lao xuống ngay trước khi chạm.
          if (skill.leap) return [pose,t<.55 ? 0 : t<.7 ? 1 : t<.88 ? 2 : 3];
          return [pose,t<.28 ? 0 : t<.55 ? 1 : 2];
        }
        const [hit,hold,end]=skill.basic ? [110,300,440] : [150,520,720];
        if (skill.leap && age<end) return [pose,age<hold ? 4 : 5];
        if (age<end) return [pose,age<hit ? 3 : age<hold ? 4 : 5];
      }
      if (phase==='chase' && !reduced) return [file('di'),Math.floor(run/step)%6];
      return [file('dung'),reduced ? 0 : breath[Math.floor(now/230)%breath.length]];
    }
  };
}

export const bossPoses={
  'van-moc':createPoses('van-moc','thu-yeu',{step:19,cast:['goi-re','tung-doc','tung-doc','goi-re','goi-re','tung-doc','quat']}),
  'xich-diem':createPoses('xich-diem','ma-vien',{step:25,cast:['dam','dap-dat','dap-dat','nhay','dap-dat','dap-dat','dam']}),
  'kiem-trung':createPoses('kiem-trung','kiem-khoi',{step:23,cast:['chem','dam-dat','chi','gio','gio','dam-dat','chem']}),
  'sa-mac':createPoses('sa-mac','thach-quan',{step:27,cast:['dam','dap-dat','nem','dap-dat','dap-dat','dap-dat','dam']})
};
