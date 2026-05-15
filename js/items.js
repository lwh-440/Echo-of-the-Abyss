// ============================================================
// 深渊回响 - 装备/道具/商店系统
// ============================================================

// === 生成随机装备 ===
function generateEquip(floorLevel, rarity) {
  const template = randPick(EQUIP_TEMPLATES);
  const rarityKey = rarity || randPick(Object.keys(RARITY_MULT));
  const mult = RARITY_MULT[rarityKey];
  const stat = {};

  // 基础属性
  for (const [key, val] of Object.entries(template.baseStat)) {
    stat[key] = Math.floor(val * mult * (0.8 + Math.random() * 0.4));
  }

  // 稀有/史诗/传说/先古额外属性
  if (rarityKey === RARITY.RARE || rarityKey === RARITY.EPIC || rarityKey === RARITY.LEGENDARY || rarityKey === RARITY.ANCIENT) {
    const extraStats = [
      { attack: Math.floor(2 * mult) },
      { defense: Math.floor(1 * mult) },
      { hp: Math.floor(8 * mult) },
      { critRate: 0.02 * mult },
      { dodgeRate: 0.02 * mult },
    ];
    let extras;
    if (rarityKey === RARITY.ANCIENT) extras = 3;
    else if (rarityKey === RARITY.LEGENDARY) extras = 2;
    else extras = 1;
    for (let i = 0; i < extras; i++) {
      const extra = randPick(extraStats);
      for (const [k, v] of Object.entries(extra)) {
        stat[k] = (stat[k] || 0) + v;
      }
    }
  }

  // 限制暴击/闪避不超过合理值
  if (stat.critRate) stat.critRate = Math.min(0.2, stat.critRate);
  if (stat.dodgeRate) stat.dodgeRate = Math.min(0.15, stat.dodgeRate);

  return {
    name: rarityPrefix(rarityKey) + template.name,
    slot: template.slot,
    rarity: rarityKey,
    stat: stat,
    icon: template.icon,
    price: Math.floor(15 * mult * (1 + floorLevel * 0.1)),
    type: 'equipment',
    classRequirement: template.classRequirement || null,
  };
}

function rarityPrefix(rarity) {
  switch (rarity) {
    case RARITY.COMMON: return '';
    case RARITY.UNCOMMON: return '精良·';
    case RARITY.RARE: return '稀有·';
    case RARITY.EPIC: return '史诗·';
    case RARITY.LEGENDARY: return '传说·';
    case RARITY.ANCIENT: return '先古·';
    default: return '';
  }
}

// === 统计信息文本 ===
function equipStatString(stat) {
  const parts = [];
  if (stat.attack) parts.push(`攻击+${stat.attack}`);
  if (stat.defense) parts.push(`防御+${stat.defense}`);
  if (stat.hp) parts.push(`HP+${stat.hp}`);
  if (stat.critRate) parts.push(`暴击+${Math.round(stat.critRate*100)}%`);
  if (stat.dodgeRate) parts.push(`闪避+${Math.round(stat.dodgeRate*100)}%`);
  return parts.join(' ');
}

// === 生成商店物品 ===
function generateShopItems(floor, hero) {
  const items = [];

  // 消耗品
  const consumableKeys = Object.keys(ITEMS);
  for (let i = 0; i < 3; i++) {
    const key = randPick(consumableKeys);
    const item = { ...ITEMS[key], id: key };
    item.price = Math.floor(item.price * (1 + floor * 0.1)); // 商店价格上调
    items.push(item);
  }

  // 装备（稀有度下调）
  const rarityWeights = [RARITY.COMMON, RARITY.COMMON, RARITY.COMMON, RARITY.UNCOMMON, RARITY.UNCOMMON, RARITY.RARE];
  for (let i = 0; i < 2; i++) {
    const rarity = randPick(rarityWeights);
    const equip = generateEquip(floor, rarity);
    equip.price = Math.floor(equip.price * 2.2); // 商店溢价上调
    items.push(equip);
  }

  return items;
}

