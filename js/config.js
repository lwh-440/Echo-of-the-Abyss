// ============================================================
// 深渊回响 - 游戏常量与平衡数据配置文件
// ============================================================

// === 渲染常量 ===
const TILE_SIZE = 40;
const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
const PLAY_AREA_X = 60;
const PLAY_AREA_Y = 60;
const PLAY_WIDTH = 960;
const PLAY_HEIGHT = 600;

// === 图块类型 ===
const TILE = {
  WALL: 0, FLOOR: 1, DOOR: 2, WATER: 3, CHEST: 4,
  FOUNTAIN: 5, SHOP: 6, STAIRS: 7, BOSS_WALL: 8,
  SHOP_PORTAL: 9, RETURN_PORTAL: 10, ROOM_WALL: 11,
};

// === 房间类型 ===
const ROOM_TYPE = {
  COMBAT: 'combat', TREASURE: 'treasure', FOUNTAIN: 'fountain',
  SHOP: 'shop', BOSS: 'boss', START: 'start', ELITE: 'elite', REST: 'rest',
};

// === 楼层循环常量 ===
const SMALL_CYCLE_LENGTH = 5;
const BIG_CYCLE_LENGTH = 16;
const SMALL_CYCLES_PER_BIG = 3;

// === 稀有度 ===
const RARITY = {
  COMMON: 'common', UNCOMMON: 'uncommon', RARE: 'rare',
  EPIC: 'epic', LEGENDARY: 'legendary', ANCIENT: 'ancient',
};

const RARITY_COLOR = {
  common: '#aaaaaa', uncommon: '#55cc55', rare: '#5599ff',
  epic: '#aa55ff', legendary: '#ffaa00', ancient: '#ff6644',
};

const RARITY_MULT = { common: 1, uncommon: 1.3, rare: 1.7, epic: 2.2, legendary: 3.0, ancient: 4.5 };

// === 装备部位 ===
const EQUIP_SLOTS = ['weapon', 'offhand', 'helmet', 'chest', 'boots', 'accessory'];
const SLOT_NAMES = {
  weapon: '武器', offhand: '副手', helmet: '头盔',
  chest: '胸甲', boots: '靴子', accessory: '饰品',
};

// === 职业定义 ===
const CLASSES = {
  warrior: {
    name: '战士', desc: '高血高防，近战猛将',
    base: { hp: 150, attack: 12, defense: 8, critRate: 0.05, dodgeRate: 0.05, speed: 140 },
    hpPerLevel: 15, atkPerLevel: 3, defPerLevel: 2.5,
    color: '#dd4444',
  },
  ranger: {
    name: '游侠', desc: '高暴击高闪避，远程射手',
    base: { hp: 100, attack: 10, defense: 4, critRate: 0.25, dodgeRate: 0.15, speed: 170 },
    hpPerLevel: 10, atkPerLevel: 3.5, defPerLevel: 1.5,
    color: '#44dd44',
  },
  mage: {
    name: '法师', desc: '高魔力范围伤害，身板脆弱',
    base: { hp: 80, attack: 15, defense: 3, critRate: 0.10, dodgeRate: 0.08, speed: 150 },
    hpPerLevel: 8, atkPerLevel: 4.5, defPerLevel: 1,
    color: '#4488ff',
  },
};

// ============================================================
// 怪物系列系统 - 每个大循环随机选择一个系列
// 系列ID: undead / elemental / shadow / corrupted
// ============================================================
const MONSTER_SERIES = {};

// ---------- 系列1: 亡灵军团 ----------
MONSTER_SERIES.undead = {
  id: 'undead',
  name: '亡灵军团',
  theme: '骨、魂、诅咒',
  normalMonsters: [
    { id: 'u_skel', name: '骷髅兵', base: { hp: 40, attack: 7, defense: 3, critRate: 0.04, dodgeRate: 0.06, speed: 75 }, exp: 13, gold: { min: 2, max: 5 }, color: '#ddddcc', size: 0.85, skill: { name: '骨盾', chance: 0.15, desc: '格挡攻击减少50%伤害' } },
    { id: 'u_skel_mage', name: '骷髅法师', base: { hp: 35, attack: 15, defense: 2, critRate: 0.10, dodgeRate: 0.06, speed: 70 }, exp: 20, gold: { min: 3, max: 6 }, color: '#7744cc', size: 0.8, skill: { name: '诅咒', chance: 0.18, desc: '诅咒降低目标攻击力20%' } },
    { id: 'u_ghost', name: '幽灵', base: { hp: 30, attack: 10, defense: 1, critRate: 0.12, dodgeRate: 0.25, speed: 95 }, exp: 16, gold: { min: 2, max: 4 }, color: '#aa88ff', size: 0.75, skill: { name: '穿体', chance: 0.20, desc: '穿透防御造成真实伤害' } },
    { id: 'u_banshee', name: '女妖', base: { hp: 38, attack: 12, defense: 2, critRate: 0.08, dodgeRate: 0.20, speed: 90 }, exp: 18, gold: { min: 3, max: 5 }, color: '#8866cc', size: 0.8, skill: { name: '哀嚎', chance: 0.14, desc: '哀嚎造成范围精神伤害' } },
    { id: 'u_ghoul', name: '食尸鬼', base: { hp: 55, attack: 9, defense: 4, critRate: 0.06, dodgeRate: 0.08, speed: 80 }, exp: 17, gold: { min: 3, max: 5 }, color: '#778855', size: 0.9, skill: { name: '吞噬', chance: 0.12, desc: '攻击恢复伤害30%HP' } },
    { id: 'u_wraith', name: '缚灵', base: { hp: 42, attack: 11, defense: 2, critRate: 0.07, dodgeRate: 0.18, speed: 85 }, exp: 19, gold: { min: 3, max: 6 }, color: '#9988dd', size: 0.8, skill: { name: '灵魂锁链', chance: 0.13, desc: '链接目标造成持续伤害' } },
    { id: 'u_necro', name: '死灵术士', base: { hp: 48, attack: 16, defense: 3, critRate: 0.09, dodgeRate: 0.05, speed: 72 }, exp: 24, gold: { min: 4, max: 7 }, color: '#553388', size: 0.85, skill: { name: '灵魂吸取', chance: 0.16, desc: '吸取目标HP恢复自身' } },
    { id: 'u_bone_drake', name: '骨龙幼崽', base: { hp: 65, attack: 13, defense: 5, critRate: 0.08, dodgeRate: 0.04, speed: 65 }, exp: 25, gold: { min: 5, max: 8 }, color: '#ccccbb', size: 1.05, skill: { name: '骨刺', chance: 0.18, desc: '发射骨刺造成穿刺伤害' } },
    { id: 'u_zombie', name: '僵尸', base: { hp: 75, attack: 8, defense: 6, critRate: 0.03, dodgeRate: 0.02, speed: 50 }, exp: 15, gold: { min: 3, max: 5 }, color: '#667744', size: 1.0, skill: { name: '腐肉再生', chance: 0.20, desc: '恢复自身15%最大HP' } },
    { id: 'u_vengeful', name: '怨灵', base: { hp: 40, attack: 14, defense: 1, critRate: 0.11, dodgeRate: 0.22, speed: 100 }, exp: 22, gold: { min: 4, max: 6 }, color: '#bb77cc', size: 0.75, skill: { name: '怨念缠绕', chance: 0.15, desc: '怨念缠绕使目标减速40%' } },
    { id: 'u_bone_archer', name: '骸骨射手', base: { hp: 42, attack: 11, defense: 2, critRate: 0.14, dodgeRate: 0.10, speed: 80 }, exp: 18, gold: { min: 3, max: 6 }, color: '#ccccaa', size: 0.8, skill: { name: '骨箭', chance: 0.15, desc: '精准射击造成1.5倍伤害' } },
    { id: 'u_death_knight', name: '亡灵骑士', base: { hp: 70, attack: 14, defense: 7, critRate: 0.07, dodgeRate: 0.05, speed: 72 }, exp: 26, gold: { min: 5, max: 8 }, color: '#776655', size: 0.95, skill: { name: '亡者冲锋', chance: 0.14, desc: '冲锋造成额外伤害' } },
    { id: 'u_shade', name: '幽魂刺客', base: { hp: 45, attack: 16, defense: 2, critRate: 0.18, dodgeRate: 0.28, speed: 120 }, exp: 26, gold: { min: 4, max: 7 }, color: '#332244', size: 0.7, skill: { name: '幽魂步', chance: 0.20, desc: '暗影步法提高闪避' } },
    { id: 'u_tomb_guard', name: '墓穴守卫', base: { hp: 85, attack: 10, defense: 9, critRate: 0.04, dodgeRate: 0.03, speed: 55 }, exp: 22, gold: { min: 4, max: 7 }, color: '#887766', size: 1.05, skill: { name: '墓穴守护', chance: 0.18, desc: '进入防御姿态减伤30%' } },
    { id: 'u_soul_collector', name: '灵魂收集者', base: { hp: 50, attack: 17, defense: 3, critRate: 0.10, dodgeRate: 0.08, speed: 75 }, exp: 28, gold: { min: 5, max: 9 }, color: '#6644aa', size: 0.85, skill: { name: '灵魂收割', chance: 0.15, desc: '收割灵魂造成额外暗影伤害' } },
    { id: 'u_pale_knight', name: '苍白骑士', base: { hp: 78, attack: 15, defense: 8, critRate: 0.08, dodgeRate: 0.06, speed: 68 }, exp: 28, gold: { min: 6, max: 9 }, color: '#ddddee', size: 1.0, skill: { name: '苍白光环', chance: 0.12, desc: '光环降低周围敌人防御' } },
    { id: 'u_skel_general', name: '骷髅将军', base: { hp: 90, attack: 16, defense: 10, critRate: 0.09, dodgeRate: 0.04, speed: 65 }, exp: 30, gold: { min: 6, max: 10 }, color: '#bbaa88', size: 1.1, skill: { name: '亡灵号令', chance: 0.15, desc: '提升附近亡灵怪物攻击力' } },
  ],
  eliteMonsters: [
    { id: 'ue_bone_giant', name: '骸骨巨人', base: { hp: 160, attack: 22, defense: 14, critRate: 0.08, dodgeRate: 0.02, speed: 50 }, exp: 55, gold: { min: 10, max: 18 }, color: '#ccbb99', size: 1.4, skill: { name: '骨墙', chance: 0.22, desc: '召唤骨墙格挡伤害' } },
    { id: 'ue_death_rider', name: '死亡骑士', base: { hp: 140, attack: 26, defense: 12, critRate: 0.10, dodgeRate: 0.06, speed: 70 }, exp: 60, gold: { min: 12, max: 20 }, color: '#665544', size: 1.3, skill: { name: '死亡冲锋', chance: 0.20, desc: '死亡冲锋造成大量伤害' } },
    { id: 'ue_banshee_queen', name: '女妖之王', base: { hp: 110, attack: 28, defense: 6, critRate: 0.12, dodgeRate: 0.18, speed: 85 }, exp: 65, gold: { min: 12, max: 20 }, color: '#9966dd', size: 1.25, skill: { name: '死亡哀嚎', chance: 0.24, desc: '死亡哀嚎造成全屏伤害' } },
    { id: 'ue_arch_necro', name: '亡灵大法师', base: { hp: 120, attack: 30, defense: 8, critRate: 0.11, dodgeRate: 0.07, speed: 68 }, exp: 68, gold: { min: 14, max: 22 }, color: '#442277', size: 1.2, skill: { name: '灵魂风暴', chance: 0.22, desc: '释放灵魂风暴范围攻击' } },
    { id: 'ue_abyss_ghost', name: '深渊幽灵', base: { hp: 100, attack: 25, defense: 4, critRate: 0.15, dodgeRate: 0.30, speed: 100 }, exp: 58, gold: { min: 10, max: 18 }, color: '#5533aa', size: 1.15, skill: { name: '深渊穿体', chance: 0.25, desc: '穿透造成高额真实伤害' } },
    { id: 'ue_undead_drake', name: '亡灵龙', base: { hp: 180, attack: 28, defense: 15, critRate: 0.09, dodgeRate: 0.03, speed: 58 }, exp: 70, gold: { min: 15, max: 24 }, color: '#bbbbaa', size: 1.5, skill: { name: '骨龙吐息', chance: 0.20, desc: '喷吐骨焰造成持续伤害' } },
    { id: 'ue_death_lord', name: '死灵领主', base: { hp: 150, attack: 27, defense: 13, critRate: 0.10, dodgeRate: 0.05, speed: 62 }, exp: 62, gold: { min: 13, max: 21 }, color: '#553366', size: 1.35, skill: { name: '死灵领域', chance: 0.18, desc: '展开死灵领域削弱敌人' } },
    { id: 'ue_specter_king', name: '幽魂之王', base: { hp: 105, attack: 24, defense: 5, critRate: 0.14, dodgeRate: 0.25, speed: 95 }, exp: 64, gold: { min: 12, max: 19 }, color: '#6633bb', size: 1.2, skill: { name: '灵魂吸取·强', chance: 0.22, desc: '强力吸取目标灵魂恢复自身' } },
  ],
  bosses: [
    {
      id: 'ub_lich_lord', name: '骸骨领主',
      base: { hp: 350, attack: 20, defense: 9, critRate: 0.10, dodgeRate: 0.08, speed: 68 },
      exp: 120, gold: { min: 25, max: 35 }, color: '#ccaa88', size: 1.6,
      skills: [
        { name: '亡灵召唤', chance: 0.28, desc: '召唤3个骷髅兵助战', type: 'summon' },
        { name: '骨矛横扫', chance: 0.22, desc: '范围攻击造成伤害', type: 'aoe' },
      ],
    },
    {
      id: 'ub_soul_reaver', name: '灵魂收割者',
      base: { hp: 500, attack: 28, defense: 13, critRate: 0.13, dodgeRate: 0.10, speed: 72 },
      exp: 250, gold: { min: 45, max: 65 }, color: '#7755cc', size: 1.7,
      skills: [
        { name: '灵魂收割', chance: 0.25, desc: '收割灵魂造成巨额伤害', type: 'aoe' },
        { name: '亡者大军', chance: 0.20, desc: '召唤4个亡灵战士', type: 'summon' },
      ],
    },
    {
      id: 'ub_undying_king', name: '不死之王',
      base: { hp: 850, attack: 35, defense: 16, critRate: 0.16, dodgeRate: 0.08, speed: 75 },
      exp: 400, gold: { min: 65, max: 95 }, color: '#886644', size: 1.85,
      skills: [
        { name: '不死领域', chance: 0.30, desc: '展开不死领域持续伤害', type: 'aoe' },
        { name: '亡灵天灾', chance: 0.22, desc: '召唤5个亡灵怪物', type: 'summon' },
      ],
    },
  ],
};

