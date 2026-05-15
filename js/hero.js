// ============================================================
// 深渊回响 - 英雄类与角色创建系统
// ============================================================

class Hero {
  constructor(classId, name) {
    const classes = window.CLASSES || CLASSES;
    const cls = classes[classId];
    this.classId = classId;
    this.className = cls ? cls.name : '未知';
    this.name = name || (cls ? cls.name : '勇者');
    this.color = cls ? cls.color : '#ffffff';

    // === 基础属性（受天赋影响） ===
    this.talentBonus = {
      hp: 0, attack: 0, defense: 0,
      critRate: 0, dodgeRate: 0,
      goldMult: 0, expMult: 0, regen: 0,
      lifesteal: 0, thorns: 0, speedMult: 0,
      startGold: 0, secondChance: false,
    };

    const b = cls ? cls.base : { hp: 100, attack: 10, defense: 5, critRate: 0.05, dodgeRate: 0.05, speed: 100 };
    this.baseHP = Number(b.hp) + Number(this.talentBonus.hp);
    this.baseAttack = Number(b.attack) + Number(this.talentBonus.attack);
    this.baseDefense = Number(b.defense) + Number(this.talentBonus.defense);
    this.baseCritRate = Number(b.critRate) + Number(this.talentBonus.critRate);
    this.baseDodgeRate = Number(b.dodgeRate) + Number(this.talentBonus.dodgeRate);
    this.baseSpeed = Number(b.speed);

    // === 等级 ===
    this.level = 1;
    this.exp = 0;
    const expFn = window.expForLevel || expForLevel;
    this.expToNext = typeof expFn === 'function' ? expFn(1) : 30;

    // === 属性点 ===
    this.statPoints = 0; // 每级3点可分配
    // 各属性已升级次数（用于递增消耗）
    this.statLevels = { hp: 0, attack: 0, defense: 0, backpack: 0 };

    // === 装备槽 ===
    this.equipment = {
      weapon: null, offhand: null, helmet: null,
      chest: null, boots: null, accessory: null,
    };

    // === 当前HP ===
    this.hp = this.getMaxHP();
    if (isNaN(this.hp) || this.hp <= 0) this.hp = 1;

    // === 技能树加成（由SkillTreeManager应用） ===
    this.skillBonus = {
      attack: 0, defense: 0, hp: 0, critRate: 0, dodgeRate: 0,
      speed: 0, atkSpeed: 0, lifesteal: 0, thorns: 0,
      sweepChance: 0, dmgReduction: 0, killBuff: 0,
      lowHpDefMult: 0, poisonDmg: 0, trapDmg: 0, range: 0,
      critDmg: 0, fireAura: 0, freezeChance: 0,
      lightningChance: 0, chainChance: 0,
      meteorDmg: 0, enemySlow: 0, killHeal: 0,
      shield: 0,
    };
    // 战吼临时buff
    this.killBuffTimer = 0;
    this.killBuffActive = false;
    // 陨石冷却
    this.meteorCooldown = 0;

    // === 奖励乘区（祝福提供） ===
    this.bonusAttackMult = 0;
    this.bonusDefenseMult = 0;
    this.bonusHPMult = 0;
    this.bonusCritRate = 0;
    this.bonusDodgeRate = 0;
    this.bonusSpeedMult = 0;
    this.bonusLifesteal = 0;
    this.bonusThorns = 0;
    this.bonusGoldMult = 0;
    this.bonusExpMult = 0;
    this.bonusRegen = 0;
    this.bonusAtkSpeedMult = 0;
    this.bonusFireAura = 0;
    this.bonusFreeze = 0;
    this.shield = 0;
    this.shieldTimer = 0; // 护盾剩余有效时间（秒），0表示无护盾或无计时

    // === 金币 / 魂晶 ===
    this.gold = 50 + this.talentBonus.startGold;
    this.souls = 0;

    // === 背包 ===
    this.inventory = [];
    this.maxInventorySize = 20; // 初始背包容量

    // === 祝福列表 ===
    this.blessings = [];

    // === 位置 ===
    this.x = 0;
    this.y = 0;

    // === 攻击冷却 ===
    this.attackCooldown = 0;
    this.attackInterval = 0.8; // 秒

    // === 状态 ===
    this.frozenTimer = 0;
    this.buffs = [];
    this.alive = true;

    // === 技能冷却追踪 ===
    this.skillCooldowns = {}; // { skillId: remainingCooldown }

    // === 主动技能临时Buff ===
    this.activeSkillBuffs = []; // [{ type, value, duration, elapsed }]

    // === 统计 ===
    this.totalKills = 0;
    this.floorReached = 1;
  }