// === 宝箱掉落 ===
function generateChestLoot(floor) {
  const loot = [];
  const roll = Math.random();

  if (roll < 0.45) {
    // 金币（下调）
    const gold = randInt(5, 18) + Math.floor(floor * 2);
    loot.push({ type: 'gold', amount: gold });
  } else if (roll < 0.65) {
    // 装备（下调概率和高稀有度）
    const rarityRoll = Math.random();
    let rarity;
    if (rarityRoll < 0.60) rarity = RARITY.COMMON;
    else if (rarityRoll < 0.88) rarity = RARITY.UNCOMMON;
    else if (rarityRoll < 0.97) rarity = RARITY.RARE;
    else rarity = RARITY.EPIC;
    loot.push({ type: 'equipment', item: generateEquip(floor, rarity) });
  } else if (roll < 0.85) {
    // 药水
    const key = Math.random() < 0.6 ? 'healthPotion' : 'bigHealthPotion';
    loot.push({ type: 'item', item: { ...ITEMS[key], id: key } });
  } else if (roll < 0.95) {
    // 炸弹
    loot.push({ type: 'item', item: { ...ITEMS.bomb, id: 'bomb' } });
  } else {
    // 魂晶
    const souls = randInt(1, 3);
    loot.push({ type: 'souls', amount: souls });
  }

  return loot;
}

// === 怪物掉落（金币、魂晶、装备——按级别分级） ===
function generateMonsterDrop(monster, hero) {
  const drops = [];
  const goldMult = hero.getGoldMult();
  const floor = hero.floorReached;
  const tier = monster.tier || 'normal';

  // 金币（下调）
  const gold = Math.floor(monster.getGoldDrop() * goldMult * 0.55);
  drops.push({ type: 'gold', amount: gold });

  // 魂晶掉落
  let soulChance, soulAmount;
  if (tier === 'elite') {
    soulChance = 0.22 + Math.min(0.15, floor * 0.005);
    soulAmount = 1 + Math.floor(floor / 6);
  } else {
    soulChance = 0.10 + Math.min(0.15, floor * 0.006);
    soulAmount = 1 + Math.floor(floor / 8);
  }
  if (Math.random() < soulChance) {
    drops.push({ type: 'souls', amount: soulAmount });
  }

  // 装备掉落（按级别分级，下调概率和高稀有度）
  let equipChance, rarityWeights, dropCount;
  if (tier === 'elite') {
    equipChance = 0.22; // 精英22%概率
    rarityWeights = [
      RARITY.COMMON, RARITY.COMMON, RARITY.COMMON,
      RARITY.UNCOMMON, RARITY.UNCOMMON,
      RARITY.RARE, RARITY.RARE,
      RARITY.EPIC,
    ];
    dropCount = Math.random() < 0.08 ? 2 : 1; // 8%概率掉2件
  } else {
    // 普通怪物
    equipChance = 0.06 + Math.min(0.06, floor * 0.003); // 6%~12%
    rarityWeights = [
      RARITY.COMMON, RARITY.COMMON, RARITY.COMMON, RARITY.COMMON,
      RARITY.UNCOMMON, RARITY.UNCOMMON,
      RARITY.RARE,
    ];
    dropCount = 1;
  }

  if (Math.random() < equipChance) {
    for (let i = 0; i < dropCount; i++) {
      const rarity = randPick(rarityWeights);
      drops.push({ type: 'equipment', item: generateEquip(floor, rarity) });
    }
  }

  return drops;
}

// === BOSS掉落（金币、魂晶 + 必定先古装备） ===
function generateBossDrop(boss, hero) {
  const drops = [];
  const goldMult = hero.getGoldMult();
  const floor = hero.floorReached;

  // 大量金币
  const gold = Math.floor(boss.getGoldDrop() * goldMult);
  drops.push({ type: 'gold', amount: gold });

  // 必定掉落大量魂晶
  const bossSouls = randInt(3 + Math.floor(floor / 5), 8 + Math.floor(floor / 3));
  drops.push({ type: 'souls', amount: bossSouls });

  // 概率额外装备（30%概率再掉一件稀有~传说装备）
  if (Math.random() < 0.30) {
    const rarity = randPick([RARITY.RARE, RARITY.RARE, RARITY.EPIC, RARITY.EPIC, RARITY.LEGENDARY]);
    drops.push({ type: 'equipment', item: generateEquip(floor, rarity) });
  }

  // 必定掉落一件先古装备
  drops.push({ type: 'equipment', item: generateAncientEquip(floor) });

  return drops;
}