// ---------- 系列2: 元素之怒 ----------
MONSTER_SERIES.elemental = {
  id: 'elemental',
  name: '元素之怒',
  theme: '火焰、冰霜、闪电',
  normalMonsters: [
    { id: 'e_fire', name: '火元素', base: { hp: 42, attack: 14, defense: 2, critRate: 0.10, dodgeRate: 0.05, speed: 80 }, exp: 20, gold: { min: 2, max: 5 }, color: '#ff6622', size: 0.8, skill: { name: '火焰爆裂', chance: 0.15, desc: '火焰爆发造成范围伤害' } },
    { id: 'e_ice', name: '冰元素', base: { hp: 48, attack: 9, defense: 5, critRate: 0.06, dodgeRate: 0.05, speed: 65 }, exp: 18, gold: { min: 2, max: 5 }, color: '#88ccff', size: 0.85, skill: { name: '冰霜新星', chance: 0.16, desc: '释放冰霜冻结周围敌人' } },
    { id: 'e_thunder', name: '雷元素', base: { hp: 38, attack: 16, defense: 2, critRate: 0.14, dodgeRate: 0.12, speed: 100 }, exp: 22, gold: { min: 3, max: 6 }, color: '#ffff44', size: 0.75, skill: { name: '闪电链', chance: 0.15, desc: '连锁闪电弹射伤害' } },
    { id: 'e_wind', name: '风元素', base: { hp: 35, attack: 10, defense: 1, critRate: 0.08, dodgeRate: 0.35, speed: 120 }, exp: 18, gold: { min: 2, max: 4 }, color: '#aaffdd', size: 0.7, skill: { name: '风暴之眼', chance: 0.14, desc: '风暴提高闪避和速度' } },
    { id: 'e_magma', name: '熔岩怪', base: { hp: 65, attack: 13, defense: 6, critRate: 0.06, dodgeRate: 0.02, speed: 55 }, exp: 22, gold: { min: 3, max: 6 }, color: '#ff4400', size: 0.95, skill: { name: '熔岩护盾', chance: 0.16, desc: '熔岩护盾反弹伤害' } },
    { id: 'e_ice_beast', name: '冰晶兽', base: { hp: 55, attack: 10, defense: 7, critRate: 0.05, dodgeRate: 0.04, speed: 58 }, exp: 20, gold: { min: 3, max: 6 }, color: '#aaddff', size: 0.9, skill: { name: '冰晶碎片', chance: 0.18, desc: '发射冰晶碎片穿刺攻击' } },
    { id: 'e_thunder_bird', name: '雷鸟', base: { hp: 40, attack: 15, defense: 3, critRate: 0.13, dodgeRate: 0.20, speed: 110 }, exp: 24, gold: { min: 4, max: 7 }, color: '#ffee44', size: 0.8, skill: { name: '雷霆一击', chance: 0.16, desc: '雷霆一击造成高伤害' } },
    { id: 'e_sand', name: '沙暴元素', base: { hp: 50, attack: 11, defense: 4, critRate: 0.07, dodgeRate: 0.15, speed: 75 }, exp: 19, gold: { min: 3, max: 5 }, color: '#ccaa66', size: 0.85, skill: { name: '沙暴', chance: 0.14, desc: '沙暴降低敌人命中' } },
    { id: 'e_steam', name: '蒸汽元素', base: { hp: 45, attack: 12, defense: 3, critRate: 0.09, dodgeRate: 0.18, speed: 85 }, exp: 20, gold: { min: 3, max: 5 }, color: '#cccccc', size: 0.8, skill: { name: '蒸汽喷射', chance: 0.17, desc: '蒸汽喷射造成击退和伤害' } },
    { id: 'e_lava', name: '岩浆元素', base: { hp: 70, attack: 17, defense: 5, critRate: 0.08, dodgeRate: 0.03, speed: 60 }, exp: 26, gold: { min: 5, max: 8 }, color: '#ff3300', size: 1.0, skill: { name: '岩浆喷发', chance: 0.18, desc: '喷发岩浆造成持续地面伤害' } },
    { id: 'e_blizzard', name: '暴风雪元素', base: { hp: 52, attack: 14, defense: 4, critRate: 0.07, dodgeRate: 0.08, speed: 70 }, exp: 23, gold: { min: 4, max: 7 }, color: '#bbddff', size: 0.9, skill: { name: '暴风雪', chance: 0.17, desc: '暴风雪范围减速和伤害' } },
    { id: 'e_plasma', name: '电浆元素', base: { hp: 36, attack: 18, defense: 1, critRate: 0.16, dodgeRate: 0.14, speed: 105 }, exp: 25, gold: { min: 4, max: 7 }, color: '#dd44ff', size: 0.7, skill: { name: '电浆球', chance: 0.15, desc: '发射电浆球造成高额伤害' } },
    { id: 'e_flame_golem', name: '火焰魔像', base: { hp: 80, attack: 15, defense: 8, critRate: 0.05, dodgeRate: 0.02, speed: 48 }, exp: 26, gold: { min: 5, max: 9 }, color: '#ee5500', size: 1.1, skill: { name: '火焰冲撞', chance: 0.16, desc: '火焰冲撞造成范围伤害' } },
    { id: 'e_frost_giant', name: '冰霜巨人', base: { hp: 90, attack: 13, defense: 10, critRate: 0.04, dodgeRate: 0.02, speed: 45 }, exp: 28, gold: { min: 5, max: 9 }, color: '#99ccff', size: 1.2, skill: { name: '冰霜践踏', chance: 0.15, desc: '冰霜践踏定身周围敌人' } },
    { id: 'e_thunder_caller', name: '雷鸣使者', base: { hp: 58, attack: 19, defense: 4, critRate: 0.11, dodgeRate: 0.09, speed: 72 }, exp: 27, gold: { min: 5, max: 8 }, color: '#ffcc00', size: 0.85, skill: { name: '雷鸣', chance: 0.17, desc: '雷鸣造成眩晕和伤害' } },
    { id: 'e_gale_eagle', name: '烈风鹰', base: { hp: 40, attack: 13, defense: 2, critRate: 0.12, dodgeRate: 0.30, speed: 130 }, exp: 24, gold: { min: 4, max: 6 }, color: '#bbddbb', size: 0.75, skill: { name: '烈风斩', chance: 0.16, desc: '烈风斩造成穿透伤害' } },
    { id: 'e_scorch', name: '灼热之灵', base: { hp: 46, attack: 16, defense: 2, critRate: 0.09, dodgeRate: 0.10, speed: 82 }, exp: 21, gold: { min: 3, max: 6 }, color: '#ff8844', size: 0.8, skill: { name: '灼热光环', chance: 0.12, desc: '灼热光环持续灼烧周围' } },
    { id: 'e_frigid', name: '极寒之灵', base: { hp: 50, attack: 11, defense: 4, critRate: 0.07, dodgeRate: 0.06, speed: 68 }, exp: 20, gold: { min: 3, max: 5 }, color: '#88bbee', size: 0.8, skill: { name: '极寒光环', chance: 0.12, desc: '极寒光环持续减速周围' } },
  ],
  eliteMonsters: [
    { id: 'ee_flame_bringer', name: '烈焰使者', base: { hp: 130, attack: 30, defense: 8, critRate: 0.10, dodgeRate: 0.06, speed: 70 }, exp: 62, gold: { min: 12, max: 20 }, color: '#ff4400', size: 1.3, skill: { name: '烈焰风暴', chance: 0.22, desc: '烈焰风暴范围攻击' } },
    { id: 'ee_frost_lord', name: '冰霜领主', base: { hp: 150, attack: 22, defense: 14, critRate: 0.08, dodgeRate: 0.04, speed: 55 }, exp: 58, gold: { min: 10, max: 18 }, color: '#6699dd', size: 1.35, skill: { name: '冰封万里', chance: 0.20, desc: '冰封万里范围冻结' } },
    { id: 'ee_thunder_king', name: '雷电之王', base: { hp: 110, attack: 32, defense: 6, critRate: 0.13, dodgeRate: 0.14, speed: 88 }, exp: 66, gold: { min: 14, max: 22 }, color: '#ffdd00', size: 1.25, skill: { name: '雷暴', chance: 0.24, desc: '雷暴造成连锁闪电伤害' } },
    { id: 'ee_storm_master', name: '风暴之主', base: { hp: 115, attack: 26, defense: 7, critRate: 0.09, dodgeRate: 0.22, speed: 95 }, exp: 60, gold: { min: 12, max: 19 }, color: '#88ddcc', size: 1.2, skill: { name: '飓风', chance: 0.20, desc: '飓风造成击退和伤害' } },
    { id: 'ee_magma_giant', name: '熔岩巨人', base: { hp: 170, attack: 28, defense: 15, critRate: 0.07, dodgeRate: 0.02, speed: 45 }, exp: 68, gold: { min: 15, max: 24 }, color: '#cc3300', size: 1.45, skill: { name: '熔岩地狱', chance: 0.18, desc: '创造熔岩地狱持续伤害' } },
    { id: 'ee_ice_dragon', name: '冰龙', base: { hp: 160, attack: 27, defense: 13, critRate: 0.08, dodgeRate: 0.04, speed: 60 }, exp: 70, gold: { min: 15, max: 25 }, color: '#aaddff', size: 1.5, skill: { name: '冰霜吐息', chance: 0.20, desc: '冰霜吐息造成范围伤害和减速' } },
    { id: 'ee_thunder_dragon', name: '雷龙', base: { hp: 145, attack: 30, defense: 10, critRate: 0.11, dodgeRate: 0.10, speed: 75 }, exp: 72, gold: { min: 16, max: 25 }, color: '#ffee55', size: 1.45, skill: { name: '雷霆吐息', chance: 0.20, desc: '雷霆吐息造成连锁电击' } },
    { id: 'ee_elemental_fusion', name: '元素融合体', base: { hp: 135, attack: 29, defense: 12, critRate: 0.12, dodgeRate: 0.08, speed: 65 }, exp: 65, gold: { min: 13, max: 21 }, color: '#ff88cc', size: 1.3, skill: { name: '元素爆发', chance: 0.22, desc: '四元素爆发造成大量伤害' } },
  ],
  bosses: [
    {
      id: 'eb_fire_demon', name: '炎魔',
      base: { hp: 400, attack: 26, defense: 10, critRate: 0.12, dodgeRate: 0.05, speed: 70 },
      exp: 140, gold: { min: 30, max: 40 }, color: '#ff4400', size: 1.7,
      skills: [
        { name: '熔岩喷发', chance: 0.28, desc: '喷发熔岩造成范围伤害', type: 'aoe' },
        { name: '召唤火元素', chance: 0.22, desc: '召唤3个火元素', type: 'summon' },
      ],
    },
    {
      id: 'eb_frost_queen', name: '冰霜女王',
      base: { hp: 550, attack: 30, defense: 14, critRate: 0.10, dodgeRate: 0.08, speed: 65 },
      exp: 280, gold: { min: 50, max: 70 }, color: '#88bbff', size: 1.75,
      skills: [
        { name: '冰封世界', chance: 0.26, desc: '全屏冰冻造成伤害', type: 'aoe' },
        { name: '召唤冰元素', chance: 0.20, desc: '召唤4个冰元素', type: 'summon' },
      ],
    },
    {
      id: 'eb_elemental_lord', name: '元素之主',
      base: { hp: 900, attack: 38, defense: 17, critRate: 0.14, dodgeRate: 0.12, speed: 72 },
      exp: 450, gold: { min: 70, max: 100 }, color: '#ff88ff', size: 1.9,
      skills: [
        { name: '元素风暴', chance: 0.30, desc: '四元素风暴全屏攻击', type: 'aoe' },
        { name: '元素分裂', chance: 0.24, desc: '分裂出4个元素生物', type: 'summon' },
      ],
    },
  ],
};

