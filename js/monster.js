// ============================================================
// 深渊回响 - 怪物与BOSS类
// ============================================================

class Monster {
  constructor(template, floorLevel) {
    const b = template.base;
    // 随层数增强
    const scale = 1 + (floorLevel - 1) * 0.12;

    this.id = template.id;
    this.name = template.name;
    this.template = template;
    this.tier = 'normal'; // 怪物级别：normal/elite/boss

    this.maxHP = Math.floor(b.hp * scale);
    this.hp = this.maxHP;
    this.attack = Math.floor(b.attack * scale);
    this.defense = Math.floor(b.defense * scale);
    this.critRate = Math.min(0.4, b.critRate + floorLevel * 0.005);
    this.dodgeRate = Math.min(0.3, b.dodgeRate + floorLevel * 0.003);
    this.speed = b.speed + floorLevel * 2;

    this.exp = Math.floor(template.exp * (1 + floorLevel * 0.1));
    this.goldMin = Math.floor(template.gold.min * (1 + floorLevel * 0.1));
    this.goldMax = Math.floor(template.gold.max * (1 + floorLevel * 0.1));

    this.color = template.color;
    this.size = template.size;
    this.skill = template.skill;

    // 位置
    this.x = 0;
    this.y = 0;

    // 攻击冷却
    this.attackCooldown = 0;
    this.attackInterval = 1.2 + Math.random() * 0.3;

    // 状态
    this.alive = true;
    this.frozenTimer = 0;
    this.buffAttack = 0; // 兽人怒吼加成
    this.buffTimer = 0;

    // 行为
    this.moveTimer = 0;
    this.moveInterval = 0.5 + Math.random() * 0.5;

    // 目标位置（巡逻）
    this.targetX = this.x;
    this.targetY = this.y;

    // 闪现（幽灵用）
    this.phaseCooldown = 0;

    // 分裂（史莱姆用）
    this.splitCount = 0;

    // 归属房间（怪物只能在房间内活动，不能走到过道）
    this.boundRoom = null;
  }

  // 检查位置是否在归属房间内
  isInBoundRoom(px, py) {
    if (!this.boundRoom) return true;
    const room = this.boundRoom;
    const margin = 12;
    const left = (room.x + 1) * TILE_SIZE + margin;
    const right = (room.x + room.w - 1) * TILE_SIZE - margin;
    const top = (room.y + 1) * TILE_SIZE + margin;
    const bottom = (room.y + room.h - 1) * TILE_SIZE - margin;
    return px >= left && px <= right && py >= top && py <= bottom;
  }

  // 检查英雄是否在怪物的归属房间内
  isHeroInMyRoom(hero, dungeon) {
    if (!this.boundRoom) return true;
    const heroRoom = dungeon ? dungeon.getRoomAtPos(hero.x, hero.y) : null;
    return heroRoom === this.boundRoom;
  }

  getTotalAttack() {
    return this.attack + this.buffAttack;
  }

  getTotalDefense() {
    return this.defense;
  }

  // 是否BOSS
  get isBoss() {
    return false;
  }

  takeDamage(rawDamage) {
    if (chance(this.dodgeRate)) {
      return { damage: 0, dodged: true };
    }

    let damage = Math.max(1, rawDamage);
    // 骷髅格挡
    let blocked = false;
    if (this.id === 'skeleton' && chance(0.15)) {
      damage = Math.floor(damage * 0.5);
      blocked = true;
    }

    this.hp -= damage;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
    }

