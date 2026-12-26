import {market,marketMail,marketNotice,syncMarketLocks,marketSchema} from './market-store.mjs';
import {saveRank} from './realm-ranking.mjs';
import {grantTrial} from './local-admin.mjs';
import {readCranePending,recordCraneLanding} from './crane-proof-store.mjs';
import {journeyKeys} from '../src/characters/mount-stable.js';
import {verifyLootCommit,lootTransactionError,purgeLoot,rewardPvpVictory,putLoot,applyLoot,lootView,persistBossLoot,rewardHuntDefeat,rewardTideScrolls,rewardBatDefeat,settleIceDungeon,sqliteLootSchema} from './loot-store.mjs';
import {awardWolf, preserveWolfReward, wolfRewardKey} from './wolf-reward.mjs';
import {artifacts,flightGear,restoreArtifacts,restoreFlightGear} from '../src/characters/artifact-catalog.js';
import {createSpiritRootProfile} from '../src/characters/spirit-roots.js';
import {applyPlayAction, newRootActions, ownsPlay, progressActions, protectCultivation} from './play-session.mjs';
import {guardProgress, progressCorrections} from './progress-guard.mjs';
import {domainTitle,titleEarned,tuyetHocJourney} from '../src/skills/tuyet-hoc.js';
import {comprehensionJourney} from '../src/skills/comprehension.js';
import {encounterJourney} from '../src/quests/encounters.js';
import {readTower,settleTower,sqliteTowerSchema,towerSaveKey} from './tower-store.mjs';
import {registerSearch} from './chat-tools.mjs';
import {sqliteSocialSchema,socialQuery} from './social.mjs';
import {applyDaily,dailyView,recordDaily,recordPlayDaily,sqliteDailySchema} from './daily-store.mjs';
import {mkdir, open, readFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {restorePlayer, snapshotPlayer, sectJourneyFlags} from '../src/characters/player-save.js';
import {skillSlotCount} from '../src/skills/skill-book.js';
import {isCharacterSkin, startingAppearance} from '../src/characters/appearance.js';
import {chapterOneKey, restoreChapterOne} from '../src/quests/chapter-one.js';
import {iceVeinMapId, positionScale} from '../src/maps/dong-bang-mach/layout.js';
import {addWorldBossDamage,loadWorldBoss,loadWorldBossResult,saveWorldBoss,sqliteWorldBossSchema,worldBossContributions} from './world-boss.mjs';
import {leaveDungeonRun,eliminateDungeonRun,enterDungeonRun,findDungeonRun,finishDungeonRun,saveDungeonPosition,managePartyDungeons,runSqlite,sqlitePartySchema} from './party-dungeons.mjs';

// SQLite and Postgres share the same inventory schema. Keep the reserved
// rows private to storage so artefact levels never appear as loot or reagents.
export function* inventoryRows(equipment) {
  yield* Object.entries(equipment.materials);
  for (const [id,level] of Object.entries(equipment.flightGear?.levels??{})) {
    yield ['khi-'+id,level];
    const look=equipment.flightGear.looks?.[id];
    if (look) yield ['sac-khi-'+id,look];
    if (equipment.flightGear.active===id) yield ['mac-khi-'+id,1];
  }
  for (const [id, level] of Object.entries(equipment.artifacts.levels)) {
    yield ['bao-'+id, level];
    if (equipment.artifacts.active === id) yield ['mac-bao-'+id, 1];
  }
}

export function readInventory(rows) {
  const materials = Object.fromEntries(rows.map(({material,quantity}) => [material,quantity]));
  const levels = {};
  let active = null;
  for (const {id} of artifacts) {
    const key = 'bao-'+id, equipped = 'mac-bao-'+id;
    if (materials[key]) levels[id] = materials[key];
    if (materials[equipped] === 1) active = id;
    delete materials[key];
    delete materials[equipped];
  }
  const gear={levels:{},looks:{},active:null};
  for (const {id} of flightGear) {
    gear.levels[id]=materials['khi-'+id];
    gear.looks[id]=materials['sac-khi-'+id];
    delete materials['sac-khi-'+id];
    if (materials['mac-khi-'+id]===1) gear.active=id;
    delete materials['khi-'+id];
    delete materials['mac-khi-'+id];
  }
  return {materials, artifacts:restoreArtifacts({levels,active}),flightGear:restoreFlightGear(gear)};
}

// Keep Ice Vein locations in the original coordinate units on disk.
export function scaleStoredLocation(location, reading=false) {
  if (location?.map!==iceVeinMapId || !Number.isFinite(location.x) || !Number.isFinite(location.y)) return location;
  const scale=reading ? positionScale : 1/positionScale;
  return {map:location.map,x:location.x*scale,y:location.y*scale};
}

const skinCheck = "CHECK (skin = 'default' OR (appearance = 'female' AND skin IN ('nguyet-hoa', 'truc-anh', 'thanh-lien')) OR (appearance = 'male' AND skin = 'lam-phong'))";
const appearanceSchema = `
  CREATE TABLE IF NOT EXISTS character_appearances (
    account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 24),
    appearance TEXT NOT NULL CHECK (appearance IN ('male', 'female')),
    skin TEXT NOT NULL DEFAULT 'default' ${skinCheck}
  ) STRICT;
`;

const schema = `
  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS sessions (
    account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    hash TEXT NOT NULL UNIQUE,
    expires INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS characters (
    account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    revision INTEGER NOT NULL,
    tier TEXT NOT NULL,
    cultivation REAL NOT NULL,
    breakthroughs INTEGER NOT NULL,
    pills INTEGER NOT NULL,
    spirit_stones INTEGER NOT NULL,
    map TEXT,
    x REAL,
    y REAL
  ) STRICT;
  ${appearanceSchema}
  CREATE TABLE IF NOT EXISTS achievements (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    rarity TEXT NOT NULL CHECK (rarity IN ('common','rare','epic','legendary','mythic','limited')),
    display_order INTEGER NOT NULL,
    public_equip INTEGER NOT NULL DEFAULT 0 CHECK (public_equip IN (0,1))
  ) STRICT;
  CREATE TABLE IF NOT EXISTS character_achievements (
    account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    achievement_id TEXT NOT NULL REFERENCES achievements(id)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS dungeon_admissions (
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    dungeon_id TEXT NOT NULL,
    day TEXT NOT NULL,
    used INTEGER NOT NULL CHECK (used >= 0),
    admitted_until INTEGER NOT NULL CHECK (admitted_until >= 0),
    PRIMARY KEY (account_id, dungeon_id)
  ) STRICT;
  INSERT OR IGNORE INTO achievements VALUES
    ('van-kiem-tan-tu','Vấn Kiếm Tân Tú','common',1,1),
    ('tram-yeu-kiem-khach','Trảm Yêu Kiếm Khách','rare',2,1),
    ('do-kiep-tien-ton','Độ Kiếp Tiên Tôn','epic',3,1),
    ('phuong-hoa-chien-than','Phượng Hỏa Chiến Thần','legendary',4,1),
    ('song-long-chi-ton','Song Long Chí Tôn','mythic',5,1),
    ('nguyet-ha-kinh-hong','Nguyệt Hạ Kinh Hồng','limited',6,1),
    ('truyen-nhan-kiem-vuc','Truyền Nhân Kiếm Vực','mythic',7,0);
  CREATE TABLE IF NOT EXISTS character_health (
    account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    hp REAL NOT NULL CHECK (hp >= 0 AND hp < 1e308),
    dead_until INTEGER NOT NULL CHECK (dead_until >= 0),
    hurt_at INTEGER NOT NULL CHECK (hurt_at >= 0),
    last_combat_at INTEGER NOT NULL CHECK (last_combat_at >= 0)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS inventory (
    account_id INTEGER NOT NULL REFERENCES characters(account_id) ON DELETE CASCADE,
    material TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    PRIMARY KEY (account_id, material)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS equipment (
    account_id INTEGER NOT NULL REFERENCES characters(account_id) ON DELETE CASCADE,
    item TEXT NOT NULL,
    enhancement INTEGER NOT NULL,
    slot TEXT,
    PRIMARY KEY (account_id, item),
    UNIQUE (account_id, slot)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS skills (
    account_id INTEGER NOT NULL REFERENCES characters(account_id) ON DELETE CASCADE,
    skill TEXT NOT NULL,
    slot INTEGER,
    PRIMARY KEY (account_id, skill),
    UNIQUE (account_id, slot)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS spirit_roots (
    account_id INTEGER NOT NULL REFERENCES characters(account_id) ON DELETE CASCADE,
    root_id TEXT NOT NULL,
    ord INTEGER NOT NULL CHECK (ord > 0),
    PRIMARY KEY (account_id, root_id),
    UNIQUE (account_id, ord)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS quest_progress (
    account_id INTEGER NOT NULL REFERENCES characters(account_id) ON DELETE CASCADE,
    map TEXT NOT NULL,
    objective TEXT NOT NULL,
    PRIMARY KEY (account_id, map, objective)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS play_sessions (
    account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    state TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS wolf_victories (
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    encounter TEXT NOT NULL,
    PRIMARY KEY (account_id, encounter)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY) STRICT;
`;

const legacyMigration = 'import_accounts_json';
export const primaryRootRow = 'linh-can';
export const convergenceRootRow = 'ngu-hanh-quy-nguyen';
const swordBookRow = 'kiem-pho';

export function questRows(journeys, initiation, spiritRoots, sword, tower) {
  const rows = [];
  // Persist an explicit marker on first save so only pre-update characters keep the free mount.
  if (!journeys.kun) rows.push(['kun',JSON.stringify({slots:[],legacy:false})]);
  for (const key of [...journeyKeys,tuyetHocJourney,comprehensionJourney,encounterJourney,'realm']) {
    if (journeys[key]) rows.push([key,JSON.stringify(journeys[key])]);
  }
  if (spiritRoots?.convergenceAwakened) rows.push([convergenceRootRow,'awakened']);
  if (spiritRoots?.primaryId) rows.push([primaryRootRow, spiritRoots.primaryId]);
  // Một bản Kiếm Phổ cho mọi bộ chiêu. Bảng skills chỉ chứa chiêu chủ động và ô đang dùng.
  if (sword) rows.push([swordBookRow, JSON.stringify(sword)]);
  if (tower) rows.push([towerSaveKey, JSON.stringify(tower)]);
  if (initiation?.rootFragments) rows.push(['tu-luyen', `rootFragments:${initiation.rootFragments}`]);
  if (initiation?.learned) {
    rows.push(['tu-luyen', 'learned'], ['tu-luyen', `element:${initiation.element}`]);
    if (initiation.practiced) rows.push(['tu-luyen', 'practiced']);
    if (initiation.rootProgress) rows.push(['tu-luyen', 'roots:' + JSON.stringify(initiation.rootProgress)]);
    if (initiation.rootFailures) rows.push(['tu-luyen', 'rootFailures:' + JSON.stringify(initiation.rootFailures)]);
    if (initiation.foundationFailures) rows.push(['tu-luyen', 'foundationFailures:' + initiation.foundationFailures]);
    if (initiation.daoCo) rows.push(['tu-luyen', 'daoCo:' + JSON.stringify(initiation.daoCo)]);
    if (initiation.rootGrades) rows.push(['tu-luyen', 'rootGrades:' + JSON.stringify(initiation.rootGrades)]);
    if (initiation.rootTiers) rows.push(['tu-luyen', 'rootTiers:' + JSON.stringify(initiation.rootTiers)]);
    if (initiation.alchemy) rows.push(['tu-luyen', 'alchemy:' + JSON.stringify(initiation.alchemy)]);
    if (initiation.stoneTime > 0) rows.push(['tu-luyen', `stoneTime:${initiation.stoneTime}`]);
  }
  const sect = journeys['tong-mon'];
  if (sect) {
    rows.push(['tong-mon', 'started']);
    for (const flag of sectJourneyFlags) {
      if (sect[flag]) rows.push(['tong-mon', flag]);
    }
    for (const field of ['herbs', 'trainingHits', 'runeHits']) {
      for (const value of sect[field]) rows.push(['tong-mon', field + ':' + value]);
    }
  }
  const desert = journeys['sa-mac'];
  if (desert) {
    rows.push(['sa-mac', 'started']);
    for (const value of desert.explored) rows.push(['sa-mac', value]);
  }
  const market = journeys['vong-trieu'];
  if (market) rows.push(['vong-trieu', market.stage]);
  if (journeys[wolfRewardKey]) rows.push([wolfRewardKey,JSON.stringify(journeys[wolfRewardKey])]);
  const chapter = journeys[chapterOneKey];
  if (chapter) {
    rows.push([chapterOneKey, 'started']);
    if (chapter.forgeItem) rows.push([chapterOneKey, `forge-item/${chapter.forgeItem}`]);
    for (const flag of chapter.flags) rows.push([chapterOneKey, `flag/${flag}`]);
    for (const work of chapter.work) rows.push([chapterOneKey, `work/${work}`]);
  }
  return rows;
}

export function readSkills(rows, quests) {
  const slots = Array(skillSlotCount).fill(null);
  for (const {skill, slot} of rows) {
    if (Number.isInteger(slot) && slot >= 1 && slot <= skillSlotCount) slots[slot - 1] = skill;
  }
  const skills = {learned:rows.map(({skill}) => skill), slots};
  const book = quests.find(({map}) => map === swordBookRow);
  if (book) {
    try {
      const sword = JSON.parse(book.objective);
      if (sword && typeof sword === 'object' && !Array.isArray(sword)) skills.sword = sword;
    } catch {}
  }
  return skills;
}

// Danh hiệu chưa mở vẫn hiện, kèm cách mở.
export const titleList = rows => rows.map(({usable, ...item}) => usable ? item : {...item, locked:domainTitle.hint});

export function readQuests(rows) {
  const journeys = {};
  for (const {map, objective} of rows) {
    if (map === 'tu-luyen') {
      const initiation = journeys[map] ??= {};
      const [field, value] = objective.split(':');
      if (field === 'learned' || field === 'practiced') initiation[field] = true;
      if (field === 'element') initiation.element = value;
      if (field === 'stoneTime' || field === 'rootFragments' || field === 'foundationFailures') initiation[field] = Number(value);
      if (field === 'roots' || field === 'alchemy' || field === 'rootTiers' || field === 'rootFailures' || field === 'daoCo' || field === 'rootGrades') {
        try { initiation[field === 'roots' ? 'rootProgress' : field] = JSON.parse(objective.slice(field.length + 1)); }
        catch {}
      }
    } else if (map === 'tong-mon') {
      const sect = journeys[map] ??= {herbs:[], trainingHits:[], runeHits:[]};
      const [field, value] = objective.split(':');
      if (sectJourneyFlags.includes(field)) sect[field] = true;
      if (field === 'herbs') sect.herbs.push(value);
      if (field === 'trainingHits' || field === 'runeHits') sect[field].push(Number(value));
    } else if (map === 'sa-mac') {
      const desert = journeys[map] ??= {explored:[]};
      if (objective !== 'started') desert.explored.push(objective);
    } else if (map === 'vong-trieu') {
      journeys[map] = {stage:objective};
    } else if (map==='realm' || map===tuyetHocJourney || map===comprehensionJourney || map===encounterJourney || journeyKeys.includes(map)) {
      try { journeys[map] = JSON.parse(objective); } catch {}
    } else if (map === wolfRewardKey) {
      try { journeys[wolfRewardKey] = JSON.parse(objective); } catch {}
    } else if (map === chapterOneKey) {
      const separator = objective.indexOf('/');
      const chapter = journeys[map] ??= {flags:[], work:[]};
      if (separator < 0) continue;
      const field = objective.slice(0, separator);
      const value = objective.slice(separator + 1);
      if (field === 'flag') chapter.flags.push(value);
      if (field === 'work') chapter.work.push(value);
      if (field === 'forge-item') chapter.forgeItem = value;
    }
  }
  if (journeys[chapterOneKey]) journeys[chapterOneKey] = restoreChapterOne(journeys[chapterOneKey]);
  journeys.kun??={slots:[],legacy:true};
  return journeys;
}

export function readSpiritRoots(rows, quests = []) {
  const primaryId = quests.find(({map}) => map === primaryRootRow)?.objective;
  return createSpiritRootProfile({awakened:rows.length > 0, rootIds:rows.map(({root_id}) => root_id), primaryId,
    convergenceAwakened:quests.some(({map,objective})=>map===convergenceRootRow && objective==='awakened')});
}

export async function openAccountStore(file, legacyFile, trialName) {
  if (!trialName) {
    await mkdir(dirname(file), {recursive:true, mode:0o700});
    const handle = await open(file, 'a', 0o600);
    await handle.close();
  }
  const db = new DatabaseSync(trialName ? ':memory:' : file);
  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    db.exec(schema);
    db.exec(sqlitePartySchema);
    db.exec(sqliteSocialSchema);
    registerSearch(db);
    db.exec(sqliteWorldBossSchema);
    db.exec(sqliteLootSchema);
    db.exec(sqliteTowerSchema);
    db.exec(sqliteDailySchema);
    db.exec(marketSchema);
    for (const column of ['entered_at','eliminated_at']) {
      if (!db.prepare("select 1 from pragma_table_info('dungeon_run_members') where name=?").get(column)) {
        db.exec(`alter table dungeon_run_members add column ${column} integer`);
      }
    }
    transaction(() => {
      // SQLite cannot alter a CHECK constraint on an existing table.
      const {sql} = db.prepare("SELECT sql FROM sqlite_schema WHERE name = 'character_appearances'").get();
      if (sql.includes(skinCheck)) return;
      db.exec(`
        ALTER TABLE character_appearances RENAME TO previous_character_appearances;
        ${appearanceSchema}
        INSERT INTO character_appearances (account_id, name, appearance, skin)
          SELECT account_id, name, appearance, skin FROM previous_character_appearances;
        DROP TABLE previous_character_appearances;
      `);
    });

    const readPlay = db.prepare('SELECT state FROM play_sessions WHERE account_id = ?');
    const putPlay = db.prepare('INSERT INTO play_sessions VALUES (?, ?) ON CONFLICT(account_id) DO UPDATE SET state=excluded.state');
    const deletePlay = db.prepare('DELETE FROM play_sessions WHERE account_id = ?');
    const playFor = id => JSON.parse(readPlay.get(id)?.state ?? 'null');
    const allowed = (id,hash,tab) => {
      const state=playFor(id);
      return tab ? ownsPlay(state,hash,tab,Date.now()) : !state;
    };
    const lookup = db.prepare('SELECT id, username, salt, password_hash AS passwordHash FROM accounts WHERE username = ?');
    const session = db.prepare(`SELECT accounts.id, accounts.username FROM sessions JOIN accounts ON accounts.id = sessions.account_id
      WHERE sessions.hash = ? AND sessions.expires > ?`);
    const insertAccount = db.prepare('INSERT INTO accounts (username, salt, password_hash) VALUES (?, ?, ?)');
    const putSession = db.prepare(`INSERT INTO sessions VALUES (?, ?, ?)
      ON CONFLICT(account_id) DO UPDATE SET hash=excluded.hash, expires=excluded.expires`);
    const deleteSession = db.prepare('DELETE FROM sessions WHERE hash = ?');
    const revisionFor = db.prepare('SELECT revision FROM characters WHERE account_id = ?');
    const characterFor = db.prepare('SELECT * FROM characters WHERE account_id = ?');
    const appearanceFor = db.prepare('SELECT name, appearance, skin FROM character_appearances WHERE account_id = ?');
    const insertAppearance = db.prepare('INSERT INTO character_appearances (account_id, name, appearance, skin) VALUES (?, ?, ?, ?)');
    const updateSkin = db.prepare('UPDATE character_appearances SET skin = ? WHERE account_id = ?');
    const publicAchievements = db.prepare(`SELECT a.id, a.name, a.rarity, (a.public_equip=1 or ${titleEarned('quest_progress','?')}) AS usable
      FROM achievements a WHERE a.public_equip = 1 OR a.id = '${domainTitle.id}' ORDER BY a.display_order`);
    const eligibleAchievement = db.prepare(`SELECT a.id, a.name, a.rarity FROM achievements a WHERE a.id = ? AND (a.public_equip = 1 OR ${titleEarned('quest_progress','?')})`);
    const chosenAchievement = db.prepare(`SELECT a.id, a.name, a.rarity FROM character_achievements c
      JOIN achievements a ON a.id = c.achievement_id WHERE c.account_id = ? AND (a.public_equip = 1 OR ${titleEarned('quest_progress','c.account_id')})`);
    const setAchievement = db.prepare(`INSERT INTO character_achievements VALUES (?, ?)
      ON CONFLICT(account_id) DO UPDATE SET achievement_id = excluded.achievement_id`);
    const clearAchievement = db.prepare('DELETE FROM character_achievements WHERE account_id = ?');
    const putLocation = db.prepare('UPDATE characters SET map = ?, x = ?, y = ? WHERE account_id = ?');
    const healthFor = db.prepare(`SELECT hp, dead_until AS deadUntil, hurt_at AS hurtAt, last_combat_at AS lastCombatAt
      FROM character_health WHERE account_id = ?`);
    const putHealth = db.prepare(`INSERT INTO character_health (account_id, hp, dead_until, hurt_at, last_combat_at)
      VALUES (?, ?, ?, ?, ?) ON CONFLICT(account_id) DO UPDATE SET
      hp=excluded.hp, dead_until=excluded.dead_until, hurt_at=excluded.hurt_at, last_combat_at=excluded.last_combat_at`);
    const materialsFor = db.prepare('SELECT material, quantity FROM inventory WHERE account_id = ? ORDER BY material');
    const equipmentFor = db.prepare('SELECT item, enhancement, slot FROM equipment WHERE account_id = ? ORDER BY rowid');
    const skillsFor = db.prepare('SELECT skill, slot FROM skills WHERE account_id = ? ORDER BY rowid');
    const rootsFor = db.prepare('SELECT root_id FROM spirit_roots WHERE account_id = ? ORDER BY ord');
    const putWolfVictory = db.prepare('INSERT INTO wolf_victories VALUES (?, ?) ON CONFLICT DO NOTHING');
    const questsFor = db.prepare('SELECT map, objective FROM quest_progress WHERE account_id = ? ORDER BY rowid');
    const rootChoiceFor = db.prepare('SELECT map, objective FROM quest_progress WHERE account_id = ? AND map IN (?, ?)');
    const insertCharacter = db.prepare(`INSERT INTO characters VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(account_id) DO UPDATE SET revision=excluded.revision, tier=excluded.tier,
      cultivation=excluded.cultivation, breakthroughs=excluded.breakthroughs, pills=excluded.pills,
      spirit_stones=excluded.spirit_stones, map=excluded.map, x=excluded.x, y=excluded.y`);
    const clearProgress = ['inventory','equipment','skills','quest_progress']
      .map(table => db.prepare('DELETE FROM ' + table + ' WHERE account_id = ?'));
    const insertMaterial = db.prepare('INSERT INTO inventory VALUES (?, ?, ?)');
    const insertEquipment = db.prepare('INSERT INTO equipment VALUES (?, ?, ?, ?)');
    const insertSkill = db.prepare('INSERT INTO skills VALUES (?, ?, ?)');
    const insertRoot = db.prepare('INSERT INTO spirit_roots (account_id, root_id, ord) VALUES (?, ?, ?)');
    const insertQuest = db.prepare('INSERT INTO quest_progress VALUES (?, ?, ?)');

    function transaction(update, readOnly = false) {
      db.exec(readOnly ? 'BEGIN' : 'BEGIN IMMEDIATE');
      try {
        const result = update();
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }

    function writeProgress(id, revision, incoming, {allowRoots = false, selectedRoot, awaken = false, boundGifts=[]} = {}) {
      const savedRoots = readSpiritRoots(rootsFor.all(id), rootChoiceFor.all(id,primaryRootRow,convergenceRootRow));
      const roots = savedRoots.awakened
        ? {...savedRoots, convergenceAwakened:savedRoots.convergenceAwakened || awaken, primaryId:selectedRoot ?? savedRoots.primaryId,
          rootIds:allowRoots ? [...savedRoots.rootIds, ...incoming.spiritRoots.rootIds] : savedRoots.rootIds}
        : incoming.spiritRoots;
      const {player, location} = restorePlayer({...incoming, spiritRoots:roots});
      const progress = snapshotPlayer(player, location);
      runSqlite(db,saveRank(id,player));
      runSqlite(db,syncMarketLocks(id,player,boundGifts));
      const {tier, cultivation, currency, equipment, skills, journeys, spiritRoots} = progress;
      const stored = scaleStoredLocation(location);
      insertCharacter.run(id, revision, tier, cultivation.progress, cultivation.breakthroughCount,
        cultivation.breakthroughPills, currency.linhThach, stored?.map ?? null, stored?.x ?? null, stored?.y ?? null);
      for (const clear of clearProgress) clear.run(id);
      for (const [material, quantity] of inventoryRows(equipment)) {
        if (quantity) insertMaterial.run(id, material, quantity);
      }
      const slots = new Map(Object.entries(equipment.equipped).map(([slot, item]) => [item, slot]));
      for (const item of equipment.inventory) insertEquipment.run(id, item, equipment.enhancements[item] ?? 0, slots.get(item) ?? null);
      for (const skill of skills.learned) {
        const index = skills.slots.indexOf(skill);
        insertSkill.run(id, skill, index === -1 ? null : index + 1);
      }
      for (const [map, objective] of questRows(journeys, cultivation.initiation, spiritRoots, skills.sword, progress.tower)) insertQuest.run(id, map, objective);
      if (spiritRoots.awakened && (!savedRoots.awakened || allowRoots)) {
        for (const [index, rootId] of spiritRoots.rootIds.entries()) {
          if (!savedRoots.rootIds.includes(rootId)) insertRoot.run(id, rootId, index + 1);
        }
      }
    }

    function readAccount({id, username}) {
        const character = characterFor.get(id);
        const appearance = appearanceFor.get(id) ?? (character ? {...startingAppearance, legacy:true} : null);
        if (!character) return {username, character:appearance, revision:0, progress:null};
        const items = equipmentFor.all(id);
        const skills = skillsFor.all(id);
        const quests = questsFor.all(id);
        const progress = {
          tier:character.tier,
          cultivation:{progress:character.cultivation, breakthroughCount:character.breakthroughs, breakthroughPills:character.pills},
          currency:{linhThach:character.spirit_stones},
          equipment:{
            inventory:items.map(({item}) => item),
            ...readInventory(materialsFor.all(id)),
            equipped:Object.fromEntries(items.filter(({slot}) => slot !== null).map(({item,slot}) => [slot,item])),
            enhancements:Object.fromEntries(items.filter(({enhancement}) => enhancement > 0).map(({item,enhancement}) => [item,enhancement]))
          },
          skills:readSkills(skills, quests),
          ...readTower(quests),
          spiritRoots:readSpiritRoots(rootsFor.all(id), quests),
          journeys:readQuests(quests),
          location:character.map === null ? undefined : scaleStoredLocation({map:character.map,x:character.x,y:character.y},true)
        };
        return {username, character:appearance, revision:character.revision, progress};
    }
    const publicAccount = account => transaction(() => readAccount(account), true);

    const imported = db.prepare('SELECT name FROM migrations WHERE name = ?');
    if (!trialName && legacyFile && !imported.get(legacyMigration)) {
      let legacy;
      try {
        legacy = JSON.parse(await readFile(legacyFile, 'utf8'));
        if (!Array.isArray(legacy)) throw new Error('Invalid legacy account file.');
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
      if (legacy) transaction(() => {
        if (imported.get(legacyMigration)) return;
        for (const record of legacy) {
          if (lookup.get(record.username)) continue;
          const id = insertAccount.run(record.username, record.salt, record.passwordHash).lastInsertRowid;
          if (record.progress) writeProgress(id, record.revision, {...record.progress,location:scaleStoredLocation(record.progress.location,true)});
          if (record.session?.expires > Date.now()) putSession.run(id, record.session.hash, record.session.expires);
        }
        db.prepare('INSERT INTO migrations VALUES (?)').run(legacyMigration);
      });
    }

    // The admin instance has no writable handle to the on-disk database.
    let trialId,original;
    if (trialName) {
      const source=new DatabaseSync(file,{readOnly:true});
      try {
        trialId=source.prepare('SELECT account_id FROM character_appearances WHERE name=?').get(trialName)?.account_id;
        if (!trialId) throw Error('Không tìm thấy nhân vật thử nghiệm.');
        for(const table of ['accounts','sessions','character_appearances','characters','inventory','equipment','skills','spirit_roots','quest_progress']) {
          const column=table==='accounts'?'id':'account_id';
          for(const row of source.prepare('SELECT * FROM '+table+' WHERE '+column+'=?').all(trialId)) {
            const values=Object.values(row);
            db.prepare('INSERT INTO '+table+' VALUES ('+values.map(()=>'?').join(',')+')').run(...values);
          }
        }
      } finally {source.close();}
      original=readAccount({id:trialId});
      if (!original.progress) throw Error('Nhân vật chưa có tiến độ.');
      const p=normalize(original.progress);
      const first=grantTrial(grantTrial(p,{action:'artifacts'}),{action:'tier',tier:'truc-co-1'});
      writeProgress(trialId,original.revision+1,first);
    }
    function normalize(progress) {
      const {player,location}=restorePlayer(progress);
      return snapshotPlayer(player,location);
    }
    function administer(hash,tab,body) {
      return transaction(()=>{
        const account=session.get(hash,Date.now());
        if (!trialId || !account || account.id!==trialId || !tab || !allowed(trialId,hash,tab)) return {status:403};
        const saved=readAccount(account);
        if (saved.revision!==body.revision) return {status:409};
        const progress=body.action==='reset' ? normalize(original.progress) : grantTrial(normalize(saved.progress),body);
        if (!progress) return {status:400};
        db.prepare('DELETE FROM spirit_roots WHERE account_id=?').run(trialId);
        deletePlay.run(trialId);
        writeProgress(trialId,saved.revision+1,progress);
        return {status:200,revision:saved.revision+1,progress:readAccount(account).progress};
      });
    }
    return {
      ...(trialId && {trialId,administer}),
      lookup:username => lookup.get(username),
      authenticated:hash => session.get(hash, Date.now()),
      publicAccount,
      social:(id,args)=>transaction(()=>runSqlite(db,socialQuery(id,args))),
      socialAccount(id) {
        const account=db.prepare('select id,username from accounts where id=?').get(id);
        return account && publicAccount(account);
      },
      async play(hash,tab,action,confirmedAt,details) {
        return transaction(() => {
          const now=Date.now(), account=session.get(hash,now);
          if (!account) return {status:401};
          const previous=playFor(account.id);
          if (action==='verify') return {status:allowed(account.id,hash,tab)?200:423};
          if (action==='pulse' && previous?.started===undefined && ownsPlay(previous,hash,tab,now)) {
            putPlay.run(account.id,JSON.stringify({...previous,seen:now}));
            return {status:200};
          }
          const saved=readAccount(account);
          const result=applyPlayAction(previous,saved,{accountId:account.id,hash,tab,action,now,health:healthFor.get(account.id),confirmedAt,details});
          if (result.status!==200 || !result.view) return result;
          const revision=saved.revision+(result.progress && progressActions.has(action)?1:0);
          if (result.progress) writeProgress(account.id,revision,result.progress,{
            allowRoots:result.view.changed && newRootActions.has(action),
            awaken:action==='awaken-convergence' && result.view.changed,
            selectedRoot:action === 'select-primary-root' && result.view.changed ? result.progress.spiritRoots.primaryId : undefined
          });
          if (result.state) putPlay.run(account.id,JSON.stringify(result.state));
          else deletePlay.run(account.id);
          runSqlite(db,recordPlayDaily(account.id,action,result,details,now));
          return {status:200,revision,view:result.view,previous,account};
        });
      },
      readHealth(accountId) {
        const health = healthFor.get(accountId);
        return health ? {...health} : null;
      },
      saveLocation(accountId, location) {
        const {map,x,y}=scaleStoredLocation(location);
        putLocation.run(map, x, y, accountId);
      },
      saveHealth(accountId, {hp, deadUntil, hurtAt, lastCombatAt}) {
        putHealth.run(accountId, hp, deadUntil, hurtAt, lastCombatAt);
      },
      openSession(username, registration, hash, expires) {
        return transaction(() => {
          let account = lookup.get(username);
          if (registration) {
            if (account) return;
            insertAccount.run(username, registration.salt, registration.passwordHash);
            account = lookup.get(username);
          }
          putSession.run(account.id, hash, expires);
          return account;
        });
      },
      closeSession:hash => deleteSession.run(hash),
      createCharacter(hash, {name, appearance, skin='default'}, tab) {
        return transaction(() => {
          const account = session.get(hash, Date.now());
          if (!account) return {status:401};
          if (!allowed(account.id,hash,tab)) return {status:423};
          const existing = appearanceFor.get(account.id);
          if (existing?.name === name && existing.appearance === appearance) return {status:200, character:existing};
          if (existing || revisionFor.get(account.id)) return {status:409};
          insertAppearance.run(account.id, name, appearance, skin);
          return {status:201, character:appearanceFor.get(account.id)};
        });
      },
      setCharacterSkin(hash, skin, tab) {
        return transaction(() => {
          const account = session.get(hash, Date.now());
          if (!account) return {status:401};
          if (!allowed(account.id,hash,tab)) return {status:423};
          let character = appearanceFor.get(account.id);
          // Tài khoản cũ (có tiến độ từ trước khi có bảng ngoại hình) chưa có dòng ngoại hình: tạo dòng mặc định rồi mới đổi skin.
          if (!character && revisionFor.get(account.id)) {
            insertAppearance.run(account.id, startingAppearance.name, startingAppearance.appearance, startingAppearance.skin);
            character = appearanceFor.get(account.id);
          }
          if (!character || !isCharacterSkin(character.appearance, skin)) return {status:400};
          updateSkin.run(skin, account.id);
          return {status:200, character:{...character, skin}};
        });
      },
      purgeLoot:now=>transaction(()=>runSqlite(db,purgeLoot(now))),
      rewardPvpVictory:(...args)=>transaction(()=>runSqlite(db,rewardPvpVictory(...args))),
      rewardHuntDefeat: (...args) => transaction(()=>runSqlite(db,rewardHuntDefeat(...args))),
      rewardTideScrolls: (...args) => transaction(()=>runSqlite(db,rewardTideScrolls(...args))),
      readCranePending: (id,birdId) => runSqlite(db,readCranePending(id,birdId)),
      recordCraneLanding: (...args) => transaction(()=>runSqlite(db,recordCraneLanding(...args))),
      rewardBatDefeat: (...args) => transaction(()=>runSqlite(db,rewardBatDefeat(...args))),
      settleIceDungeon: (runId,ids,now) => transaction(()=>runSqlite(db,settleIceDungeon(runId,ids,now,trialId))),
      persistBossLoot: (...args) => transaction(()=>runSqlite(db,persistBossLoot(...args))),
      loot(hash,tab,command) {
        try { return transaction(()=>{
          const account=session.get(hash,Date.now());
          if (!account) return {status:401};
          if (!allowed(account.id,hash,tab)) return {status:423};
          if (!command) return {status:200,...runSqlite(db,lootView(account.id))};
          const saved=readAccount(account);
          const result=runSqlite(db,applyLoot(account.id,saved,command,Date.now()));
          if (result.status!==200) return result;
          const revision=saved.revision+1;
          writeProgress(account.id,revision,result.progress);
          verifyLootCommit(command);
          return {...result,revision};
        }); } catch (error) { return lootTransactionError(error); }
      },
      market(hash,tab,command,now=Date.now()) {
        return transaction(()=>{
          const account=session.get(hash,now);
          if (!account) return {status:401};
          if (!allowed(account.id,hash,tab)) return {status:423};
          if (command?.action==='mail') return runSqlite(db,marketMail(account.id,now,command.read));
          if (command==='notice') return runSqlite(db,marketNotice(account.id,now));
          const saved=readAccount(account);
          const result=runSqlite(db,market(account.id,saved,command,now));
          if (!result.progress) return result;
          const revision=saved.revision+1;
          writeProgress(account.id,revision,result.progress);
          return {...result,revision};
        });
      },
      daily(hash,tab,command,now=Date.now()) {
        return transaction(()=>{
          const account=session.get(hash,now);
          if (!account) return {status:401};
          if (!allowed(account.id,hash,tab)) return {status:423};
          const saved=readAccount(account);
          if (!command) return runSqlite(db,dailyView(account.id,saved,now));
          const result=runSqlite(db,applyDaily(account.id,saved,command,now));
          if (result.status!==200) return result;
          const revision=saved.revision+1;
          writeProgress(account.id,revision,result.progress,{boundGifts:command.action==='checkin'?result.result.gifts:[]});
          return {...result,revision};
        });
      },
      equippedAchievement: id => chosenAchievement.get(id),
      tower(id,command,now=Date.now()) {
        return transaction(()=>{
          const account=db.prepare('select id, username from accounts where id=?').get(id);
          if(!account) return {ok:false,message:'Không tìm thấy tài khoản.'};
          const saved=readAccount(account);
          const result=runSqlite(db,settleTower(id,saved,command,now));
          if(result.ok && result.revision>saved.revision) writeProgress(id,result.revision,result.progress);
          return result;
        });
      },
      dungeonRun: (id,dungeonId) => runSqlite(db,findDungeonRun(id,dungeonId)),
      enterDungeonRun: (runId,accountId,now) => transaction(()=>runSqlite(db,enterDungeonRun(runId,accountId,now))),
      loadWorldBoss: id => runSqlite(db,loadWorldBoss(id)),
      saveWorldBoss: (id,state,now) => runSqlite(db,saveWorldBoss(id,state,now)),
      addWorldBossDamage: (id,lifeId,entries) => transaction(() => runSqlite(db,addWorldBossDamage(id,lifeId,entries))),
      loadWorldBossResult: id => runSqlite(db,loadWorldBossResult(id)),
      worldBossContributions: (id,lifeId,options) => runSqlite(db,worldBossContributions(id,lifeId,options)),
      leaveDungeonRun: (runId,accountId,now) => transaction(()=>runSqlite(db,leaveDungeonRun(runId,accountId,now,trialId))),
      eliminateDungeonRun: (runId,accountId,now) => transaction(()=>runSqlite(db,eliminateDungeonRun(runId,accountId,now,trialId))),
      finishDungeonRun: (id,now) => runSqlite(db,finishDungeonRun(id,now)),
      saveDungeonPosition: (id,accountId,position) => runSqlite(db,saveDungeonPosition(id,accountId,position)),
      partyDungeons(hash,tab,command) {
        return transaction(() => {
          const account=session.get(hash,Date.now());
          if (!account) return {status:401};
          if (!allowed(account.id,hash,tab)) return {status:423};
          if (!appearanceFor.get(account.id) && !revisionFor.get(account.id)) return {status:409};
          const view=runSqlite(db,managePartyDungeons(account.id,command));
          if(trialId && account.id===trialId && view.items){
            for(const item of view.items)item.unlimited=true;
          }
          return view;
        });
      },
      achievements(hash, tab, id) {
        return transaction(() => {
          const account = session.get(hash, Date.now());
          if (!account) return {status:401};
          if (!allowed(account.id, hash, tab)) return {status:423};
          if (!appearanceFor.get(account.id) && !revisionFor.get(account.id)) return {status:409};
          if (id === undefined) return {status:200, items:titleList(publicAchievements.all(account.id)), equipped:chosenAchievement.get(account.id) ?? null};
          const equipped = id === null ? null : eligibleAchievement.get(id, account.id);
          if (id !== null && !equipped) return {status:400};
          if (equipped) setAchievement.run(account.id, equipped.id);
          else clearAchievement.run(account.id);
          return {status:200, equipped, username:account.username};
        });
      },
      awardWolf(id, encounter,now=Date.now(),rank=0) {
        return transaction(() => {
          const saved = readAccount({id});
          if (!saved.progress) return;
          if (!putWolfVictory.run(id,encounter).changes) return saved.progress.journeys[wolfRewardKey];
          if (!runSqlite(db,putLoot(id,'wolf:'+encounter,'tuyet-lang',now,undefined,{markerOnly:true}))) return;
          const result = awardWolf(saved, encounter,rank);
          if (result?.progress) writeProgress(id,saved.revision,result.progress);
          return result?.receipt;
        });
      },
      save(hash, expectedRevision, progress, tab, {trusted = false, swordLocked = false} = {}) {
        return transaction(() => {
          const account = session.get(hash, Date.now());
          if (!account) return {status:401};
          if (!allowed(account.id,hash,tab)) return {status:423};
          const revision = revisionFor.get(account.id)?.revision ?? 0;
          if (revision !== expectedRevision) return {status:409};
          const saved = readAccount(account).progress;
          const updated = preserveWolfReward(saved,progress);
          // Máy chủ tự tính (chế tạo, bán) thì tin; bản lưu từ trình duyệt phải qua kiểm tra.
          const guarded = trusted ? {progress:updated, notes:[]} : guardProgress(saved, updated, account.id, {swordLocked});
          if (guarded.notes.length) console.warn('Bản lưu bị cắt phần không hợp lệ', account.username, guarded.notes.join(' | '));
          writeProgress(account.id, revision + 1, trusted && !tab ? updated : protectCultivation(saved, guarded.progress));
          return {status:200, revision:revision + 1, ...progressCorrections(guarded)};
        });
      },
      close:() => db.close()
    };
  } catch (error) {
    db.close();
    throw error;
  }
}