  // 获取最大HP（带NaN安全）
  getMaxHP() {
    let hp = Number(this.baseHP) || 0;
    // 装备加成
    const slots = window.EQUIP_SLOTS || EQUIP_SLOTS;
    for (const slot of slots) {
      const eq = this.equipment[slot];
      if (eq && eq.stat && eq.stat.hp) hp += Number(eq.stat.hp) || 0;
    }
    // 等级成长
    const cls = window.CLASSES ? window.CLASSES[this.classId] : CLASSES[this.classId];
    if (cls && cls.hpPerLevel) {
      hp += ((Number(this.level) || 1) - 1) * Number(cls.hpPerLevel);
    }
    // 技能树HP加成
    hp += (this.skillBonus ? this.skillBonus.hp || 0 : 0);
    const bonusMult = Number(this.bonusHPMult) || 0;
    const result = Math.floor(hp * (1 + bonusMult));
    return isNaN(result) || result <= 0 ? 1 : result;
  }

  // 获取总攻击力（带NaN安全）
  getTotalAttack() {
    const cls = window.CLASSES ? window.CLASSES[this.classId] : CLASSES[this.classId];
    const level = Number(this.level) || 1;
    let atk = (Number(this.baseAttack) || 0) + (level - 1) * (cls ? Number(cls.atkPerLevel) || 0 : 0);
    const slots = window.EQUIP_SLOTS || EQUIP_SLOTS;
    for (const slot of slots) {
      const eq = this.equipment[slot];
      if (eq && eq.stat && eq.stat.attack) atk += Number(eq.stat.attack) || 0;
    }
    // 技能树攻击加成
    atk += (this.skillBonus ? this.skillBonus.attack || 0 : 0);
    const buffAtk = this.getBuffAttack ? (Number(this.getBuffAttack()) || 0) : 0;
    atk += buffAtk;
    // 战吼buff
    if (this.killBuffActive && this.killBuffTimer > 0) {
      atk = Math.floor(atk * (1 + (this.skillBonus ? this.skillBonus.killBuff || 0 : 0)));
    }
    const result = Math.floor(atk * (1 + (Number(this.bonusAttackMult) || 0)));
    return isNaN(result) ? 1 : result;
  }

  // 获取总防御（带NaN安全）
  getTotalDefense() {
    const cls = window.CLASSES ? window.CLASSES[this.classId] : CLASSES[this.classId];
    const level = Number(this.level) || 1;
    let def = (Number(this.baseDefense) || 0) + (level - 1) * (cls ? Number(cls.defPerLevel) || 0 : 0);
    const slots = window.EQUIP_SLOTS || EQUIP_SLOTS;
    for (const slot of slots) {
      const eq = this.equipment[slot];
      if (eq && eq.stat && eq.stat.defense) def += Number(eq.stat.defense) || 0;
    }
    // 技能树防御加成
    def += (this.skillBonus ? this.skillBonus.defense || 0 : 0);
    // 不灭：HP低于30%时防御翻倍
    if (this.skillBonus && this.skillBonus.lowHpDefMult > 0) {
      const maxHP = this.getMaxHP();
      if (this.hp < maxHP * 0.3) {
        const mults = [0, 2, 3, 5];
        def = Math.floor(def * (mults[this.skillBonus.lowHpDefMult] || 2));
      }
    }
    const result = Math.floor(def * (1 + (Number(this.bonusDefenseMult) || 0)));
    return isNaN(result) ? 0 : result;
  }