// === 生成先古装备（BOSS专属掉落） ===
function generateAncientEquip(floor) {
  const template = randPick(EQUIP_TEMPLATES);
  const mult = RARITY_MULT.ancient;

  const stat = {};
  // 基础属性大幅提升
  for (const [key, val] of Object.entries(template.baseStat)) {
    stat[key] = Math.floor(val * mult * (1.0 + Math.random() * 0.3));
  }

  // 先古装备固定3条额外属性
  const extraStats = [
    { attack: Math.floor(3 * mult) },
    { defense: Math.floor(2 * mult) },
    { hp: Math.floor(12 * mult) },
    { critRate: Math.min(0.08, 0.03 * mult) },
    { dodgeRate: Math.min(0.06, 0.02 * mult) },
  ];
  for (let i = 0; i < 3; i++) {
    const extra = randPick(extraStats);
    for (const [k, v] of Object.entries(extra)) {
      stat[k] = (stat[k] || 0) + v;
    }
  }

  // 限制暴击/闪避
  if (stat.critRate) stat.critRate = Math.min(0.25, stat.critRate);
  if (stat.dodgeRate) stat.dodgeRate = Math.min(0.20, stat.dodgeRate);

  return {
    name: '先古·' + template.name,
    slot: template.slot,
    rarity: RARITY.ANCIENT,
    stat: stat,
    icon: template.icon,
    price: Math.floor(40 * mult * (1 + floor * 0.1)),
    type: 'equipment',
    classRequirement: template.classRequirement || null,
  };
}

// === 物品比较（用于装备替换提示） ===
function compareEquip(oldEquip, newEquip) {
  if (!oldEquip) return true;
  const oldScore = Object.values(oldEquip.stat).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0);
  const newScore = Object.values(newEquip.stat).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0);
  return newScore > oldScore;
}

// === 修整层商店物品（更好的奖励，但价格上调） ===
function generateRestShopItems(floor, hero) {
  const items = [];

  // 更好/更多的消耗品
  const consumableKeys = ['healthPotion', 'bigHealthPotion', 'bomb', 'reviveAmulet'];
  for (let i = 0; i < 4; i++) {
    const key = randPick(consumableKeys);
    const item = { ...ITEMS[key], id: key };
    item.price = Math.floor(item.price * (1 + floor * 0.08)); // 修整层价格上调
    items.push(item);
  }

  // 稀有度更高的装备（稀有度下调）
  const rarityWeights = [RARITY.UNCOMMON, RARITY.UNCOMMON, RARITY.UNCOMMON, RARITY.RARE, RARITY.RARE, RARITY.EPIC];
  for (let i = 0; i < 3; i++) {
    const rarity = randPick(rarityWeights);
    const equip = generateEquip(floor, rarity);
    equip.price = Math.floor(equip.price * 1.5); // 修整层1.5倍价格
    items.push(equip);
  }

  return items;
}

// === 修整层豪华宝箱掉落（更好的奖励） ===
function generateRestChestLoot(floor) {
  const loot = [];
  const roll = Math.random();

  if (roll < 0.3) {
    // 大量金币（下调）
    const gold = randInt(30, 60) + Math.floor(floor * 3);
    loot.push({ type: 'gold', amount: gold });
  } else if (roll < 0.6) {
    // 稀有以上装备（下调高稀有度）
    const rarityRoll = Math.random();
    let rarity;
    if (rarityRoll < 0.35) rarity = RARITY.UNCOMMON;
    else if (rarityRoll < 0.75) rarity = RARITY.RARE;
    else if (rarityRoll < 0.95) rarity = RARITY.EPIC;
    else rarity = RARITY.LEGENDARY;
    loot.push({ type: 'equipment', item: generateEquip(floor, rarity) });
  } else if (roll < 0.8) {
    // 大生命药水 + 金币
    loot.push({ type: 'item', item: { ...ITEMS.bigHealthPotion, id: 'bigHealthPotion' } });
    loot.push({ type: 'gold', amount: randInt(20, 40) });
  } else if (roll < 0.9) {
    // 复活护符
    loot.push({ type: 'item', item: { ...ITEMS.reviveAmulet, id: 'reviveAmulet' } });
  } else {
    // 大量魂晶
    const souls = randInt(5, 10);
    loot.push({ type: 'souls', amount: souls });
  }

  return loot;
}