// ---------- 系列3: 暗影军团 ----------
MONSTER_SERIES.shadow = {
  id: 'shadow',
  name: '暗影军团',
  theme: '暗影、虚空、刺杀',
  normalMonsters: [
    { id: 's_assassin', name: '暗影刺客', base: { hp: 42, attack: 18, defense: 2, critRate: 0.20, dodgeRate: 0.28, speed: 125 }, exp: 26, gold: { min: 4, max: 7 }, color: '#2a0033', size: 0.7, skill: { name: '暗杀', chance: 0.18, desc: '暗影突袭造成2倍暴击伤害' } },
    { id: 's_void_walker', name: '虚空行者', base: { hp: 50, attack: 16, defense: 3, critRate: 0.10, dodgeRate: 0.15, speed: 85 }, exp: 23, gold: { min: 4, max: 7 }, color: '#330066', size: 0.8, skill: { name: '虚空弹', chance: 0.18, desc: '发射虚空能量弹无视防御' } },
    { id: 's_shadow_mage', name: '暗影法师', base: { hp: 38, attack: 17, defense: 2, critRate: 0.09, dodgeRate: 0.08, speed: 72 }, exp: 21, gold: { min: 3, max: 6 }, color: '#442288', size: 0.75, skill: { name: '暗影弹', chance: 0.17, desc: '暗影弹造成暗影伤害' } },
    { id: 's_terror_eye', name: '恐惧之眼', base: { hp: 45, attack: 13, defense: 3, critRate: 0.08, dodgeRate: 0.12, speed: 75 }, exp: 20, gold: { min: 3, max: 5 }, color: '#660044', size: 0.75, skill: { name: '恐惧凝视', chance: 0.15, desc: '恐惧目标使其无法移动' } },
    { id: 's_shadow_hunter', name: '暗影猎手', base: { hp: 48, attack: 15, defense: 3, critRate: 0.15, dodgeRate: 0.18, speed: 90 }, exp: 24, gold: { min: 4, max: 7 }, color: '#331144', size: 0.8, skill: { name: '暗影步', chance: 0.16, desc: '暗影步瞬移至目标身后' } },
    { id: 's_void_tentacle', name: '虚空触手', base: { hp: 60, attack: 12, defense: 5, critRate: 0.06, dodgeRate: 0.08, speed: 65 }, exp: 22, gold: { min: 4, max: 6 }, color: '#551188', size: 0.9, skill: { name: '虚空缠绕', chance: 0.15, desc: '虚空触手缠绕减速目标' } },
    { id: 's_shadow_warrior', name: '暗影战士', base: { hp: 65, attack: 14, defense: 7, critRate: 0.09, dodgeRate: 0.08, speed: 68 }, exp: 23, gold: { min: 4, max: 7 }, color: '#332255', size: 0.9, skill: { name: '暗影斩', chance: 0.15, desc: '暗影斩造成额外暗影伤害' } },
    { id: 's_dark_shade', name: '漆黑之影', base: { hp: 35, attack: 14, defense: 1, critRate: 0.12, dodgeRate: 0.35, speed: 105 }, exp: 20, gold: { min: 3, max: 5 }, color: '#110022', size: 0.65, skill: { name: '漆黑', chance: 0.20, desc: '遁入黑暗提高闪避' } },
    { id: 's_abyss_imp', name: '深渊魔童', base: { hp: 30, attack: 12, defense: 1, critRate: 0.08, dodgeRate: 0.15, speed: 95 }, exp: 15, gold: { min: 2, max: 4 }, color: '#552244', size: 0.6, skill: { name: '深渊弹', chance: 0.16, desc: '发射深渊能量弹' } },
    { id: 's_dark_cultist', name: '暗黑信徒', base: { hp: 52, attack: 15, defense: 4, critRate: 0.07, dodgeRate: 0.06, speed: 68 }, exp: 22, gold: { min: 3, max: 6 }, color: '#443366', size: 0.8, skill: { name: '暗黑仪式', chance: 0.14, desc: '暗黑仪式提升攻击力' } },
    { id: 's_evil_eye', name: '邪眼', base: { hp: 40, attack: 16, defense: 2, critRate: 0.13, dodgeRate: 0.10, speed: 80 }, exp: 24, gold: { min: 3, max: 6 }, color: '#660033', size: 0.7, skill: { name: '邪眼凝视', chance: 0.16, desc: '邪眼凝视造成精神伤害' } },
    { id: 's_shadow_bat', name: '暗影蝠', base: { hp: 28, attack: 11, defense: 1, critRate: 0.11, dodgeRate: 0.32, speed: 135 }, exp: 17, gold: { min: 2, max: 4 }, color: '#221133', size: 0.55, skill: { name: '暗影突袭', chance: 0.20, desc: '暗影突袭快速攻击' } },
    { id: 's_void_spider', name: '虚空蜘蛛', base: { hp: 44, attack: 13, defense: 3, critRate: 0.10, dodgeRate: 0.22, speed: 88 }, exp: 20, gold: { min: 3, max: 5 }, color: '#332244', size: 0.75, skill: { name: '虚空网', chance: 0.14, desc: '虚空网定身目标' } },
    { id: 's_night_stalker', name: '暗夜行者', base: { hp: 55, attack: 17, defense: 3, critRate: 0.16, dodgeRate: 0.20, speed: 95 }, exp: 27, gold: { min: 5, max: 8 }, color: '#1a0033', size: 0.8, skill: { name: '暗夜突刺', chance: 0.18, desc: '暗夜突刺造成高额伤害' } },
    { id: 's_abyss_whisperer', name: '深渊低语者', base: { hp: 47, attack: 18, defense: 3, critRate: 0.08, dodgeRate: 0.06, speed: 70 }, exp: 25, gold: { min: 4, max: 7 }, color: '#440066', size: 0.8, skill: { name: '低语诅咒', chance: 0.15, desc: '低语诅咒削弱目标全属性' } },
    { id: 's_dark_knight', name: '黑暗骑士', base: { hp: 75, attack: 16, defense: 9, critRate: 0.07, dodgeRate: 0.04, speed: 60 }, exp: 28, gold: { min: 5, max: 9 }, color: '#332244', size: 1.0, skill: { name: '黑暗冲锋', chance: 0.14, desc: '黑暗冲锋造成穿透伤害' } },
  ],
  eliteMonsters: [
    { id: 'se_shadow_lord', name: '暗影领主', base: { hp: 125, attack: 29, defense: 8, critRate: 0.12, dodgeRate: 0.16, speed: 78 }, exp: 64, gold: { min: 12, max: 20 }, color: '#331166', size: 1.3, skill: { name: '暗影风暴', chance: 0.22, desc: '暗影风暴范围攻击' } },
    { id: 'se_void_lord', name: '虚空领主', base: { hp: 140, attack: 27, defense: 10, critRate: 0.10, dodgeRate: 0.12, speed: 65 }, exp: 66, gold: { min: 13, max: 22 }, color: '#440088', size: 1.35, skill: { name: '虚空裂隙', chance: 0.20, desc: '打开虚空裂隙持续伤害' } },
    { id: 'se_terror_demon', name: '恐惧魔王', base: { hp: 135, attack: 31, defense: 9, critRate: 0.11, dodgeRate: 0.10, speed: 70 }, exp: 68, gold: { min: 14, max: 22 }, color: '#660022', size: 1.35, skill: { name: '恐惧光环', chance: 0.18, desc: '恐惧光环降低周围敌人攻击' } },
    { id: 'se_abyss_assassin', name: '深渊刺客', base: { hp: 105, attack: 34, defense: 4, critRate: 0.22, dodgeRate: 0.30, speed: 115 }, exp: 70, gold: { min: 14, max: 21 }, color: '#220044', size: 1.15, skill: { name: '深渊刺杀', chance: 0.24, desc: '深渊刺杀造成巨额暴击' } },
    { id: 'se_shadow_dragon', name: '暗影巨龙', base: { hp: 165, attack: 28, defense: 14, critRate: 0.09, dodgeRate: 0.05, speed: 58 }, exp: 72, gold: { min: 15, max: 25 }, color: '#332255', size: 1.5, skill: { name: '暗影吐息', chance: 0.20, desc: '暗影吐息造成范围暗影伤害' } },
    { id: 'se_void_eye', name: '虚空之眼', base: { hp: 120, attack: 30, defense: 7, critRate: 0.13, dodgeRate: 0.08, speed: 72 }, exp: 62, gold: { min: 11, max: 19 }, color: '#550055', size: 1.25, skill: { name: '虚空凝视', chance: 0.20, desc: '虚空凝视造成恐惧' } },
    { id: 'se_dark_archmage', name: '暗黑大法师', base: { hp: 115, attack: 33, defense: 6, critRate: 0.10, dodgeRate: 0.07, speed: 65 }, exp: 65, gold: { min: 13, max: 20 }, color: '#552277', size: 1.2, skill: { name: '暗黑陨石', chance: 0.22, desc: '召唤暗黑陨石范围攻击' } },
    { id: 'se_abyss_knight', name: '深渊骑士', base: { hp: 155, attack: 26, defense: 15, critRate: 0.08, dodgeRate: 0.04, speed: 62 }, exp: 60, gold: { min: 12, max: 20 }, color: '#332255', size: 1.4, skill: { name: '深渊冲锋', chance: 0.18, desc: '深渊冲锋造成击退和伤害' } },
  ],
  bosses: [
    {
      id: 'sb_abyss_watcher', name: '深渊监视者',
      base: { hp: 420, attack: 28, defense: 11, critRate: 0.12, dodgeRate: 0.10, speed: 72 },
      exp: 150, gold: { min: 35, max: 50 }, color: '#6622cc', size: 1.7,
      skills: [
        { name: '暗影突袭', chance: 0.28, desc: '瞬移至目标身后攻击', type: 'aoe' },
        { name: '深渊凝视', chance: 0.20, desc: '恐惧目标无法移动', type: 'aoe' },
      ],
    },
    {
      id: 'sb_void_walker_boss', name: '虚空行者',
      base: { hp: 580, attack: 32, defense: 14, critRate: 0.15, dodgeRate: 0.14, speed: 78 },
      exp: 300, gold: { min: 55, max: 75 }, color: '#4400aa', size: 1.8,
      skills: [
        { name: '虚空裂隙', chance: 0.26, desc: '打开虚空裂隙持续伤害', type: 'aoe' },
        { name: '召唤虚空生物', chance: 0.22, desc: '召唤4个虚空生物', type: 'summon' },
      ],
    },
    {
      id: 'sb_shadow_king', name: '暗影之王',
      base: { hp: 920, attack: 42, defense: 18, critRate: 0.16, dodgeRate: 0.15, speed: 82 },
      exp: 480, gold: { min: 75, max: 110 }, color: '#220033', size: 1.95,
      skills: [
        { name: '暗影降临', chance: 0.30, desc: '全屏暗影攻击', type: 'aoe' },
        { name: '暗影分身', chance: 0.24, desc: '召唤3个暗影分身', type: 'summon' },
      ],
    },
  ],
};

