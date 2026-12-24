import {cultivationPoints} from './skill-grades.js';
import {swordGuardSkillId} from './sword-guard.js';

const cuongTrial = [swordGuardSkillId, 'ban-thach-kiem-the', 'thuy-kinh-hoi-phong'];
// Chiêu đỡ đòn: chỉ tính điểm thông thạo khi thật sự đỡ được đòn.
export const swordDefenseSkills = Object.freeze([...cuongTrial, 'kiem-cuong-bat-hoai']);
function school(id, name, description, trialName, trialSkills) {
  return Object.freeze({id, name, description, trialName, trialSkill:trialSkills[0], trialSkills:Object.freeze(trialSkills)});
}
export const daoSchools = Object.freeze([
  school('khi', 'Kiếm Khí', 'Ngự kiếm tầm xa, gom địch và công kích diện rộng.',
    'Ngự Kiếm Phi Hồng', ['ngu-kiem-phi-hong']),
  school('anh', 'Kiếm Ảnh', 'Lướt xuyên đối thủ, tích Ảnh Ấn và kết liễu bằng bạo kích.',
    'Phá Phong Kiếm', ['tang-phong-bo']),
  school('cuong', 'Kiếm Cương', 'Đỡ đòn, tích Cương Khí và phản công đúng lúc.',
    'Tổng Hộ Thể + Bàn Thạch + Thủy Kính', cuongTrial)
]);
const schools = new Map(daoSchools.map(school => [school.id,school]));
export const isSwordDao = id => schools.has(id);

// The browser holds the live archive. Presence receives only a validated snapshot.
const archiveOf = player => player?.skillBook?.sword ?? player?.sword;
function pointsOf(player) {
  if (player?.classId && player.classId !== 'kiem-tu') return 0;
  return player?.tier ? cultivationPoints(player.tier) : player?.cultivationPoints ?? player?.points ?? 0;
}
export const canChooseDao = player => pointsOf(player) >= 4;

// Trial credit is derived, never claimed by the client. Existing mastery counts too.
export function daoTrial(player, id = archiveOf(player)?.dao) {
  const school = schools.get(id);
  if (!school) return null;
  const {trialName:skillName,trialSkills} = school;
  const archive = archiveOf(player);
  const goal = 60;
  let skillId = school.trialSkill, highest = -1, progress = 0;
  // Ưu tiên mở bí kíp đỡ đòn người chơi đã luyện, kể cả khi chỉ đánh quái.
  for (const key of trialSkills) {
    const xp = archive?.xp?.(key) ?? archive?.mastery?.[key] ?? 0;
    progress = Math.min(goal, progress + xp);
    if (xp > highest && (xp > 0 || player?.skillBook?.hasLearned?.(key) || player?.learnedSkills?.includes(key))) {
      highest = xp;
      skillId = key;
    }
  }
  const unlocked = pointsOf(player) >= 10;
  return {skillId,skillName,progress,goal,unlocked,completed:unlocked && progress >= goal};
}

export function daoLevel(player, id = archiveOf(player)?.dao) {
  if (!isSwordDao(id)) return 0;
  const points = pointsOf(player);
  if (points < 4) return 0;
  if (points >= 11 && daoTrial(player,id).completed) return 3;
  return points >= 7 ? 2 : 1;
}