    return { damage, dodged: false, blocked };
  }

  // AI更新
  update(dt, hero, allMonsters, dungeon) {
    if (!this.alive) return;

    // 冰冻
    if (this.frozenTimer > 0) {
      this.frozenTimer -= dt;
      return;
    }

    // 技能减速计时器
    if (this._skillSlowTimer > 0) {
      this._skillSlowTimer -= dt;
      if (this._skillSlowTimer <= 0) {
        this._skillSlowed = false;
        this._skillSlowAmount = 0;
      }
    }

    // Buff计时
    if (this.buffTimer > 0) {
      this.buffTimer -= dt;
      if (this.buffTimer <= 0) this.buffAttack = 0;
    }

    // 攻击冷却
    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    // 移向英雄
    const dx = hero.x - this.x;
    const dy = hero.y - this.y;
    const d = Math.sqrt(dx * dx + dy * dy);

    // 攻击范围
    const attackRange = 35;

    if (d <= attackRange) {
      // 在攻击范围内，攻击
      if (this.attackCooldown <= 0) {
        this.attackCooldown = this.attackInterval;
        // 技能判定
        let skillUsed = null;
        if (this.skill && chance(this.skill.chance)) {
          skillUsed = this.skill;
        }
        return { type: 'attack', skill: skillUsed };
      }
    } else {
      // 只有英雄在房间内时才追击
      if (!this.isHeroInMyRoom(hero, dungeon)) {
        return null;
      }

      // 移向英雄
      const effectiveSpeed = this.speed * (this._skillSlowed ? (1 - this._skillSlowAmount) : 1);
      const speed = effectiveSpeed * dt;
      const moveX = (dx / d) * speed;
      const moveY = (dy / d) * speed;

      // 碰撞检测（不穿过其他怪物）
      let canMove = true;
      for (const m of allMonsters) {
        if (m === this || !m.alive) continue;
        if (Math.abs((this.x + moveX) - m.x) < 30 && Math.abs((this.y + moveY) - m.y) < 30) {
          canMove = false;
          break;
        }
      }

      // 地形碰撞检测（怪物不能穿墙）
      if (canMove && dungeon) {
        const r = 10;
        const newX = this.x + moveX;
        const newY = this.y + moveY;
        const corners = [
          { x: newX - r, y: newY - r },
          { x: newX + r, y: newY - r },
          { x: newX - r, y: newY + r },
          { x: newX + r, y: newY + r },
        ];
        for (const c of corners) {
          const mx = Math.floor(c.x / TILE_SIZE);
          const my = Math.floor(c.y / TILE_SIZE);
          if (!dungeon.isWalkable(mx, my)) {
            canMove = false;
            break;
          }
        }
      }

      // 房间边界检测（怪物不能离开归属房间）
      if (canMove) {
        if (!this.isInBoundRoom(this.x + moveX, this.y + moveY)) {
          canMove = false;
        }
      }

      if (canMove) {
        this.x += moveX;
        this.y += moveY;
      }
    }

    return null;
  }

  // 兽人怒吼技能
  applyBuffAttack(value, duration) {
    this.buffAttack = value;
    this.buffTimer = duration;
  }

  // 获取金币
  getGoldDrop() {
    return randInt(this.goldMin, this.goldMax);
  }
}

// === BOSS类 ===
class BossMonster {
  constructor(template, floorLevel) {
    const b = template.base;
    const scale = 1 + (floorLevel - 1) * 0.08;
    const bossScale = 1.3; // BOSS额外增强

    this.id = template.id;
    this.name = template.name;
    this.template = template;
    this.bossFloor = template.floor;
    this.tier = 'boss'; // 怪物级别

    this.maxHP = Math.floor(b.hp * scale * bossScale);
    this.hp = this.maxHP;
    this.attack = Math.floor(b.attack * scale * bossScale);
    this.defense = Math.floor(b.defense * scale * bossScale);
    this.critRate = Math.min(0.5, b.critRate + floorLevel * 0.005);
    this.dodgeRate = Math.min(0.25, b.dodgeRate + floorLevel * 0.003);
    this.speed = b.speed + floorLevel;

    this.exp = Math.floor(template.exp * (1 + floorLevel * 0.15));
    this.goldMin = Math.floor(template.gold.min * (1 + floorLevel * 0.1));
    this.goldMax = Math.floor(template.gold.max * (1 + floorLevel * 0.1));

    this.color = template.color;
    this.size = template.size;
    this.skills = template.skills;

    // 位置
    this.x = 0;
    this.y = 0;

    // 攻击冷却
    this.attackCooldown = 0;
    this.attackInterval = 1.5;

    // 状态
    this.alive = true;
    this.frozenTimer = 0;

    // 技能冷却
    this.skillCooldowns = this.skills.map(() => 0);

    // 归属房间
    this.boundRoom = null;
  }