// ---------- 系列4: 腐化自然 ----------
MONSTER_SERIES.corrupted = {
  id: 'corrupted',
  name: '腐化自然',
  theme: '毒、荆棘、根须',
  normalMonsters: [
    { id: 'c_treant', name: '腐化树精', base: { hp: 90, attack: 9, defense: 7, critRate: 0.04, dodgeRate: 0.02, speed: 48 }, exp: 22, gold: { min: 4, max: 7 }, color: '#557733', size: 1.05, skill: { name: '根须缠绕', chance: 0.18, desc: '根须定身周围目标' } },
    { id: 'c_poison_shroom', name: '毒蘑菇', base: { hp: 35, attack: 12, defense: 2, critRate: 0.06, dodgeRate: 0.05, speed: 55 }, exp: 18, gold: { min: 2, max: 4 }, color: '#8844aa', size: 0.7, skill: { name: '毒雾', chance: 0.16, desc: '释放毒雾造成持续伤害' } },
    { id: 'c_thorn_beast', name: '荆棘兽', base: { hp: 60, attack: 13, defense: 6, critRate: 0.07, dodgeRate: 0.06, speed: 62 }, exp: 22, gold: { min: 3, max: 6 }, color: '#558844', size: 0.9, skill: { name: '荆棘甲', chance: 0.15, desc: '荆棘甲反弹部分伤害' } },
    { id: 'c_corrupt_vine', name: '腐化藤蔓', base: { hp: 50, attack: 10, defense: 3, critRate: 0.05, dodgeRate: 0.15, speed: 70 }, exp: 18, gold: { min: 3, max: 5 }, color: '#664422', size: 0.8, skill: { name: '腐化之触', chance: 0.16, desc: '腐化之触降低目标防御' } },
    { id: 'c_venom_snake', name: '毒蛇', base: { hp: 38, attack: 14, defense: 2, critRate: 0.12, dodgeRate: 0.25, speed: 100 }, exp: 20, gold: { min: 3, max: 5 }, color: '#44aa44', size: 0.7, skill: { name: '剧毒撕咬', chance: 0.18, desc: '剧毒撕咬造成持续毒伤' } },
    { id: 'c_corrupt_flower', name: '腐化花妖', base: { hp: 42, attack: 15, defense: 3, critRate: 0.08, dodgeRate: 0.10, speed: 68 }, exp: 21, gold: { min: 3, max: 5 }, color: '#cc4488', size: 0.75, skill: { name: '花粉毒雾', chance: 0.16, desc: '花粉毒雾造成范围中毒' } },
    { id: 'c_swamp_monster', name: '沼泽怪', base: { hp: 70, attack: 10, defense: 5, critRate: 0.05, dodgeRate: 0.04, speed: 50 }, exp: 20, gold: { min: 3, max: 6 }, color: '#557744', size: 1.0, skill: { name: '沼泽陷阱', chance: 0.14, desc: '沼泽陷阱减速目标' } },
    { id: 'c_thorn_shooter', name: '荆棘射手', base: { hp: 40, attack: 13, defense: 2, critRate: 0.14, dodgeRate: 0.12, speed: 78 }, exp: 21, gold: { min: 3, max: 5 }, color: '#669933', size: 0.75, skill: { name: '荆棘射击', chance: 0.17, desc: '荆棘射击造成穿刺伤害' } },
    { id: 'c_corrupt_bee', name: '腐化蜜蜂', base: { hp: 28, attack: 11, defense: 1, critRate: 0.09, dodgeRate: 0.30, speed: 115 }, exp: 17, gold: { min: 2, max: 4 }, color: '#998800', size: 0.55, skill: { name: '毒刺', chance: 0.20, desc: '毒刺造成中毒' } },
    { id: 'c_maneater', name: '食人花', base: { hp: 55, attack: 16, defense: 4, critRate: 0.10, dodgeRate: 0.05, speed: 55 }, exp: 24, gold: { min: 4, max: 7 }, color: '#cc2244', size: 0.9, skill: { name: '吞噬', chance: 0.14, desc: '吞噬目标恢复HP' } },
    { id: 'c_corrupt_treant_big', name: '腐化树人', base: { hp: 95, attack: 11, defense: 8, critRate: 0.04, dodgeRate: 0.01, speed: 42 }, exp: 26, gold: { min: 5, max: 9 }, color: '#446622', size: 1.15, skill: { name: '腐化根须', chance: 0.17, desc: '腐化根须范围缠绕' } },
    { id: 'c_scorpion', name: '毒蝎', base: { hp: 45, attack: 15, defense: 4, critRate: 0.11, dodgeRate: 0.15, speed: 85 }, exp: 22, gold: { min: 4, max: 6 }, color: '#aa6622', size: 0.75, skill: { name: '蝎毒', chance: 0.17, desc: '蝎毒造成高额持续伤害' } },
    { id: 'c_thorn_giant', name: '荆棘巨人', base: { hp: 100, attack: 16, defense: 10, critRate: 0.06, dodgeRate: 0.02, speed: 42 }, exp: 30, gold: { min: 6, max: 10 }, color: '#557733', size: 1.2, skill: { name: '荆棘风暴', chance: 0.18, desc: '释放荆棘风暴范围攻击' } },
    { id: 'c_corrupt_sprite', name: '腐化精灵', base: { hp: 36, attack: 17, defense: 2, critRate: 0.10, dodgeRate: 0.20, speed: 90 }, exp: 23, gold: { min: 3, max: 6 }, color: '#77aa44', size: 0.65, skill: { name: '腐化魔法', chance: 0.15, desc: '腐化魔法降低目标属性' } },
    { id: 'c_swamp_croc', name: '沼泽巨鳄', base: { hp: 85, attack: 18, defense: 7, critRate: 0.08, dodgeRate: 0.03, speed: 52 }, exp: 28, gold: { min: 5, max: 9 }, color: '#556633', size: 1.1, skill: { name: '死亡翻滚', chance: 0.15, desc: '死亡翻滚造成大量伤害' } },
    { id: 'c_plague_rat', name: '瘟疫鼠', base: { hp: 25, attack: 8, defense: 1, critRate: 0.05, dodgeRate: 0.22, speed: 110 }, exp: 14, gold: { min: 1, max: 3 }, color: '#887744', size: 0.5, skill: { name: '瘟疫传播', chance: 0.14, desc: '传播瘟疫造成持续伤害' } },
  ],
  eliteMonsters: [
    { id: 'ce_ancient_treant', name: '腐化古树', base: { hp: 180, attack: 22, defense: 15, critRate: 0.06, dodgeRate: 0.01, speed: 40 }, exp: 60, gold: { min: 12, max: 20 }, color: '#336622', size: 1.5, skill: { name: '古树之怒', chance: 0.20, desc: '古树之怒范围击退' } },
    { id: 'ce_poison_queen', name: '毒雾女王', base: { hp: 120, attack: 28, defense: 7, critRate: 0.09, dodgeRate: 0.12, speed: 68 }, exp: 64, gold: { min: 13, max: 22 }, color: '#9944aa', size: 1.25, skill: { name: '致命毒雾', chance: 0.24, desc: '致命毒雾造成持续大量伤害' } },
    { id: 'ce_thorn_king', name: '荆棘之王', base: { hp: 150, attack: 26, defense: 12, critRate: 0.08, dodgeRate: 0.05, speed: 55 }, exp: 62, gold: { min: 12, max: 20 }, color: '#559944', size: 1.35, skill: { name: '荆棘地狱', chance: 0.22, desc: '荆棘地狱范围反弹伤害' } },
    { id: 'ce_swamp_lord', name: '沼泽之主', base: { hp: 160, attack: 23, defense: 13, critRate: 0.07, dodgeRate: 0.03, speed: 48 }, exp: 58, gold: { min: 11, max: 18 }, color: '#555533', size: 1.4, skill: { name: '沼泽吞噬', chance: 0.18, desc: '沼泽吞噬造成减速和伤害' } },
    { id: 'ce_corrupt_dragon', name: '腐化巨龙', base: { hp: 170, attack: 30, defense: 14, critRate: 0.10, dodgeRate: 0.04, speed: 55 }, exp: 72, gold: { min: 15, max: 25 }, color: '#665522', size: 1.55, skill: { name: '腐化吐息', chance: 0.20, desc: '腐化吐息造成毒伤和减防' } },
    { id: 'ce_plague_bringer', name: '瘟疫使者', base: { hp: 130, attack: 27, defense: 8, critRate: 0.08, dodgeRate: 0.10, speed: 65 }, exp: 66, gold: { min: 14, max: 21 }, color: '#776633', size: 1.2, skill: { name: '瘟疫爆发', chance: 0.22, desc: '瘟疫爆发感染周围敌人' } },
    { id: 'ce_venom_hydra', name: '毒液巨蛇', base: { hp: 145, attack: 29, defense: 10, critRate: 0.11, dodgeRate: 0.12, speed: 80 }, exp: 68, gold: { min: 14, max: 22 }, color: '#33aa33', size: 1.3, skill: { name: '毒液喷射', chance: 0.22, desc: '毒液喷射造成范围毒伤' } },
    { id: 'ce_nature_wrath', name: '自然之怒', base: { hp: 140, attack: 31, defense: 9, critRate: 0.12, dodgeRate: 0.08, speed: 62 }, exp: 66, gold: { min: 13, max: 21 }, color: '#44aa44', size: 1.3, skill: { name: '自然复仇', chance: 0.20, desc: '自然复仇造成荆棘反弹' } },
  ],
  bosses: [
    {
      id: 'cb_corrupt_tree_king', name: '腐化树王',
      base: { hp: 500, attack: 24, defense: 16, critRate: 0.10, dodgeRate: 0.03, speed: 55 },
      exp: 160, gold: { min: 35, max: 45 }, color: '#336611', size: 1.8,
      skills: [
        { name: '万根缠绕', chance: 0.28, desc: '全屏根须缠绕定身', type: 'aoe' },
        { name: '召唤树人', chance: 0.22, desc: '召唤3个腐化树人', type: 'summon' },
      ],
    },
    {
      id: 'cb_plague_source', name: '瘟疫之源',
      base: { hp: 600, attack: 30, defense: 13, critRate: 0.08, dodgeRate: 0.06, speed: 60 },
      exp: 320, gold: { min: 55, max: 75 }, color: '#885533', size: 1.75,
      skills: [
        { name: '瘟疫风暴', chance: 0.26, desc: '瘟疫风暴全屏持续毒伤', type: 'aoe' },
        { name: '召唤毒虫', chance: 0.22, desc: '召唤4个毒虫', type: 'summon' },
      ],
    },
    {
      id: 'cb_nature_destroyer', name: '自然毁灭者',
      base: { hp: 950, attack: 40, defense: 20, critRate: 0.12, dodgeRate: 0.05, speed: 58 },
      exp: 500, gold: { min: 75, max: 110 }, color: '#334411', size: 2.0,
      skills: [
        { name: '自然崩坏', chance: 0.30, desc: '自然崩坏全屏荆棘攻击', type: 'aoe' },
        { name: '荆棘地狱', chance: 0.24, desc: '召唤荆棘地狱持续伤害', type: 'aoe' },
      ],
    },
  ],
};

