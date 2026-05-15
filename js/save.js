// ============================================================
// 深渊回响 - 存档系统（localStorage）
// ============================================================

const SAVE_KEY = 'echo_abyss_save';

class SaveManager {
  // 保存完整游戏状态
  static save(hero, floor, dungeon, combat, blessingSystem) {
    try {
      const data = {
        version: 4,
        timestamp: Date.now(),
        floor: floor,
        hero: SaveManager.serializeHero(hero),
        blessings: hero.blessings,
        savedTalents: (typeof gameTalentSnapshot !== 'undefined' && gameTalentSnapshot) ? gameTalentSnapshot : (typeof talentManager !== 'undefined' && talentManager ? talentManager.levels : {}),
        savedSkills: (typeof gameSkillSnapshot !== 'undefined' && gameSkillSnapshot) ? gameSkillSnapshot : ((window.skillTreeManager && window.skillTreeManager.levels) ? window.skillTreeManager.levels : {}),
        skillTreeClassId: (window.skillTreeManager && window.skillTreeManager.classId) ? window.skillTreeManager.classId : null,
        currentSeriesId: (typeof currentSeriesId !== 'undefined' ? currentSeriesId : null),
        previousSeriesId: (typeof previousSeriesId !== 'undefined' ? previousSeriesId : null),
        // 新增：保存地牢和怪物状态
        dungeon: dungeon ? SaveManager.serializeDungeon(dungeon) : null,
        monsters: SaveManager.serializeMonsters(),
        roomItems: SaveManager.serializeRoomItems(),
        currentRoomIdx: dungeon && currentRoom ? dungeon.rooms.indexOf(currentRoom) : -1,
        heroX: hero.x,
        heroY: hero.y,
        shopPreviousFloor: window.shopPreviousFloor || 0,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      console.warn('保存失败:', e);
      return false;
    }
  }

  // 序列化英雄
  static serializeHero(hero) {
    return {
      classId: hero.classId,
      name: hero.name,
      level: hero.level,
      exp: hero.exp,
      statPoints: hero.statPoints,
      statLevels: hero.statLevels || { hp: 0, attack: 0, defense: 0, backpack: 0 },
      maxInventorySize: hero.maxInventorySize || 20,
      hp: hero.hp,
      baseHP: hero.baseHP,
      baseAttack: hero.baseAttack,
      baseDefense: hero.baseDefense,
      baseCritRate: hero.baseCritRate,
      baseDodgeRate: hero.baseDodgeRate,
      gold: hero.gold,
      souls: hero.souls,
      equipment: hero.equipment,
      inventory: hero.inventory,
      bonusStats: {
        attackMult: hero.bonusAttackMult,
        defenseMult: hero.bonusDefenseMult,
        hpMult: hero.bonusHPMult,
        critRate: hero.bonusCritRate,
        dodgeRate: hero.bonusDodgeRate,
        speedMult: hero.bonusSpeedMult,
        lifesteal: hero.bonusLifesteal,
        thorns: hero.bonusThorns,
        goldMult: hero.bonusGoldMult,
        expMult: hero.bonusExpMult,
        regen: hero.bonusRegen,
        atkSpeedMult: hero.bonusAtkSpeedMult,
        fireAura: hero.bonusFireAura,
        freeze: hero.bonusFreeze,
      },
      shield: hero.shield,
      shieldTimer: hero.shieldTimer || 0,
      totalKills: hero.totalKills,
      floorReached: hero.floorReached,
      skillCooldowns: hero.skillCooldowns || {},
      activeSkillBuffs: (hero.activeSkillBuffs || []).map(b => ({ type: b.type, value: b.value, duration: b.duration, elapsed: b.elapsed })),
      _undyingTimer: hero._undyingTimer || 0,
    };
  }

  // 序列化地牢
  static serializeDungeon(dungeon) {
    return {
      mapWidth: dungeon.mapWidth,
      mapHeight: dungeon.mapHeight,
      mapData: dungeon.mapData,
      rooms: dungeon.rooms.map(room => ({
        type: room.type,
        x: room.x, y: room.y, w: room.w, h: room.h,
        cleared: room.cleared,
        visited: room.visited,
        hasChest: room.hasChest,
        chestLooted: room.chestLooted,
        hasFountain: room.hasFountain,
        fountainUsed: room.fountainUsed,
        hasShop: room.hasShop,
        shopItems: room.shopItems || [],
        shopOpenedThisVisit: room.shopOpenedThisVisit || false,
        _restChest: room._restChest || false,
        hasStairs: room.hasStairs || false,
        stairsPlaced: room.stairsPlaced || false,
      })),
    };
  }

  // 序列化怪物（全局变量 monsters）
  static serializeMonsters() {
    if (!window.monsters) return [];
    const dungeonRooms = (window.dungeon && window.dungeon.rooms) ? window.dungeon.rooms : [];
    return window.monsters.map(m => {
      const boundRoomIdx = dungeonRooms.indexOf(m.boundRoom);
      const base = {
        x: m.x, y: m.y,
        hp: m.hp, maxHP: m.maxHP,
        alive: m.alive,
        isBoss: m.isBoss || false,
        tier: m.tier || 'normal',
        boundRoomIdx: boundRoomIdx,
      };
      if (m.isBoss) {
        // BOSS
        base.bossId = m.id;
        base.bossFloor = m.bossFloor;
        base.attack = m.attack;
        base.defense = m.defense;
        base.critRate = m.critRate;
        base.dodgeRate = m.dodgeRate;
        base.speed = m.speed;
        base.exp = m.exp;
        base.goldMin = m.goldMin;
        base.goldMax = m.goldMax;
        base.color = m.color;
        base.size = m.size;
        base.frozenTimer = m.frozenTimer || 0;
        base.attackCooldown = m.attackCooldown || 0;
        base.skillCooldowns = m.skillCooldowns || [];
      } else {
        // 普通怪物
        base.monsterId = m.id;
        base.name = m.name;
        base.attack = m.attack;
        base.defense = m.defense;
        base.critRate = m.critRate;
        base.dodgeRate = m.dodgeRate;
        base.speed = m.speed;
        base.exp = m.exp;
        base.goldMin = m.goldMin;
        base.goldMax = m.goldMax;
        base.color = m.color;
        base.size = m.size;
        base.frozenTimer = m.frozenTimer || 0;
        base.buffAttack = m.buffAttack || 0;
        base.buffTimer = m.buffTimer || 0;
        base.attackCooldown = m.attackCooldown || 0;
        base.splitCount = m.splitCount || 0;
        base.skill = m.skill || null;
        base._poisonDmg = m._poisonDmg || 0;
        base._poisonTimer = m._poisonTimer || 0;
        base._slowed = m._slowed || false;
      }
      return base;
    });
  }

  // 序列化地面物品
  static serializeRoomItems() {
    if (!window.roomItems) return [];
    return window.roomItems.map(ri => ({
      x: ri.x, y: ri.y,
      drop: ri.drop,
      alive: ri.alive,
      life: ri.life,
    }));
  }

  // 读取存档
  static load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  // 恢复英雄
  static restoreHero(data, talentManager) {
    const hero = new Hero(data.classId, data.name);

    // 等级
    hero.level = data.level;
    hero.exp = data.exp;
    hero.statPoints = data.statPoints;
    hero.statLevels = data.statLevels || { hp: 0, attack: 0, defense: 0, backpack: 0 };
    hero.maxInventorySize = data.maxInventorySize || 20;

    // 应用天赋（从talentManager读取已恢复的levels）
    if (talentManager) {
      hero.applyTalents(talentManager.levels);
    }

    // 覆盖基础属性为保存值
    hero.baseHP = data.baseHP;
    hero.baseAttack = data.baseAttack;
    hero.baseDefense = data.baseDefense;
    hero.baseCritRate = data.baseCritRate;
    hero.baseDodgeRate = data.baseDodgeRate;

    hero.hp = data.hp;
    hero.gold = data.gold;
    hero.souls = data.souls || 0;

    // 装备
    hero.equipment = data.equipment || hero.equipment;
    hero.inventory = data.inventory || [];

    // 祝福加成
    const bs = data.bonusStats || {};
    hero.bonusAttackMult = bs.attackMult || 0;
    hero.bonusDefenseMult = bs.defenseMult || 0;
    hero.bonusHPMult = bs.hpMult || 0;
    hero.bonusCritRate = bs.critRate || 0;
    hero.bonusDodgeRate = bs.dodgeRate || 0;
    hero.bonusSpeedMult = bs.speedMult || 0;
    hero.bonusLifesteal = bs.lifesteal || 0;
    hero.bonusThorns = bs.thorns || 0;
    hero.bonusGoldMult = bs.goldMult || 0;
    hero.bonusExpMult = bs.expMult || 0;
    hero.bonusRegen = bs.regen || 0;
    hero.bonusAtkSpeedMult = bs.atkSpeedMult || 0;
    hero.bonusFireAura = bs.fireAura || 0;
    hero.bonusFreeze = bs.freeze || 0;
    hero.shield = data.shield || 0;
    hero.shieldTimer = data.shieldTimer || 0;

    hero.blessings = data.blessings || [];
    hero.totalKills = data.totalKills || 0;
    hero.floorReached = data.floorReached || 1;
    hero.skillCooldowns = data.skillCooldowns || {};
    hero.activeSkillBuffs = (data.activeSkillBuffs || []).map(b => ({ type: b.type, value: b.value, duration: b.duration, elapsed: b.elapsed }));
    hero._undyingTimer = data._undyingTimer || 0;

    return hero;
  }

  // 恢复地牢（v2存档）
  static restoreDungeon(data) {
    if (!data || !data.mapData) return null;
    const gen = new DungeonGenerator();
    gen.mapWidth = data.mapWidth;
    gen.mapHeight = data.mapHeight;
    gen.mapData = data.mapData;

    // 重建房间对象
    gen.rooms = (data.rooms || []).map(rd => {
      const room = new Room(rd.type, rd.x, rd.y, rd.w, rd.h);
      room.tiles = []; // 不保存tiles，必要时从mapData读取
      room.cleared = rd.cleared;
      room.visited = rd.visited;
      room.hasChest = rd.hasChest;
      room.chestLooted = rd.chestLooted;
      room.hasFountain = rd.hasFountain;
      room.fountainUsed = rd.fountainUsed;
      room.hasShop = rd.hasShop;
      room.shopItems = rd.shopItems || [];
      room.shopOpenedThisVisit = rd.shopOpenedThisVisit || false;
      room._restChest = rd._restChest || false;
      room.hasStairs = rd.hasStairs || false;
      room.stairsPlaced = rd.stairsPlaced || false;
      return room;
    });

    return gen;
  }

  // 恢复怪物
  static restoreMonsters(data, floorLevel, dungeon) {
    if (!data || !Array.isArray(data)) return [];
    const rooms = dungeon ? dungeon.rooms : [];
    return data.map(md => {
      let monster;
      if (md.isBoss) {
        // 重建BOSS
        const bossTemplate = getBossForFloor(floorLevel);
        monster = new BossMonster(bossTemplate, floorLevel);
        monster.attack = md.attack || monster.attack;
        monster.defense = md.defense || monster.defense;
        monster.skillCooldowns = md.skillCooldowns || monster.skillCooldowns;
      } else {
        // 重建普通怪物（从全系列MONSTERS中查找）
        const template = (window.MONSTERS || MONSTERS).find(m => m.id === md.monsterId);
        if (!template) return null;
        monster = new Monster(template, floorLevel);
        monster.attack = md.attack || monster.attack;
        monster.defense = md.defense || monster.defense;
        monster.critRate = md.critRate || monster.critRate;
        monster.dodgeRate = md.dodgeRate || monster.dodgeRate;
        monster.speed = md.speed || monster.speed;
        monster.exp = md.exp || monster.exp;
        monster.goldMin = md.goldMin || monster.goldMin;
        monster.goldMax = md.goldMax || monster.goldMax;
        monster.frozenTimer = md.frozenTimer || 0;
        monster.buffAttack = md.buffAttack || 0;
        monster.buffTimer = md.buffTimer || 0;
        monster.attackCooldown = md.attackCooldown || 0;
        monster.splitCount = md.splitCount || 0;
        monster._poisonDmg = md._poisonDmg || 0;
        monster._poisonTimer = md._poisonTimer || 0;
      }
      monster.x = md.x;
      monster.y = md.y;
      monster.hp = md.hp;
      monster.maxHP = md.maxHP;
      monster.alive = md.alive;
      monster.frozenTimer = md.frozenTimer || monster.frozenTimer || 0;
      monster.attackCooldown = md.attackCooldown || monster.attackCooldown || 0;
      monster.tier = md.tier || monster.tier || 'normal';
      monster._slowed = md._slowed || false;
      // 恢复归属房间
      if (md.boundRoomIdx >= 0 && md.boundRoomIdx < rooms.length) {
        monster.boundRoom = rooms[md.boundRoomIdx];
      }
      return monster;
    }).filter(m => m !== null);
  }

  // 恢复地面物品
  static restoreRoomItems(data) {
    if (!data || !Array.isArray(data)) return [];
    return data.map(rd => ({
      x: rd.x, y: rd.y,
      drop: rd.drop,
      alive: rd.alive,
      life: rd.life,
    }));
  }

  // 检查是否有存档
  static hasSave() {
    return localStorage.getItem(SAVE_KEY) !== null;
  }

  // 删除存档
  static deleteSave() {
    localStorage.removeItem(SAVE_KEY);
  }

  // 获取存档信息
  static getSaveInfo() {
    const data = SaveManager.load();
    if (!data) return null;
    const classes = window.CLASSES || CLASSES;
    const cls = classes[data.hero.classId];
    return {
      className: cls ? cls.name : '未知',
      level: data.hero.level,
      floor: data.floor,
      timestamp: data.timestamp,
    };
  }
}