  get isBoss() { return true; }
  getTotalAttack() { return this.attack; }
  getTotalDefense() { return this.defense; }

  // 检查位置是否在归属房间内
  isInBoundRoom(px, py) {
    if (!this.boundRoom) return true;
    const room = this.boundRoom;
    const margin = 16;
    const left = (room.x + 1) * TILE_SIZE + margin;
    const right = (room.x + room.w - 1) * TILE_SIZE - margin;
    const top = (room.y + 1) * TILE_SIZE + margin;
    const bottom = (room.y + room.h - 1) * TILE_SIZE - margin;
    return px >= left && px <= right && py >= top && py <= bottom;
  }

  // 检查英雄是否在BOSS的归属房间内
  isHeroInMyRoom(hero, dungeon) {
    if (!this.boundRoom) return true;
    const heroRoom = dungeon ? dungeon.getRoomAtPos(hero.x, hero.y) : null;
    return heroRoom === this.boundRoom;
  }

  takeDamage(rawDamage) {
    let damage = Math.max(1, rawDamage);
    this.hp -= damage;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
    }
    return { damage, dodged: false, blocked: false };
  }

  update(dt, hero, allMonsters, dungeon) {
    if (!this.alive) return null;

    if (this.frozenTimer > 0) {
      this.frozenTimer -= dt;
      return null;
    }

    // 技能冷却
    for (let i = 0; i < this.skillCooldowns.length; i++) {
      if (this.skillCooldowns[i] > 0) this.skillCooldowns[i] -= dt;
    }

    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    const dx = hero.x - this.x;
    const dy = hero.y - this.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const attackRange = 40;

    // 使用技能
    for (let i = 0; i < this.skills.length; i++) {
      if (this.skillCooldowns[i] <= 0 && chance(this.skills[i].chance * dt * 2)) {
        this.skillCooldowns[i] = 5 + Math.random() * 3; // CD 5-8秒
        return { type: 'skill', skill: this.skills[i] };
      }
    }

    if (d <= attackRange) {
      if (this.attackCooldown <= 0) {
        this.attackCooldown = this.attackInterval;
        return { type: 'attack', skill: null };
      }
    } else {
      // 只有英雄在房间内时才追击
      if (!this.isHeroInMyRoom(hero, dungeon)) {
        return null;
      }

      const effectiveSpeed = this.speed * (this._skillSlowed ? (1 - this._skillSlowAmount) : 1);
      const speed = effectiveSpeed * dt;
      const moveX = (dx / d) * speed;
      const moveY = (dy / d) * speed;

      // 地形碰撞检测
      let canMove = true;
      if (dungeon) {
        const r = 14;
        const newX = this.x + moveX;
        const newY = this.y + moveY;
        const corners = [
          { x: newX - r, y: newY - r },
          { x: newX + r, y: newY - r },
          { x: newX - r, y: newY + r },
          { x: newX + r, y: newY + r },
        ];
        for (const c of corners) {
          const mx = Math.floor(c.x / TILE_SIZE);
          const my = Math.floor(c.y / TILE_SIZE);
          if (!dungeon.isWalkable(mx, my)) {
            canMove = false;
            break;
          }
        }
      }

      // 房间边界检测
      if (canMove) {
        if (!this.isInBoundRoom(this.x + moveX, this.y + moveY)) {
          canMove = false;
        }
      }

      if (canMove) {
        this.x += moveX;
        this.y += moveY;
      }
    }

    return null;
  }

  getGoldDrop() {
    return randInt(this.goldMin, this.goldMax);
  }
}