// 系列ID列表
const SERIES_IDS = ['undead', 'elemental', 'shadow', 'corrupted'];

// 全局：当前大循环使用的系列ID
let currentSeriesId = null;
// 记录上一个系列ID（用于确保不重复）
let previousSeriesId = null;

// 为当前大循环选取系列（确保与上个大循环不同）
function pickSeriesForBigCycle() {
  const available = SERIES_IDS.filter(id => id !== previousSeriesId);
  currentSeriesId = randPick(available);
  previousSeriesId = currentSeriesId;
  return currentSeriesId;
}

// 获取当前大循环的系列数据
function getCurrentSeries() {
  if (!currentSeriesId) pickSeriesForBigCycle();
  return MONSTER_SERIES[currentSeriesId];
}

// 根据层数获取怪物系列（检测是否进入新大循环）
function getSeriesForFloor(floor) {
  const _BCL = BIG_CYCLE_LENGTH;
  const bigCycle = Math.ceil(floor / _BCL);
  // 如果还没选系列或进入新大循环则重新选
  if (!currentSeriesId || ((floor - 1) % _BCL === 0 && bigCycle > 0)) {
    pickSeriesForBigCycle();
  }
  return MONSTER_SERIES[currentSeriesId];
}

// 保留旧版MONSTERS兼容性（用于存档恢复等）
const MONSTERS = [];
for (const sid of SERIES_IDS) {
  const series = MONSTER_SERIES[sid];
  MONSTERS.push(...series.normalMonsters);
}

