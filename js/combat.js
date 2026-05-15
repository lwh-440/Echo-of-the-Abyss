// ============================================================
// 深渊回响 - 战斗系统
// 包含：自动攻击、伤害计算、技能效果、伤害数字动画
// ============================================================

class CombatSystem {
  constructor() {
    this.damageNumbers = []; // 飘字效果
    this.particles = [];
    this.combatLog = [];
    this.maxLogEntries = 50;
    this.isBossFight = false;
    this.pendingDrops = []; // 待生成的掉落物
    // 屏幕震动
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeIntensity = 0;
    this.shakeDuration = 0;
  }

  // 触发屏幕震动
  addShake(intensity, duration = 0.15) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
  }

  // 获取积累的掉落物并清空
  collectDrops() {
    const drops = [...this.pendingDrops];
    this.pendingDrops = [];
    return drops;
  }

  // 主更新循环
  update(dt, hero, monsters, dungeon) {
    if (!hero.alive) return;

    // 更新技能冷却
    hero.updateSkillCooldowns(dt);

    // 英雄自动攻击
    hero.attackCooldown -= dt;

    // 陨石技能冷却
    if (hero.skillBonus && hero.skillBonus.meteorDmg > 0) {
      hero.meteorCooldown = (hero.meteorCooldown || 0) - dt;
      if (hero.meteorCooldown <= 0) {
        hero.meteorCooldown = 8;
        this.triggerMeteor(hero, monsters);
      }
    }

    // 时光减速：减速周围敌人
    if (hero.skillBonus && hero.skillBonus.enemySlow > 0) {
      for (const m of monsters) {
        if (!m.alive) continue;
        if (dist(hero, m) < 100) {
          if (!m._slowed) m._slowed = true;
        } else {
          if (m._slowed) m._slowed = false;
        }
      }
    }

    // 寻找最近的存活敌人
    const aliveMonsters = monsters.filter(m => m.alive);
    if (aliveMonsters.length === 0) return;

    let nearest = null;
    let nearestDist = Infinity;
    for (const m of aliveMonsters) {
      const d = dist(hero, m);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = m;
      }
    }

    // 攻击范围（含鹰眼加成 + 主动Buff）
    let attackRange = 50;
    const rangeBonus = (hero.skillBonus ? hero.skillBonus.range || 0 : 0) + hero.getActiveSkillBuffValue('range');
    if (rangeBonus > 0) {
      attackRange = Math.floor(attackRange * (1 + rangeBonus));
    }

    if (nearest && nearestDist <= attackRange && hero.attackCooldown <= 0) {
      hero.resetAttackCooldown();
      this.heroAttack(hero, nearest, monsters);
    }

    // 陷阱大师：敌人进入范围时受伤害
    if (hero.skillBonus && hero.skillBonus.trapDmg > 0) {
      for (const m of aliveMonsters) {
        if (dist(hero, m) < attackRange) {
          if (!m._trapTriggered) {
            m._trapTriggered = true;
            const trapDmg = hero.skillBonus.trapDmg;
            m.takeDamage(trapDmg);
            this.addDamageNumber(m.x, m.y - 20, `陷阱`, '#aa8844', 18);
            if (!m.alive) {
              this.onMonsterDeath(m, hero);
            }
          }
        } else {
          m._trapTriggered = false;
        }
      }
    }

    // 火焰光环（祝福+技能烈焰风暴）
    const totalFireAura = hero.bonusFireAura + (hero.skillBonus ? hero.skillBonus.fireAura || 0 : 0);
    if (totalFireAura > 0) {
      for (const m of aliveMonsters) {
        if (dist(hero, m) < 60) {
          const dmg = totalFireAura * dt;
          m.takeDamage(dmg);
          if (!m.alive) {
            this.onMonsterDeath(m, hero);
          }
        }
      }
    }

    // 怪物攻击（含时光减速）
    for (const m of aliveMonsters) {
      // 时光减速对怪物的影响：减速
      const slowFactor = (m._slowed && hero.skillBonus && hero.skillBonus.enemySlow > 0)
        ? (1 - Math.min(0.6, hero.skillBonus.enemySlow)) : 1;
      const adjustedDt = dt * slowFactor;
      const result = m.update(adjustedDt, hero, monsters, dungeon);
      if (result) {
        if (result.type === 'attack') {
          this.monsterAttack(m, hero, result.skill);
        } else if (result.type === 'skill') {
          this.monsterSkill(m, hero, monsters, result.skill);
        }
      }
    }

    // 更新Buff
    hero.updateBuffs(dt);

    // 战吼计时器
    if (hero.killBuffTimer > 0) {
      hero.killBuffTimer -= dt;
      if (hero.killBuffTimer <= 0) hero.killBuffActive = false;
    }

    // 怪物中毒DOT处理
    for (const m of aliveMonsters) {
      if (m._poisonTimer > 0 && m._poisonDmg > 0) {
        m._poisonTimer -= dt;
        const tickDmg = m._poisonDmg * dt;
        m.takeDamage(tickDmg);
        if (!m.alive) {
          this.onMonsterDeath(m, hero);
        }
      }
    }

    // 英雄每秒恢复
    const regen = hero.getRegen();
    if (regen > 0 && hero.hp < hero.getMaxHP()) {
      hero.hp = Math.min(hero.getMaxHP(), hero.hp + regen * dt);
    }

    // 更新粒子
    this.updateParticles(dt);
  }

  // 英雄攻击
  heroAttack(hero, target, allMonsters) {
    const isCrit = chance(hero.getCritRate());
    let baseDmg = calcDamage(hero, target, isCrit);
    const buffAtk = hero.getBuffAttack();
    let totalDmg = Math.max(1, baseDmg + buffAtk);

    // 技能：致命（暴击伤害提升）
    if (isCrit && hero.skillBonus && hero.skillBonus.critDmg > 0) {
      totalDmg = Math.floor(totalDmg * (1 + hero.skillBonus.critDmg));
    }

    // 技能：雷击（额外伤害）
    if (hero.skillBonus && hero.skillBonus.lightningChance > 0 && chance(hero.skillBonus.lightningChance)) {
      const bonus = Math.floor(totalDmg * 0.5);
      totalDmg += bonus;
      this.addDamageNumber(target.x, target.y - 30, `雷击! ${bonus}`, '#ffff44', 22);
    }

    // 冰冻效果（祝福+技能冰霜光环）
    const totalFreeze = hero.bonusFreeze + (hero.skillBonus ? hero.skillBonus.freezeChance || 0 : 0);
    if (totalFreeze > 0 && chance(totalFreeze)) {
      target.frozenTimer = 1.0;
      this.addDamageNumber(target.x, target.y - 20, '冰冻!', '#88ddff', 24);
    }

    const result = target.takeDamage(totalDmg);

    if (isCrit) {
      this.addDamageNumber(target.x, target.y - 10, totalDmg, '#ffdd00', 28);
      this.addDamageNumber(target.x, target.y + 10, '暴击!', '#ff8800', 20);
      this.addShake(4, 0.2);
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 / 12) * i;
        this.addParticle(target.x, target.y, '#ffdd00', 3 + Math.random() * 4, angle);
      }
    } else if (result.dodged) {
      this.addDamageNumber(target.x, target.y - 15, '闪避', '#88ff88', 18);
    } else if (result.blocked) {
      this.addDamageNumber(target.x, target.y - 15, '格挡', '#aaaaaa', 18);
    } else {
      this.addDamageNumber(target.x, target.y - 15, totalDmg, '#ffffff', 22);
      this.addParticle(target.x, target.y, '#ffcc44', 2, Math.random() * Math.PI * 2);
    }

    // 技能：连锁闪电（弹射到附近敌人）
    if (hero.skillBonus && hero.skillBonus.chainChance > 0 && chance(hero.skillBonus.chainChance)) {
      let chainTarget = null;
      let chainDist = 80;
      for (const m of allMonsters) {
        if (m === target || !m.alive) continue;
        const d = dist(target, m);
        if (d < chainDist) {
          chainDist = d;
          chainTarget = m;
        }
      }
      if (chainTarget) {
        const chainDmg = Math.floor(totalDmg * 0.4);
        chainTarget.takeDamage(chainDmg);
        this.addDamageNumber(chainTarget.x, chainTarget.y - 15, `⛓️${chainDmg}`, '#ffdd44', 20);
        this.addParticle(target.x, target.y, '#ffff44', 2, 0);
        if (!chainTarget.alive) {
          this.onMonsterDeath(chainTarget, hero);
        }
      }
    }

    // 技能：横扫（范围伤害）
    if (hero.skillBonus && hero.skillBonus.sweepChance > 0 && chance(hero.skillBonus.sweepChance)) {
      for (const m of allMonsters) {
        if (m === target || !m.alive) continue;
        if (dist(target, m) < 60) {
          const sweepDmg = Math.floor(totalDmg * 0.5);
          m.takeDamage(sweepDmg);
          this.addDamageNumber(m.x, m.y - 10, `${sweepDmg}`, '#ff8844', 18);
          if (!m.alive) {
            this.onMonsterDeath(m, hero);
          }
        }
      }
      this.addDamageNumber(target.x, target.y + 20, '横扫!', '#ff8844', 20);
      this.addShake(3, 0.12);
    }

    // 技能：毒刃（中毒DOT — 记录在monster上由后续update处理）
    if (hero.skillBonus && hero.skillBonus.poisonDmg > 0) {
      const poisonAtk = hero.getTotalAttack();
      target._poisonDmg = Math.max(1, Math.floor(poisonAtk * hero.skillBonus.poisonDmg));
      target._poisonTimer = 3; // 3秒
    }

    // 吸血（祝福+技能血怒）
    if (!result.dodged) {
      const totalLS = hero.bonusLifesteal + hero.talentBonus.lifesteal
        + (hero.skillBonus ? hero.skillBonus.lifesteal || 0 : 0)
        + hero.getActiveSkillBuffValue('lifesteal');
      if (totalLS > 0) {
        const healAmt = Math.floor(totalDmg * totalLS);
        if (healAmt > 0) {
          hero.heal(healAmt);
          this.addDamageNumber(hero.x, hero.y - 20, `+${healAmt}`, '#44ff44', 16);
        }
      }
    }

    // 荆棘
    if (result.thornDmg && result.thornDmg > 0) {
      this.addDamageNumber(target.x, target.y + 10, `${result.thornDmg}`, '#66ff66', 16);
    }

    // 史莱姆分裂
    if (target.id === 'slime' && target.splitCount < 3 && chance(0.1) && target.alive) {
      // 生成小史莱姆
      for (let i = 0; i < 2; i++) {
        const mini = new Monster(MONSTERS[0], hero.floorReached);
        mini.maxHP = Math.floor(target.maxHP * 0.4);
        mini.hp = mini.maxHP;
        mini.size = 0.5;
        mini.splitCount = target.splitCount + 1;
        mini.x = target.x + (i === 0 ? -20 : 20);
        mini.y = target.y;
        allMonsters.push(mini);
      }
      this.addDamageNumber(target.x, target.y - 30, '分裂!', '#44cc44', 20);
    }

    if (!target.alive) {
      this.onMonsterDeath(target, hero);
    }
  }

  // 怪物攻击英雄
  monsterAttack(monster, hero, skill) {
    const dodgeRate = hero.getDodgeRate();
    if (chance(dodgeRate)) {
      this.addDamageNumber(hero.x, hero.y - 20, '闪避', '#88ff88', 18);
      return;
    }

    const isCrit = chance(monster.critRate);
    let rawDmg = calcDamage(monster, hero, isCrit);

    // 幽灵穿体（真实伤害）
    let isTrueDmg = false;
    if (skill && skill.name === '穿体') {
      rawDmg = Math.floor(rawDmg * 1.5);
      isTrueDmg = true;
    }

    // 兽人怒吼（攻击力提升）
    if (skill && skill.name === '怒吼') {
      monster.applyBuffAttack(Math.floor(monster.attack * 0.3), 5);
      this.addDamageNumber(monster.x, monster.y - 30, '怒吼!', '#ff8844', 22);
    }

    // 元素爆裂
    if (skill && skill.name === '元素爆裂') {
      rawDmg = Math.floor(rawDmg * 1.5);
      this.addDamageNumber(monster.x, monster.y - 30, '元素爆裂!', '#ff8844', 24);
      // 范围特效
      for (let i = 0; i < 12; i++) {
        this.addParticle(monster.x, monster.y, '#ff6600', 4, (Math.PI * 2 / 12) * i);
      }
    }

    // 恶魔暗影打击（吸血）
    if (skill && skill.name === '暗影打击') {
      const healAmt = Math.floor(rawDmg * 0.3);
      monster.hp = Math.min(monster.maxHP, monster.hp + healAmt);
      this.addDamageNumber(monster.x, monster.y - 30, `+${healAmt}`, '#cc2244', 16);
    }

    const result = hero.takeDamage(rawDmg);

    if (result.dodged) {
      this.addDamageNumber(hero.x, hero.y - 20, '闪避', '#88ff88', 18);
    } else if (result.blocked) {
      this.addDamageNumber(hero.x, hero.y - 15, `护盾(${Math.floor(result.absorbed)})`, '#88ddff', 18);
    } else {
      const color = isCrit ? '#ff4444' : '#ff8844';
      this.addDamageNumber(hero.x, hero.y - 15, rawDmg, color, isCrit ? 26 : 20);
      if (isCrit) {
        this.addDamageNumber(hero.x, hero.y + 5, '暴击!', '#ff0000', 18);
      }
      // 击中粒子
      for (let i = 0; i < 5; i++) {
        this.addParticle(hero.x, hero.y, '#ff4444', 2, Math.random() * Math.PI * 2);
      }
    }

    if (result.revived) {
      this.addDamageNumber(hero.x, hero.y - 40, '复活!', '#ffdd00', 30);
    }
  }

  // 怪物技能
  monsterSkill(monster, hero, allMonsters, skill) {
    this.addDamageNumber(monster.x, monster.y - 40, skill.name + '!', '#ff00ff', 26);

    if (skill.type === 'summon') {
      // 召唤小怪 - 从 desc 中读取数量数字
      const desc = skill.desc || '';
      const match = desc.match(/(\d+)/);
      const count = match ? parseInt(match[1]) : 2;
      const template = this.getSummonTemplate(monster);
      for (let i = 0; i < count; i++) {
        const minion = new Monster(template, hero.floorReached);
        minion.maxHP = Math.floor(minion.maxHP * 0.5);
        minion.hp = minion.maxHP;
        minion.attack = Math.floor(minion.attack * 0.6);
        minion.x = monster.x + (i % 2 === 0 ? -30 : 30) + (i < 2 ? 0 : (i < 3 ? -15 : 15));
        minion.y = monster.y + (i < 2 ? -30 : 30);
        // 召唤物继承归属房间
        minion.boundRoom = monster.boundRoom;
        allMonsters.push(minion);
      }
      this.addDamageNumber(monster.x, monster.y - 60, `召唤×${count}`, '#ff88ff', 22);
    } else if (skill.type === 'aoe') {
      // 范围攻击
      const range = 80;
      this.addShake(5, 0.25);
      if (dist(monster, hero) < range) {
        const dodgeRate = hero.getDodgeRate();
        if (!chance(dodgeRate)) {
          const dmg = Math.floor(monster.attack * 1.3);
          hero.takeDamage(dmg);
          this.addDamageNumber(hero.x, hero.y - 15, dmg, '#ff00ff', 24);
          // AOE粒子
          for (let i = 0; i < 16; i++) {
            const angle = (Math.PI * 2 / 16) * i;
            this.addParticle(monster.x + Math.cos(angle) * range * 0.5,
                           monster.y + Math.sin(angle) * range * 0.5,
                           '#ff00ff', 3, angle);
          }
        } else {
          this.addDamageNumber(hero.x, hero.y - 20, '闪避', '#88ff88', 18);
        }
      }
    }
  }

  getSummonTemplate(boss) {
    // 根据BOSS类型召唤不同小怪
    if (boss.id === 'boss1') return MONSTERS[1]; // 骷髅
    if (boss.id === 'boss2') return MONSTERS[3]; // 幽灵
    if (boss.id === 'boss3') return MONSTERS[4]; // 元素
    if (boss.id === 'boss4') return MONSTERS[5]; // 恶魔
    if (boss.id === 'boss5') return MONSTERS[5]; // 恶魔
    return MONSTERS[0]; // 史莱姆
  }

  // 怪物死亡 - 掉落物存入pendingDrops
  onMonsterDeath(monster, hero) {
    hero.totalKills++;
    const exp = monster.exp;
    const leveled = hero.addExp(exp);
    this.addDamageNumber(monster.x, monster.y - 40, `+${exp}EXP`, '#88ff88', 18);
    if (leveled) {
      this.addDamageNumber(monster.x - 20, monster.y - 60, '升级!', '#ffdd00', 26);
    }

    // 技能：战吼（击杀后攻击力提升）
    if (hero.skillBonus && hero.skillBonus.killBuff > 0) {
      hero.killBuffActive = true;
      hero.killBuffTimer = 3;
    }

    // 技能：魔力风暴（击杀回复HP）
    if (hero.skillBonus && hero.skillBonus.killHeal > 0) {
      const healAmt = Math.floor(hero.getMaxHP() * hero.skillBonus.killHeal);
      const healed = hero.heal(healAmt);
      if (healed > 0) {
        this.addDamageNumber(hero.x, hero.y - 40, `魔力风暴 +${healed}`, '#cc88ff', 22);
      }
    }

    // 掉落
    let drops;
    if (monster.isBoss) {
      drops = generateBossDrop(monster, hero);
    } else {
      drops = generateMonsterDrop(monster, hero);
    }
    if (drops) {
      for (const drop of drops) {
        this.pendingDrops.push({
          x: monster.x + randInt(-15, 15),
          y: monster.y + randInt(-10, 10),
          drop: drop,
        });
      }
    }
  }

  // 伤害数字
  addDamageNumber(x, y, text, color, size = 20) {
    this.damageNumbers.push({
      x, y, text, color, size,
      life: 0.65,
      maxLife: 0.65,
      vy: -60, // 向上飘
    });
  }

  // 粒子特效
  addParticle(x, y, color, size, angle) {
    const speed = 40 + Math.random() * 60;
    this.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      color, size,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1.0,
    });
  }

  updateParticles(dt) {
    // 更新伤害数字
    for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
      const dn = this.damageNumbers[i];
      dn.y += dn.vy * dt;
      dn.life -= dt;
      if (dn.life <= 0) this.damageNumbers.splice(i, 1);
    }

    // 更新粒子
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 100 * dt; // 重力
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // 更新屏幕震动
    if (this.shakeDuration > 0) {
      this.shakeDuration -= dt;
      const decay = Math.max(0, this.shakeDuration / Math.max(0.15, this.shakeDuration + dt));
      const intensity = this.shakeIntensity * decay;
      this.shakeX = (Math.random() - 0.5) * intensity * 2;
      this.shakeY = (Math.random() - 0.5) * intensity * 2;
      if (this.shakeDuration <= 0) {
        this.shakeX = 0;
        this.shakeY = 0;
        this.shakeIntensity = 0;
      }
    }
  }

  // 陨石技能（法师T3 - 被动自动触发）
  triggerMeteor(hero, allMonsters) {
    if (!hero.skillBonus || !hero.skillBonus.meteorDmg) return;
    const targets = allMonsters.filter(m => m.alive && dist(hero, m) < 100);
    if (targets.length === 0) return;
    const target = randPick(targets);
    const dmg = hero.skillBonus.meteorDmg + hero.getTotalAttack();
    for (const m of allMonsters) {
      if (m.alive && dist(target, m) < 50) {
        m.takeDamage(dmg);
        this.addDamageNumber(m.x, m.y - 20, `☄️${dmg}`, '#ff6600', 22);
        if (!m.alive) {
          this.onMonsterDeath(m, hero);
        }
      }
    }
    // 陨石粒子
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 / 20) * i;
      this.addParticle(target.x, target.y, '#ff6600', 4 + Math.random() * 4, angle);
    }
    this.addDamageNumber(target.x, target.y - 40, '☄️陨石!', '#ff4400', 26);
    this.addShake(6, 0.3);
  }

  // ==========================================
  // 主动技能执行（玩家按数字键触发）
  // ==========================================
  executeActiveSkill(hero, monsters, skillInfo) {
    const eff = skillInfo.activeEffect;
    const lv = skillInfo.level;
    const atk = hero.getTotalAttack();
    const aliveMonsters = monsters.filter(m => m.alive);
    let used = false;

    // 寻找最近敌人
    let nearest = null;
    let nearestDist = Infinity;
    for (const m of aliveMonsters) {
      const d = dist(hero, m);
      if (d < nearestDist) { nearestDist = d; nearest = m; }
    }

    // 计算有效最大范围（含被动范围加成）
    const baseRange = eff.maxRange || Infinity;
    const rangeBonus = (hero.skillBonus ? hero.skillBonus.range || 0 : 0) + hero.getActiveSkillBuffValue('range');
    const effectiveMaxRange = baseRange === Infinity ? Infinity : Math.floor(baseRange * (1 + rangeBonus));

    switch (eff.type) {
      case 'damage': {
        if (!nearest) break;
        if (nearestDist > effectiveMaxRange) {
          this.addDamageNumber(hero.x, hero.y - 30, '目标超出范围', '#ff8844', 16);
          break;
        }
        const dmg = Math.floor(atk * eff.damageMult * lv);
        const isCrit = eff.forceCrit || chance(hero.getCritRate());
        const finalDmg = isCrit ? Math.floor(dmg * (1.5 + (hero.skillBonus && hero.skillBonus.critDmg || 0))) : dmg;
        nearest.takeDamage(finalDmg);
        this.addDamageNumber(nearest.x, nearest.y - 15, finalDmg, isCrit ? '#ffdd00' : '#ff8844', isCrit ? 26 : 22);
        if (isCrit) this.addDamageNumber(nearest.x, nearest.y + 5, '暴击!', '#ff8800', 18);
        // 粒子
        for (let i = 0; i < 6; i++) {
          this.addParticle(nearest.x, nearest.y, '#ff8844', 2 + Math.random() * 3, Math.random() * Math.PI * 2);
        }
        if (eff.stunChance && chance(eff.stunChance)) {
          nearest.frozenTimer = 1.0;
          this.addDamageNumber(nearest.x, nearest.y - 25, '眩晕!', '#ffff44', 20);
        }
        if (eff.poisonDmg) {
          nearest._poisonDmg = Math.max(1, Math.floor(atk * eff.poisonDmg * lv));
          nearest._poisonTimer = eff.poisonDuration || 5;
        }
        if (!nearest.alive) this.onMonsterDeath(nearest, hero);
        used = true;
        break;
      }

      case 'aoe': {
        const radius = eff.radius || 60;
        let hitCount = 0;
        for (const m of aliveMonsters) {
          if (dist(hero, m) <= radius) {
            const dmg = Math.floor(atk * (eff.damageMult || 0.7) * lv);
            m.takeDamage(dmg);
            this.addDamageNumber(m.x, m.y - 15, dmg, '#ff8844', 20);
            if (!m.alive) this.onMonsterDeath(m, hero);
            hitCount++;
          }
        }
        // AoE粒子
        for (let i = 0; i < 16; i++) {
          const angle = (Math.PI * 2 / 16) * i;
          this.addParticle(hero.x + Math.cos(angle) * radius * 0.4, hero.y + Math.sin(angle) * radius * 0.4,
            '#ff6600', 3 + Math.random() * 3, angle);
        }
        if (eff.freezeDuration) {
          for (const m of aliveMonsters) {
            if (dist(hero, m) <= radius) m.frozenTimer = eff.freezeDuration;
          }
        }
        if (eff.slowAmount) {
          for (const m of aliveMonsters) {
            if (dist(hero, m) <= radius) {
              m._skillSlowed = true;
              m._skillSlowAmount = eff.slowAmount;
              m._skillSlowTimer = eff.slowDuration || 4;
            }
          }
        }
        used = true;
        break;
      }

      case 'chain': {
        if (!nearest) break;
        if (nearestDist > effectiveMaxRange) {
          this.addDamageNumber(hero.x, hero.y - 30, '目标超出范围', '#ff8844', 16);
          break;
        }
        const chainCount = eff.chainCount || 3;
        let currentTarget = nearest;
        const hitTargets = new Set();
        for (let i = 0; i < chainCount; i++) {
          if (!currentTarget || hitTargets.has(currentTarget)) break;
          const chainDmg = Math.floor(atk * eff.damageMult * lv * (1 - i * 0.25));
          currentTarget.takeDamage(chainDmg);
          hitTargets.add(currentTarget);
          this.addDamageNumber(currentTarget.x, currentTarget.y - 15, `⛓️${chainDmg}`, '#ffdd44', 20);
          this.addParticle(hero.x, hero.y, '#ffff44', 2, 0);
          if (!currentTarget.alive) this.onMonsterDeath(currentTarget, hero);
          // 找下一个最近且未命中的敌人
          let nextTarget = null;
          let nextDist = 80;
          for (const m of aliveMonsters) {
            if (hitTargets.has(m)) continue;
            const d = dist(currentTarget, m);
            if (d < nextDist) { nextDist = d; nextTarget = m; }
          }
          currentTarget = nextTarget;
        }
        used = true;
        break;
      }

      case 'heal': {
        const healAmt = Math.floor(hero.getMaxHP() * eff.healPct * lv);
        const healed = hero.heal(healAmt);
        this.addDamageNumber(hero.x, hero.y - 25, `+${healed}HP`, '#44ff44', 22);
        for (let i = 0; i < 8; i++) {
          this.addParticle(hero.x, hero.y, '#44ff44', 2, Math.random() * Math.PI * 2);
        }
        used = true;
        break;
      }

      case 'shield': {
        const shieldAmt = Math.floor(eff.shieldValue * lv);
        const shieldDuration = eff.shieldDuration || 10;
        hero.addShield(shieldAmt, shieldDuration);
        this.addDamageNumber(hero.x, hero.y - 25, `+${shieldAmt}护盾`, '#88ddff', 22);
        for (let i = 0; i < 8; i++) {
          this.addParticle(hero.x, hero.y, '#88ddff', 2, Math.random() * Math.PI * 2);
        }
        used = true;
        break;
      }

      case 'buff': {
        const buffValue = (eff.value || 0) * lv;
        const buffDuration = eff.duration || 4;
        hero.activeSkillBuffs.push({
          type: eff.buffType,
          value: buffValue,
          duration: buffDuration,
          elapsed: 0,
        });
        this.addDamageNumber(hero.x, hero.y - 25, `${eff.buffType}↑`, '#aa88ff', 22);
        // 特殊处理不灭buff
        if (eff.buffType === 'undying') {
          hero._undyingTimer = buffDuration;
        }
        used = true;
        break;
      }
    }

    if (used) {
      this.addDamageNumber(hero.x, hero.y - 40, skillInfo.name + '!', '#ffffff', 24);
    }

    return used;
  }

  // 绘制伤害数字和粒子
  draw(ctx, cameraX, cameraY) {
    for (const dn of this.damageNumbers) {
      const progress = 1 - (dn.life / dn.maxLife); // 0→1
      const alpha = Math.max(0, dn.life / dn.maxLife);
      const scale = 1 + progress * 0.3; // 放大动画
      ctx.save();
      ctx.globalAlpha = alpha;
      const drawX = dn.x - cameraX;
      const drawY = dn.y - cameraY;
      ctx.translate(drawX, drawY);
      ctx.scale(scale, scale);
      ctx.font = `bold ${dn.size}px "Courier New"`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText(dn.text, 0, 0);
      ctx.fillStyle = dn.color;
      ctx.fillText(dn.text, 0, 0);
      ctx.restore();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - cameraX, p.y - cameraY, p.size, 0, Math.PI * 2);
      ctx.fill();
      // 发光内圈
      ctx.fillStyle = 'rgba(255,255,255,' + (alpha * 0.5) + ')';
      ctx.beginPath();
      ctx.arc(p.x - cameraX, p.y - cameraY, p.size * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