  // 获取暴击率
  getCritRate() {
    let cr = this.baseCritRate + this.bonusCritRate;
    for (const slot of EQUIP_SLOTS) {
      const eq = this.equipment[slot];
      if (eq && eq.stat.critRate) cr += eq.stat.critRate;
    }
    cr += (this.skillBonus ? this.skillBonus.critRate || 0 : 0);
    return Math.min(0.8, cr);
  }

  // 获取闪避率
  getDodgeRate() {
    let dr = this.baseDodgeRate + this.bonusDodgeRate;
    for (const slot of EQUIP_SLOTS) {
      const eq = this.equipment[slot];
      if (eq && eq.stat.dodgeRate) dr += eq.stat.dodgeRate;
    }
    dr += (this.skillBonus ? this.skillBonus.dodgeRate || 0 : 0);
    dr += this.getActiveSkillBuffValue('dodge');
    return Math.min(0.7, dr);
  }

  // 获取移动速度
  getSpeed() {
    let spd = this.baseSpeed * (1 + this.bonusSpeedMult + this.talentBonus.speedMult + (this.skillBonus ? this.skillBonus.speed || 0 : 0));
    spd *= (1 + this.getActiveSkillBuffValue('speed'));
    if (this.frozenTimer > 0) spd *= 0.3;
    return spd;
  }

  // 获取攻击速度（每秒攻击次数）
  getAttackSpeed() {
    const base = 1 / this.attackInterval;
    return base * (1 + this.bonusAtkSpeedMult + (this.skillBonus ? this.skillBonus.atkSpeed || 0 : 0) + this.getActiveSkillBuffValue('atkSpeed'));
  }

  // 获取金币加成
  getGoldMult() {
    return 1 + this.bonusGoldMult + this.talentBonus.goldMult;
  }

  // 获取经验加成
  getExpMult() {
    return 1 + this.bonusExpMult + this.talentBonus.expMult;
  }

  // 每秒恢复
  getRegen() {
    return this.bonusRegen + this.talentBonus.regen;
  }

  // 升级
  addExp(amount) {
    this.exp += Math.floor(amount * this.getExpMult());
    let leveled = false;
    while (this.exp >= this.expToNext) {
      this.exp -= this.expToNext;
      this.level++;
      this.statPoints += 3;
      this.expToNext = expForLevel(this.level);
      // 升级恢复20%最大生命值
      const healAmt = Math.floor(this.getMaxHP() * 0.2);
      this.hp = Math.min(this.getMaxHP(), this.hp + healAmt);
      leveled = true;
    }
    return leveled;
  }

  // 受到伤害
  takeDamage(rawDamage) {
    // 闪避判定
    if (chance(this.getDodgeRate())) {
      return { damage: 0, dodged: true, blocked: false };
    }

    let damage = Math.max(1, rawDamage);

    // 技能树减伤（铁壁）+ 主动Buff
    const totalDmgReduction = (this.skillBonus ? this.skillBonus.dmgReduction || 0 : 0) + this.getActiveSkillBuffValue('dmgReduction');
    if (totalDmgReduction > 0) {
      damage = Math.max(1, Math.floor(damage * (1 - Math.min(0.5, totalDmgReduction))));
    }

    // 护盾吸收
    if (this.shield > 0) {
      if (this.shield >= damage) {
        this.shield -= damage;
        return { damage: 0, dodged: false, blocked: true, absorbed: damage };
      } else {
        damage -= this.shield;
        this.shield = 0;
        this.shieldTimer = 0;
      }
    }

    this.hp -= damage;

    // 荆棘反弹
    const thornPct = this.bonusThorns + this.talentBonus.thorns + this.getActiveSkillBuffValue('thorns');
    const thornDmg = thornPct > 0 ? Math.floor(damage * thornPct) : 0;

    if (this.hp <= 0) {
      this.hp = 0;
      // 不灭Buff：HP不会降到1以下
      if (this._undyingTimer > 0) {
        this.hp = 1;
        return { damage, dodged: false, blocked: false, thornDmg, undying: true };
      }
      // 第二次机会天赋
      if (this.talentBonus.secondChance) {
        this.hp = Math.floor(this.getMaxHP() * 0.5);
        this.talentBonus.secondChance = false;
        return { damage, dodged: false, blocked: false, fatal: true, revived: true, thornDmg };
      }
      this.alive = false;
    }

    return { damage, dodged: false, blocked: false, thornDmg };
  }