// 保留旧版BOSSES兼容性
const BOSSES = [];
for (const sid of SERIES_IDS) {
  const series = MONSTER_SERIES[sid];
  BOSSES.push(...series.bosses);
}

// ============================================================
// 职业技能树 - 使用魂晶学习和升级
// Tier 1: 初始可用，消耗3魂晶/级，maxLevel=5
// Tier 2: 对应T1达到Lv3解锁，消耗6魂晶/级，maxLevel=5
// Tier 3: 对应T2达到Lv3解锁，消耗10魂晶/级，maxLevel=3
// 每条链：T1→T2→T3 独立，不同链技能可共存
// ============================================================
const CLASS_SKILL_TREES = {
  // 战士：猛击→横扫→血怒  /  坚韧→铁壁→不灭  /  热血→战吼→反击风暴
  warrior: [
    // Tier 1
    { id: 'w_heavy_strike', name: '猛击', tier: 1, maxLevel: 5, cost: 3, icon: '💢',
      desc: '攻击力+4/级', unlockDesc: 'Lv3解锁→横扫',
      apply: (h, lv) => { h.skillBonus.attack = (h.skillBonus.attack || 0) + 4 * lv; },
      activeEffect: { type: 'damage', cooldown: 5, damageMult: 0.8, maxRange: 80, desc: '对最近敌人造成攻击力80%/级伤害' } },
    { id: 'w_toughness', name: '坚韧', tier: 1, maxLevel: 5, cost: 3, icon: '🛡️',
      desc: '防御力+3/级', unlockDesc: 'Lv3解锁→铁壁',
      apply: (h, lv) => { h.skillBonus.defense = (h.skillBonus.defense || 0) + 3 * lv; },
      activeEffect: { type: 'buff', cooldown: 12, buffType: 'dmgReduction', value: 0.06, duration: 4, desc: '获得6%/级减伤持续4秒' } },
    { id: 'w_vitality', name: '热血', tier: 1, maxLevel: 5, cost: 3, icon: '❤️',
      desc: '最大HP+25/级', unlockDesc: 'Lv3解锁→战吼',
      apply: (h, lv) => { h.skillBonus.hp = (h.skillBonus.hp || 0) + 25 * lv; },
      activeEffect: { type: 'heal', cooldown: 15, healPct: 0.05, desc: '回复5%/级最大HP' } },

    // Tier 2 (requires specific T1 at Lv3)
    { id: 'w_sweep', name: '横扫', tier: 2, maxLevel: 5, cost: 6, icon: '🌀', requires: 'w_heavy_strike',
      desc: '攻击12%/级概率造成范围伤害', unlockDesc: 'Lv3解锁→血怒',
      apply: (h, lv) => { h.skillBonus.sweepChance = (h.skillBonus.sweepChance || 0) + 0.12 * lv; },
      activeEffect: { type: 'aoe', cooldown: 7, damageMult: 0.6, radius: 60, desc: '对周围敌人造成攻击力60%/级伤害' } },
    { id: 'w_iron_wall', name: '铁壁', tier: 2, maxLevel: 5, cost: 6, icon: '🏰', requires: 'w_toughness',
      desc: '受到伤害减少4%/级', unlockDesc: 'Lv3解锁→不灭',
      apply: (h, lv) => { h.skillBonus.dmgReduction = (h.skillBonus.dmgReduction || 0) + 0.04 * lv; },
      activeEffect: { type: 'shield', cooldown: 16, shieldValue: 15, duration: 5, desc: '获得15/级临时护盾持续5秒' } },
    { id: 'w_war_cry', name: '战吼', tier: 2, maxLevel: 5, cost: 6, icon: '📯', requires: 'w_vitality',
      desc: '击杀后攻击力+8%/级持续3秒', unlockDesc: 'Lv3解锁→反击风暴',
      apply: (h, lv) => { h.skillBonus.killBuff = (h.skillBonus.killBuff || 0) + 0.08 * lv; },
      activeEffect: { type: 'buff', cooldown: 12, buffType: 'attack', value: 0.06, duration: 5, desc: '攻击力+6%/级持续5秒' } },

    // Tier 3 (requires specific T2 at Lv3)
    { id: 'w_blood_rage', name: '血怒', tier: 3, maxLevel: 3, cost: 10, icon: '🩸', requires: 'w_sweep',
      desc: '吸血+4%/级', unlockDesc: '',
      apply: (h, lv) => { h.skillBonus.lifesteal = (h.skillBonus.lifesteal || 0) + 0.04 * lv; },
      activeEffect: { type: 'buff', cooldown: 20, buffType: 'lifesteal', value: 0.10, duration: 6, desc: '吸血+10%/级持续6秒' } },
    { id: 'w_undying', name: '不灭', tier: 3, maxLevel: 3, cost: 10, icon: '♻️', requires: 'w_iron_wall',
      desc: 'HP低于30%时防御翻倍(Lv1)/三倍(Lv2)/五倍(Lv3)', unlockDesc: '',
      apply: (h, lv) => { h.skillBonus.lowHpDefMult = (h.skillBonus.lowHpDefMult || 0) + lv; },
      activeEffect: { type: 'buff', cooldown: 30, buffType: 'undying', value: 1, duration: 3, desc: '3秒内HP不会降到1以下' } },
    { id: 'w_counter_storm', name: '反击风暴', tier: 3, maxLevel: 3, cost: 10, icon: '⚡', requires: 'w_war_cry',
      desc: '反弹伤害+10%/级', unlockDesc: '',
      apply: (h, lv) => { h.skillBonus.thorns = (h.skillBonus.thorns || 0) + 0.10 * lv; },
      activeEffect: { type: 'buff', cooldown: 22, buffType: 'thorns', value: 0.30, duration: 5, desc: '反弹30%/级伤害持续5秒' } },
  ],

  // 游侠：精准→连射→致命  /  闪避→疾风→陷阱大师  /  锐眼→毒刃→鹰眼
  ranger: [
    // Tier 1
    { id: 'r_precision', name: '精准', tier: 1, maxLevel: 5, cost: 3, icon: '🎯',
      desc: '暴击率+3%/级', unlockDesc: 'Lv3解锁→连射',
      apply: (h, lv) => { h.skillBonus.critRate = (h.skillBonus.critRate || 0) + 0.03 * lv; },
      activeEffect: { type: 'damage', cooldown: 6, damageMult: 1.2, forceCrit: true, maxRange: 150, desc: '对最近敌人造成必暴伤害(攻击力120%/级)' } },
    { id: 'r_evasion', name: '闪避', tier: 1, maxLevel: 5, cost: 3, icon: '💨',
      desc: '闪避率+3%/级', unlockDesc: 'Lv3解锁→疾风',
      apply: (h, lv) => { h.skillBonus.dodgeRate = (h.skillBonus.dodgeRate || 0) + 0.03 * lv; },
      activeEffect: { type: 'buff', cooldown: 10, buffType: 'dodge', value: 0.08, duration: 4, desc: '闪避率+8%/级持续4秒' } },
    { id: 'r_sharp_eye', name: '锐眼', tier: 1, maxLevel: 5, cost: 3, icon: '👁️',
      desc: '攻击力+3/级', unlockDesc: 'Lv3解锁→毒刃',
      apply: (h, lv) => { h.skillBonus.attack = (h.skillBonus.attack || 0) + 3 * lv; },
      activeEffect: { type: 'damage', cooldown: 5, damageMult: 0.9, maxRange: 150, desc: '对最近敌人造成攻击力90%/级伤害' } },

    // Tier 2
    { id: 'r_rapid_fire', name: '连射', tier: 2, maxLevel: 5, cost: 6, icon: '🏹', requires: 'r_precision',
      desc: '攻击速度+12%/级', unlockDesc: 'Lv3解锁→致命',
      apply: (h, lv) => { h.skillBonus.atkSpeed = (h.skillBonus.atkSpeed || 0) + 0.12 * lv; },
      activeEffect: { type: 'buff', cooldown: 12, buffType: 'atkSpeed', value: 0.15, duration: 5, desc: '攻速+15%/级持续5秒' } },
    { id: 'r_wind_step', name: '疾风', tier: 2, maxLevel: 5, cost: 6, icon: '🌪️', requires: 'r_evasion',
      desc: '移动速度+10%/级', unlockDesc: 'Lv3解锁→陷阱大师',
      apply: (h, lv) => { h.skillBonus.speed = (h.skillBonus.speed || 0) + 0.10 * lv; },
      activeEffect: { type: 'buff', cooldown: 8, buffType: 'speed', value: 0.20, duration: 3, desc: '移速+20%/级持续3秒' } },
    { id: 'r_poison_blade', name: '毒刃', tier: 2, maxLevel: 5, cost: 6, icon: '☠️', requires: 'r_sharp_eye',
      desc: '攻击附带中毒，每秒攻击力6%/级伤害', unlockDesc: 'Lv3解锁→鹰眼',
      apply: (h, lv) => { h.skillBonus.poisonDmg = (h.skillBonus.poisonDmg || 0) + 0.06 * lv; },
      activeEffect: { type: 'damage', cooldown: 8, damageMult: 0.5, poisonDmg: 0.10, poisonDuration: 5, maxRange: 150, desc: '对目标造成攻击力50%/级伤害并附加10%/级中毒5秒' } },

    // Tier 3
    { id: 'r_deadly', name: '致命', tier: 3, maxLevel: 3, cost: 10, icon: '💀', requires: 'r_rapid_fire',
      desc: '暴击伤害+25%/级', unlockDesc: '',
      apply: (h, lv) => { h.skillBonus.critDmg = (h.skillBonus.critDmg || 0) + 0.25 * lv; },
      activeEffect: { type: 'damage', cooldown: 15, damageMult: 2.0, forceCrit: true, maxRange: 150, desc: '对最近敌人造成必暴巨额伤害(攻击力200%/级)' } },
    { id: 'r_trap_master', name: '陷阱大师', tier: 3, maxLevel: 3, cost: 10, icon: '🕳️', requires: 'r_wind_step',
      desc: '敌人进入攻击范围时受80/级伤害', unlockDesc: '',
      apply: (h, lv) => { h.skillBonus.trapDmg = (h.skillBonus.trapDmg || 0) + 80 * lv; },
      activeEffect: { type: 'aoe', cooldown: 12, damageMult: 1.0, radius: 50, desc: '放置陷阱对周围敌人造成攻击力100%/级伤害' } },
    { id: 'r_eagle_eye', name: '鹰眼', tier: 3, maxLevel: 3, cost: 10, icon: '🦅', requires: 'r_poison_blade',
      desc: '攻击范围+20%/级', unlockDesc: '',
      apply: (h, lv) => { h.skillBonus.range = (h.skillBonus.range || 0) + 0.20 * lv; },
      activeEffect: { type: 'buff', cooldown: 15, buffType: 'range', value: 0.30, duration: 8, desc: '攻击范围+30%/级持续8秒' } },
  ],

  // 法师：火球术→烈焰风暴→陨石  /  冰甲→冰霜光环→时光减速  /  雷击→连锁闪电→魔力风暴
  mage: [
    // Tier 1
    { id: 'm_fireball', name: '火球术', tier: 1, maxLevel: 5, cost: 3, icon: '🔥',
      desc: '攻击力+5/级', unlockDesc: 'Lv3解锁→烈焰风暴',
      apply: (h, lv) => { h.skillBonus.attack = (h.skillBonus.attack || 0) + 5 * lv; },
      activeEffect: { type: 'damage', cooldown: 3, damageMult: 1.0, maxRange: 130, desc: '发射火球造成攻击力100%/级伤害' } },
    { id: 'm_ice_armor', name: '冰甲', tier: 1, maxLevel: 5, cost: 3, icon: '❄️',
      desc: '获得10/级永久护盾', unlockDesc: 'Lv3解锁→冰霜光环',
      apply: (h, lv) => { h.skillBonus.shield = (h.skillBonus.shield || 0) + 10 * lv; },
      activeEffect: { type: 'shield', cooldown: 8, shieldValue: 12, duration: 5, desc: '获得12/级临时护盾持续5秒' } },
    { id: 'm_lightning', name: '雷击', tier: 1, maxLevel: 5, cost: 3, icon: '⚡',
      desc: '攻击10%/级概率造成额外伤害', unlockDesc: 'Lv3解锁→连锁闪电',
      apply: (h, lv) => { h.skillBonus.lightningChance = (h.skillBonus.lightningChance || 0) + 0.10 * lv; },
      activeEffect: { type: 'damage', cooldown: 4, damageMult: 0.9, stunChance: 0.15, maxRange: 130, desc: '雷击目标造成攻击力90%/级伤害，15%概率眩晕1秒' } },

    // Tier 2
    { id: 'm_flame_storm', name: '烈焰风暴', tier: 2, maxLevel: 5, cost: 6, icon: '🌋', requires: 'm_fireball',
      desc: '火焰光环伤害+6/级', unlockDesc: 'Lv3解锁→陨石',
      apply: (h, lv) => { h.skillBonus.fireAura = (h.skillBonus.fireAura || 0) + 6 * lv; },
      activeEffect: { type: 'aoe', cooldown: 7, damageMult: 0.7, radius: 65, desc: '烈焰风暴对周围敌人造成攻击力70%/级伤害' } },
    { id: 'm_frost_aura', name: '冰霜光环', tier: 2, maxLevel: 5, cost: 6, icon: '🧊', requires: 'm_ice_armor',
      desc: '攻击12%/级概率冰冻敌人', unlockDesc: 'Lv3解锁→时光减速',
      apply: (h, lv) => { h.skillBonus.freezeChance = (h.skillBonus.freezeChance || 0) + 0.12 * lv; },
      activeEffect: { type: 'aoe', cooldown: 10, freezeDuration: 2, radius: 70, desc: '冰冻周围敌人2秒' } },
    { id: 'm_chain_lightning', name: '连锁闪电', tier: 2, maxLevel: 5, cost: 6, icon: '⛓️', requires: 'm_lightning',
      desc: '攻击18%/级弹射到附近敌人', unlockDesc: 'Lv3解锁→魔力风暴',
      apply: (h, lv) => { h.skillBonus.chainChance = (h.skillBonus.chainChance || 0) + 0.18 * lv; },
      activeEffect: { type: 'chain', cooldown: 6, damageMult: 0.5, chainCount: 3, maxRange: 120, desc: '连锁闪电弹射3个敌人造成攻击力50%/级伤害' } },

    // Tier 3
    { id: 'm_meteor', name: '陨石', tier: 3, maxLevel: 3, cost: 10, icon: '☄️', requires: 'm_flame_storm',
      desc: '每8秒召唤陨石造成范围伤害', unlockDesc: '',
      apply: (h, lv) => { h.skillBonus.meteorDmg = (h.skillBonus.meteorDmg || 0) + 60 * lv; },
      activeEffect: { type: 'aoe', cooldown: 12, damageMult: 2.0, radius: 55, desc: '召唤陨石造成攻击力200%/级范围伤害' } },
    { id: 'm_time_slow', name: '时光减速', tier: 3, maxLevel: 3, cost: 10, icon: '⏳', requires: 'm_frost_aura',
      desc: '周围敌人减速12%/级', unlockDesc: '',
      apply: (h, lv) => { h.skillBonus.enemySlow = (h.skillBonus.enemySlow || 0) + 0.12 * lv; },
      activeEffect: { type: 'aoe', cooldown: 15, slowAmount: 0.40, slowDuration: 4, radius: 100, desc: '大幅减速周围敌人持续4秒' } },
    { id: 'm_mana_storm', name: '魔力风暴', tier: 3, maxLevel: 3, cost: 10, icon: '✨', requires: 'm_chain_lightning',
      desc: '击杀敌人回复8%/级最大HP', unlockDesc: '',
      apply: (h, lv) => { h.skillBonus.killHeal = (h.skillBonus.killHeal || 0) + 0.08 * lv; },
      activeEffect: { type: 'heal', cooldown: 18, healPct: 0.12, desc: '回复12%/级最大HP' } },
  ],
};