// === 根据层数生成怪物（使用系列系统） ===
// 每个大循环随机选一个系列，小怪从系列normalMonsters中选
function generateMonstersForFloor(floor, count, currentMonsters) {
  const monsters = [];
  const getSeriesFn = window.getSeriesForFloor || getSeriesForFloor;
  const series = getSeriesFn(floor);
  if (!series || !series.normalMonsters) return monsters;

  // 随层数逐步解锁更多小怪
  const pool = series.normalMonsters;
  let unlockCount = Math.min(pool.length, 4 + Math.floor(floor / 2));
  const available = pool.slice(0, unlockCount);

  for (let i = 0; i < count; i++) {
    const template = randPick(available);
    const m = new Monster(template, floor);
    monsters.push(m);
  }
  return monsters;
}

// 获取当前层数的BOSS模板（从当前系列中选取）
function getBossForFloor(floor) {
  const getSeriesFn = window.getSeriesForFloor || getSeriesForFloor;
  const series = getSeriesFn(floor);
  if (!series || !series.bosses || series.bosses.length === 0) {
    // 回退到旧BOSSES数据
    const BOSSES_DATA = window.BOSSES || BOSSES;
    const _BCL = window.BIG_CYCLE_LENGTH || 16;
    const bigCycle = Math.ceil(floor / _BCL);
    const bossIndex = (bigCycle - 1) % BOSSES_DATA.length;
    return BOSSES_DATA[bossIndex];
  }

  // 大循环内BOSS顺序：第3小循环的boss层用第1个boss，第6小循环（下个大循环）用第2个...
  const _BCL = window.BIG_CYCLE_LENGTH || 16;
  const bigCycle = Math.ceil(floor / _BCL);
  const bossIndex = (bigCycle - 1) % series.bosses.length;
  return series.bosses[bossIndex];
}

// === 精英怪物生成（使用系列精英池） ===
function generateEliteMonstersForFloor(floor, count, currentMonsters) {
  const monsters = [];
  const getSeriesFn = window.getSeriesForFloor || getSeriesForFloor;
  const series = getSeriesFn(floor);

  // 获取精英池
  let elitePool;
  if (series && series.eliteMonsters && series.eliteMonsters.length > 0) {
    // 随层数逐步解锁更多精英
    const unlockCount = Math.min(series.eliteMonsters.length, 3 + Math.floor(floor / 5));
    elitePool = series.eliteMonsters.slice(0, unlockCount);
  } else {
    // 回退：从普通怪物中选
    elitePool = [];
  }

  if (elitePool.length === 0) return monsters;

  for (let i = 0; i < count; i++) {
    const template = randPick(elitePool);
    const m = new Monster(template, floor);
    m.tier = 'elite';
    // 精英强化
    m.maxHP = Math.floor(m.maxHP * 1.4);
    m.hp = m.maxHP;
    m.attack = Math.floor(m.attack * 1.3);
    m.exp = Math.floor(m.exp * 1.5);
    m.goldMin = Math.floor(m.goldMin * 1.5);
    m.goldMax = Math.floor(m.goldMax * 1.5);
    m.size = Math.min(1.3, (m.size || 0.8) * 1.15);
    m.color = darkenColor(m.color, 20);
    monsters.push(m);
  }
  return monsters;
}

// 颜色加深辅助函数
function darkenColor(hex, amt) {
  let r = parseInt(hex.slice(1, 3), 16);
  let g = parseInt(hex.slice(3, 5), 16);
  let b = parseInt(hex.slice(5, 7), 16);
  r = Math.max(0, r - amt);
  g = Math.max(0, g - amt);
  b = Math.max(0, b - amt);
  return '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('');
}