  // 治疗
  heal(amount) {
    const maxHP = this.getMaxHP();
    const before = this.hp;
    this.hp = Math.min(maxHP, this.hp + amount);
    return this.hp - before;
  }

  // 添加护盾（带有效时间限制）
  addShield(amount, duration = 10) {
    this.shield += amount;
    // 护盾计时器：取当前剩余时间与新持续时间的较大值（叠加护盾延长计时）
    this.shieldTimer = Math.max(this.shieldTimer, duration);
  }

  // 获取某属性下一次升级所需点数（递增消耗）
  getStatUpgradeCost(statKey) {
    const lv = this.statLevels[statKey] || 0;
    if (lv < 2) return 1;
    if (lv < 5) return 2;
    if (lv < 10) return 3;
    return Math.floor(lv / 5) + 1;
  }

  // 扩容背包
  expandBackpack() {
    this.maxInventorySize += 4;
  }

  // 攻击敌人（由combat系统调用）
  canAttack() {
    return this.attackCooldown <= 0;
  }

  resetAttackCooldown() {
    this.attackCooldown = 1.0 / this.getAttackSpeed();
  }

  // 应用天赋效果
  applyTalents(talentLevels) {
    // 先重置
    this.talentBonus = {
      hp: 0, attack: 0, defense: 0,
      critRate: 0, dodgeRate: 0,
      goldMult: 0, expMult: 0, regen: 0,
      lifesteal: 0, thorns: 0, speedMult: 0,
      startGold: 0, secondChance: false,
    };

    const tree = window.TALENT_TREE || TALENT_TREE;
    for (const talent of tree) {
      const lv = talentLevels[talent.id] || 0;
      if (lv > 0) {
        talent.apply(this, lv);
      }
    }

    const cls = (window.CLASSES || CLASSES)[this.classId];
    if (!cls) return;

    // 重新计算基础属性
    this.baseHP = Number(cls.base.hp) + Number(this.talentBonus.hp);
    this.baseAttack = Number(cls.base.attack) + Number(this.talentBonus.attack);
    this.baseDefense = Number(cls.base.defense) + Number(this.talentBonus.defense);
    this.baseCritRate = Number(cls.base.critRate) + Number(this.talentBonus.critRate);
    this.baseDodgeRate = Number(cls.base.dodgeRate) + Number(this.talentBonus.dodgeRate);
    this.baseSpeed = Number(cls.base.speed);
  }

  // 装备物品（返回替换下来的装备，或 'class_blocked' 表示职业不符）
  equipItem(item) {
    // 检查职业要求
    if (item.classRequirement && item.classRequirement !== this.classId) {
      return 'class_blocked';
    }
    const slot = item.slot;
    const old = this.equipment[slot];
    this.equipment[slot] = item;
    return old; // 返回替换下来的装备
  }

  // 卸下装备
  unequipSlot(slot) {
    const old = this.equipment[slot];
    this.equipment[slot] = null;
    return old;
  }

  // 使用消耗品
  useItem(item) {
    const eff = item.effect;
    if (eff.heal) {
      const healed = this.heal(eff.heal);
      return { used: true, msg: `恢复了 ${healed} 点HP` };
    }
    if (eff.buffAttack && eff.duration) {
      this.buffs.push({
        type: 'attack',
        value: eff.buffAttack,
        duration: eff.duration,
        elapsed: 0,
      });
      return { used: true, msg: `攻击力提升 ${eff.buffAttack}，持续 ${eff.duration/1000} 秒` };
    }
    if (eff.bombDamage) {
      return { used: true, bombDamage: eff.bombDamage, msg: '炸弹引爆！' };
    }
    if (eff.revive) {
      this.talentBonus.secondChance = true;
      return { used: true, msg: '获得一次复活机会' };
    }
    return { used: false, msg: '无法使用' };
  }