// === 祝福池（三选一） ===
const BLESSINGS = [
  { id: 'bless_atk', name: '力量祝福', desc: '攻击力+15%', icon: '⚔️', apply: (h) => { h.bonusAttackMult += 0.15; } },
  { id: 'bless_def', name: '铁壁祝福', desc: '防御力+20%', icon: '🛡️', apply: (h) => { h.bonusDefenseMult += 0.20; } },
  { id: 'bless_hp', name: '生命祝福', desc: '最大HP+25%', icon: '❤️', apply: (h) => { h.bonusHPMult += 0.25; h.hp = h.getMaxHP(); } },
  { id: 'bless_crit', name: '精准祝福', desc: '暴击率+8%', icon: '🎯', apply: (h) => { h.bonusCritRate += 0.08; } },
  { id: 'bless_dodge', name: '疾风祝福', desc: '闪避率+8%', icon: '💨', apply: (h) => { h.bonusDodgeRate += 0.08; } },
  { id: 'bless_speed', name: '神速祝福', desc: '移动速度+20%', icon: '⚡', apply: (h) => { h.bonusSpeedMult += 0.20; } },
  { id: 'bless_lifesteal', name: '吸血祝福', desc: '攻击时恢复5%伤害的HP', icon: '🩸', apply: (h) => { h.bonusLifesteal += 0.05; } },
  { id: 'bless_thorns', name: '荆棘祝福', desc: '反弹10%受到的伤害', icon: '🌵', apply: (h) => { h.bonusThorns += 0.10; } },
  { id: 'bless_gold', name: '财富祝福', desc: '金币掉落+30%', icon: '💰', apply: (h) => { h.bonusGoldMult += 0.30; } },
  { id: 'bless_exp', name: '智慧祝福', desc: '经验获取+25%', icon: '📖', apply: (h) => { h.bonusExpMult += 0.25; } },
  { id: 'bless_regen', name: '再生祝福', desc: '每秒恢复HP+3', icon: '💚', apply: (h) => { h.bonusRegen += 3; } },
  { id: 'bless_attackSpeed', name: '连击祝福', desc: '攻击速度+25%', icon: '🗡️', apply: (h) => { h.bonusAtkSpeedMult += 0.25; } },
  { id: 'bless_shield', name: '护盾祝福', desc: '获得一个吸收30点伤害的护盾', icon: '🔮', apply: (h) => { h.shield += 30; } },
  { id: 'bless_fireAura', name: '火焰光环', desc: '周围敌人每秒受到5点伤害', icon: '🔥', apply: (h) => { h.bonusFireAura += 5; } },
  { id: 'bless_freeze', name: '冰霜祝福', desc: '攻击有15%概率冰冻敌人1秒', icon: '❄️', apply: (h) => { h.bonusFreeze += 0.15; } },
];