  // 更新buff
  updateBuffs(dt) {
    for (let i = this.buffs.length - 1; i >= 0; i--) {
      this.buffs[i].elapsed += dt * 1000;
      if (this.buffs[i].elapsed >= this.buffs[i].duration) {
        this.buffs.splice(i, 1);
      }
    }
    // 更新主动技能临时Buff
    for (let i = this.activeSkillBuffs.length - 1; i >= 0; i--) {
      this.activeSkillBuffs[i].elapsed += dt;
      if (this.activeSkillBuffs[i].elapsed >= this.activeSkillBuffs[i].duration) {
        this.activeSkillBuffs.splice(i, 1);
      }
    }
    // 不灭计时器
    if (this._undyingTimer > 0) {
      this._undyingTimer -= dt;
      if (this._undyingTimer < 0) this._undyingTimer = 0;
    }
    // 护盾计时器
    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) {
        this.shieldTimer = 0;
        if (this.shield > 0) {
          this.shield = 0;
        }
      }
    }
  }

  // 获取主动技能临时Buff加成值
  getActiveSkillBuffValue(buffType) {
    let total = 0;
    for (const b of this.activeSkillBuffs) {
      if (b.type === buffType) total += b.value;
    }
    return total;
  }

  // 检查主动技能Buff是否激活
  hasActiveSkillBuff(buffType) {
    return this.activeSkillBuffs.some(b => b.type === buffType);
  }

  // 使用主动技能（检查冷却，设置冷却）
  useActiveSkill(skillId, cooldown) {
    if (this.skillCooldowns[skillId] && this.skillCooldowns[skillId] > 0) {
      return false; // 冷却中
    }
    this.skillCooldowns[skillId] = cooldown;
    return true;
  }

  // 更新技能冷却（由主循环调用）
  updateSkillCooldowns(dt) {
    for (const id of Object.keys(this.skillCooldowns)) {
      if (this.skillCooldowns[id] > 0) {
        this.skillCooldowns[id] -= dt;
        if (this.skillCooldowns[id] < 0) this.skillCooldowns[id] = 0;
      }
    }
  }

  // 获取技能剩余冷却
  getSkillCooldown(skillId) {
    return this.skillCooldowns[skillId] || 0;
  }

  // 获取buff加成攻击力
  getBuffAttack() {
    let total = 0;
    for (const b of this.buffs) {
      if (b.type === 'attack') total += b.value;
    }
    // 包含主动技能Buff
    total += this.getActiveSkillBuffValue('attack');
    return total;
  }
}

// === 角色创建界面 ===
class CharacterCreator {
  static show(container) {
    container.innerHTML = `
      <div class="creator-overlay">
        <div class="creator-panel">
          <h1 class="creator-title">选择你的职业</h1>
          <div class="class-cards">
            ${Object.entries(CLASSES).map(([id, cls]) => `
              <div class="class-card" data-class="${id}">
                <div class="class-icon" style="background:${cls.color}">${cls.name[0]}</div>
                <h2>${cls.name}</h2>
                <p>${cls.desc}</p>
                <div class="class-stats">
                  <div>HP: ${cls.base.hp}</div>
                  <div>攻击: ${cls.base.attack}</div>
                  <div>防御: ${cls.base.defense}</div>
                  <div>暴击: ${Math.round(cls.base.critRate*100)}%</div>
                  <div>闪避: ${Math.round(cls.base.dodgeRate*100)}%</div>
                </div>
              </div>
            `).join('')}
          </div>
          <div class="creator-name">
            <label>英雄名称：</label>
            <input type="text" id="heroName" value="无名勇者" maxlength="10">
          </div>
          <button id="confirmClass" class="btn-glow" disabled>确认选择</button>
        </div>
      </div>
    `;

    let selectedClass = null;
    const cards = container.querySelectorAll('.class-card');
    const confirmBtn = container.querySelector('#confirmClass');

    cards.forEach(card => {
      card.addEventListener('click', () => {
        cards.forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedClass = card.dataset.class;
        confirmBtn.disabled = false;
      });
    });

    return new Promise((resolve) => {
      confirmBtn.addEventListener('click', () => {
        const nameInput = container.querySelector('#heroName');
        const name = nameInput.value.trim() || '无名勇者';
        resolve({ classId: selectedClass, name });
      });
    });
  }
}