// === 天赋树定义（至少10个节点） ===
const TALENT_TREE = [
  { id: 't_str', name: '力量之源', desc: '初始攻击力+3', cost: 2, maxLevel: 5, icon: '💪',
    apply: (h, lv) => { h.talentBonus.attack += 3 * lv; } },
  { id: 't_vit', name: '生命之泉', desc: '初始HP+30', cost: 2, maxLevel: 5, icon: '💖',
    apply: (h, lv) => { h.talentBonus.hp += 30 * lv; } },
  { id: 't_armor', name: '钢铁之躯', desc: '初始防御+2', cost: 2, maxLevel: 5, icon: '🛡️',
    apply: (h, lv) => { h.talentBonus.defense += 2 * lv; } },
  { id: 't_crit', name: '致命直觉', desc: '暴击率+2%', cost: 3, maxLevel: 5, icon: '🎯',
    apply: (h, lv) => { h.talentBonus.critRate += 0.02 * lv; } },
  { id: 't_dodge', name: '幻影步', desc: '闪避率+2%', cost: 3, maxLevel: 5, icon: '🌪️',
    apply: (h, lv) => { h.talentBonus.dodgeRate += 0.02 * lv; } },
  { id: 't_gold', name: '贪婪', desc: '金币掉落+15%', cost: 2, maxLevel: 3, icon: '💰',
    apply: (h, lv) => { h.talentBonus.goldMult += 0.15 * lv; } },
  { id: 't_exp', name: '学者', desc: '经验获取+15%', cost: 2, maxLevel: 3, icon: '📚',
    apply: (h, lv) => { h.talentBonus.expMult += 0.15 * lv; } },
  { id: 't_regen', name: '自愈', desc: '每秒恢复HP+1', cost: 3, maxLevel: 3, icon: '💚',
    apply: (h, lv) => { h.talentBonus.regen += 1 * lv; } },
  { id: 't_lifesteal', name: '嗜血', desc: '攻击吸血+2%', cost: 3, maxLevel: 3, icon: '🩸',
    apply: (h, lv) => { h.talentBonus.lifesteal += 0.02 * lv; } },
  { id: 't_thorns', name: '荆棘甲', desc: '反弹伤害+5%', cost: 3, maxLevel: 3, icon: '🌵',
    apply: (h, lv) => { h.talentBonus.thorns += 0.05 * lv; } },
  { id: 't_speed', name: '疾跑', desc: '移动速度+10%', cost: 2, maxLevel: 3, icon: '👟',
    apply: (h, lv) => { h.talentBonus.speedMult += 0.10 * lv; } },
  { id: 't_richStart', name: '富家子弟', desc: '初始金币+50', cost: 2, maxLevel: 1, icon: '👑',
    apply: (h) => { h.talentBonus.startGold += 50; } },
  { id: 't_secondChance', name: '第二次机会', desc: '死亡时以50%HP复活一次', cost: 5, maxLevel: 1, icon: '♻️',
    apply: (h) => { h.talentBonus.secondChance = true; } },
];

// === 道具定义 ===
const ITEMS = {
  healthPotion: { name: '生命药水', desc: '恢复50点HP', type: 'consumable', icon: '❤️', price: 20, effect: { heal: 50 } },
  bigHealthPotion: { name: '大生命药水', desc: '恢复150点HP', type: 'consumable', icon: '💖', price: 45, effect: { heal: 150 } },
  manaPotion: { name: '能量药水', desc: '暂时提升攻击力10持续20秒', type: 'consumable', icon: '💧', price: 25, effect: { buffAttack: 10, duration: 20000 } },
  bomb: { name: '炸弹', desc: '对房间内所有敌人造成40点伤害', type: 'consumable', icon: '💣', price: 30, effect: { bombDamage: 40 } },
  reviveAmulet: { name: '复活护符', desc: '死亡时以30%HP复活（一次性）', type: 'consumable', icon: '🔮', price: 80, effect: { revive: 0.3 } },
};

// === 装备生成模板 ===
const EQUIP_TEMPLATES = [
  { slot: 'weapon', name: '铁剑', baseStat: { attack: 5 }, icon: '⚔️', classRequirement: 'warrior' },
  { slot: 'weapon', name: '钢刀', baseStat: { attack: 8 }, icon: '🗡️', classRequirement: 'warrior' },
  { slot: 'weapon', name: '法杖', baseStat: { attack: 10 }, icon: '🪄', classRequirement: 'mage' },
  { slot: 'weapon', name: '长弓', baseStat: { attack: 7, critRate: 0.05 }, icon: '🏹', classRequirement: 'ranger' },
  { slot: 'offhand', name: '木盾', baseStat: { defense: 3 }, icon: '🛡️', classRequirement: 'warrior' },
  { slot: 'offhand', name: '铁盾', baseStat: { defense: 6 }, icon: '🛡️', classRequirement: 'warrior' },
  { slot: 'offhand', name: '魔法书', baseStat: { attack: 3, defense: 1 }, icon: '📕', classRequirement: 'mage' },
  { slot: 'offhand', name: '箭袋', baseStat: { attack: 2, critRate: 0.03 }, icon: '🏹', classRequirement: 'ranger' },
  { slot: 'helmet', name: '布帽', baseStat: { defense: 1 }, icon: '🎩' },
  { slot: 'helmet', name: '铁盔', baseStat: { defense: 3, hp: 10 }, icon: '⛑️', classRequirement: 'warrior' },
  { slot: 'helmet', name: '法师冠', baseStat: { attack: 2, defense: 1 }, icon: '👑', classRequirement: 'mage' },
  { slot: 'helmet', name: '游侠兜帽', baseStat: { dodgeRate: 0.03, defense: 1 }, icon: '🎭', classRequirement: 'ranger' },
  { slot: 'chest', name: '布甲', baseStat: { defense: 2, hp: 5 }, icon: '👕' },
  { slot: 'chest', name: '锁子甲', baseStat: { defense: 5, hp: 15 }, icon: '🦺', classRequirement: 'warrior' },
  { slot: 'chest', name: '板甲', baseStat: { defense: 8, hp: 20 }, icon: '🥋', classRequirement: 'warrior' },
  { slot: 'chest', name: '法师袍', baseStat: { defense: 2, attack: 2 }, icon: '👘', classRequirement: 'mage' },
  { slot: 'chest', name: '皮甲', baseStat: { defense: 3, dodgeRate: 0.03 }, icon: '🧥', classRequirement: 'ranger' },
  { slot: 'boots', name: '草鞋', baseStat: { dodgeRate: 0.02 }, icon: '👞' },
  { slot: 'boots', name: '铁靴', baseStat: { defense: 2, dodgeRate: 0.01 }, icon: '🥾', classRequirement: 'warrior' },
  { slot: 'boots', name: '疾风靴', baseStat: { dodgeRate: 0.05 }, icon: '👟', classRequirement: 'ranger' },
  { slot: 'boots', name: '秘法靴', baseStat: { dodgeRate: 0.02, attack: 1 }, icon: '👢', classRequirement: 'mage' },
  { slot: 'accessory', name: '铜戒指', baseStat: { attack: 1 }, icon: '💍' },
  { slot: 'accessory', name: '银项链', baseStat: { hp: 10 }, icon: '📿' },
  { slot: 'accessory', name: '暴击徽章', baseStat: { critRate: 0.05 }, icon: '🏅' },
  { slot: 'accessory', name: '闪避护符', baseStat: { dodgeRate: 0.04 }, icon: '🍀', classRequirement: 'ranger' },
  { slot: 'accessory', name: '力量纹章', baseStat: { attack: 2, hp: 5 }, icon: '🛡️', classRequirement: 'warrior' },
  { slot: 'accessory', name: '魔力水晶', baseStat: { attack: 3 }, icon: '💎', classRequirement: 'mage' },
];

// === 升级所需经验公式 ===
function expForLevel(level) {
  return Math.floor(30 * Math.pow(1.25, level - 1));
}

// === 伤害计算公式 ===
function calcDamage(attacker, defender, isCrit = false) {
  const atk = attacker.getTotalAttack ? attacker.getTotalAttack() : attacker.attack;
  const def = defender.getTotalDefense ? defender.getTotalDefense() : defender.defense;
  let baseDmg = atk * (1 + (isCrit ? 0.5 : 0));
  let damage = Math.max(1, baseDmg - def * 0.5);
  damage *= 0.9 + Math.random() * 0.2;
  return Math.floor(damage);
}

// 随机整数
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 随机选一个
function randPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// 概率判定
function chance(prob) {
  return Math.random() < prob;
}

// 距离计算
function dist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

// === 显式暴露常量到 window ===
window.CLASSES = CLASSES;
window.TALENT_TREE = TALENT_TREE;
window.EQUIP_SLOTS = EQUIP_SLOTS;
window.SLOT_NAMES = SLOT_NAMES;
window.BLESSINGS = BLESSINGS;
window.RARITY = RARITY;
window.RARITY_COLOR = RARITY_COLOR;
window.RARITY_MULT = RARITY_MULT;
window.MONSTERS = MONSTERS;
window.BOSSES = BOSSES;
window.ITEMS = ITEMS;
window.EQUIP_TEMPLATES = EQUIP_TEMPLATES;
window.MONSTER_SERIES = MONSTER_SERIES;
window.SERIES_IDS = SERIES_IDS;
window.CLASS_SKILL_TREES = CLASS_SKILL_TREES;
window.TILE_SIZE = TILE_SIZE;
window.GAME_WIDTH = GAME_WIDTH;
window.GAME_HEIGHT = GAME_HEIGHT;
window.PLAY_AREA_X = PLAY_AREA_X;
window.PLAY_AREA_Y = PLAY_AREA_Y;
window.PLAY_WIDTH = PLAY_WIDTH;
window.PLAY_HEIGHT = PLAY_HEIGHT;
window.ROOM_TYPE = ROOM_TYPE;
window.TILE = TILE;
window.BIG_CYCLE_LENGTH = BIG_CYCLE_LENGTH;
window.SMALL_CYCLE_LENGTH = SMALL_CYCLE_LENGTH;
window.SMALL_CYCLES_PER_BIG = SMALL_CYCLES_PER_BIG;
window.expForLevel = expForLevel;
window.calcDamage = calcDamage;
window.randInt = randInt;
window.randPick = randPick;
window.chance = chance;
window.dist = dist;
window.getCurrentSeries = getCurrentSeries;
window.getSeriesForFloor = getSeriesForFloor;
window.pickSeriesForBigCycle = pickSeriesForBigCycle;
