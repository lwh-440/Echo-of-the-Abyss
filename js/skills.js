// ============================================================
// 深渊回响 - 职业技能树管理器
// 使用魂晶学习和升级技能，低级技能升到一定等级解锁高级技能
// ============================================================

class SkillTreeManager {
  constructor(classId) {
    this.classId = classId;
    this.levels = {}; // { skillId: level }
    this._load();
  }

  // 获取该职业的技能树
  _getTree() {
    const trees = window.CLASS_SKILL_TREES || CLASS_SKILL_TREES;
    return trees[this.classId] || [];
  }

  // 获取技能的当前等级
  getLevel(skillId) {
    return this.levels[skillId] || 0;
  }

  // 获取技能最大等级
  getMaxLevel(skillId) {
    const tree = this._getTree();
    const skill = tree.find(s => s.id === skillId);
    return skill ? skill.maxLevel : 0;
  }

  // 获取升级所需魂晶
  getCost(skillId) {
    const tree = this._getTree();
    const skill = tree.find(s => s.id === skillId);
    if (!skill) return Infinity;
    const lv = this.getLevel(skillId);
    if (lv >= skill.maxLevel) return Infinity;
    return skill.cost;
  }

  // 检查技能是否解锁（T1直接可用，T2/T3需要前置技能达到Lv3）
  isUnlocked(skillId) {
    const tree = this._getTree();
    const skill = tree.find(s => s.id === skillId);
    if (!skill) return false;
    if (skill.tier === 1) return true;

    // T2/T3：检查 requires 指定的前置技能是否达到Lv3
    if (skill.requires) {
      return this.getLevel(skill.requires) >= 3;
    }

    // 向后兼容：无 requires 的T2/T3回退到旧逻辑
    if (skill.tier === 2) {
      return tree.some(s => s.tier === 1 && this.getLevel(s.id) >= 3);
    }
    if (skill.tier === 3) {
      return tree.some(s => s.tier === 2 && this.getLevel(s.id) >= 3);
    }

    return false;
  }

  // 获取所有已学习的主动技能（按槽位1-9排序）
  getActiveSkills() {
    const tree = this._getTree();
    const learned = [];
    for (let i = 0; i < tree.length; i++) {
      const skill = tree[i];
      const lv = this.levels[skill.id] || 0;
      if (lv > 0 && skill.activeEffect) {
        learned.push({
          id: skill.id,
          name: skill.name,
          icon: skill.icon,
          tier: skill.tier,
          level: lv,
          activeEffect: skill.activeEffect,
        });
      }
    }
    // 最多9个，按树顺序排列
    return learned.slice(0, 9);
  }

  // 尝试升级技能（消耗魂晶从TalentManager中扣除）
  upgrade(skillId, talentManager) {
    if (!this.isUnlocked(skillId)) return { success: false, msg: '未解锁' };
    const cost = this.getCost(skillId);
    if (cost === Infinity) return { success: false, msg: '已满级' };

    if (talentManager && talentManager.totalSouls >= cost) {
      talentManager.totalSouls -= cost;
      talentManager.save();
      this.levels[skillId] = (this.levels[skillId] || 0) + 1;
      this._save();
      return { success: true, msg: '升级成功' };
    }
    return { success: false, msg: '魂晶不足' };
  }

  // 重置所有技能（返还魂晶）
  reset(talentManager) {
    let refund = 0;
    const tree = this._getTree();
    for (const [skillId, lv] of Object.entries(this.levels)) {
      const skill = tree.find(s => s.id === skillId);
      if (skill) {
        refund += lv * skill.cost;
      }
    }
    this.levels = {};
    this._save();
    if (talentManager) {
      talentManager.totalSouls += refund;
      talentManager.save();
    }
    return refund;
  }

  // 应用技能效果到英雄
  applyToHero(hero) {
    // 重置技能加成
    hero.skillBonus = {
      attack: 0, defense: 0, hp: 0, critRate: 0, dodgeRate: 0,
      speed: 0, atkSpeed: 0, lifesteal: 0, thorns: 0,
      sweepChance: 0, dmgReduction: 0, killBuff: 0,
      lowHpDefMult: 0, poisonDmg: 0, trapDmg: 0, range: 0,
      critDmg: 0, fireAura: 0, freezeChance: 0,
      lightningChance: 0, chainChance: 0,
      meteorDmg: 0, enemySlow: 0, killHeal: 0,
      shield: 0,
    };

    const tree = this._getTree();
    for (const skill of tree) {
      const lv = this.levels[skill.id] || 0;
      if (lv > 0) {
        skill.apply(hero, lv);
      }
    }

    // 技能护盾直接加到英雄护盾上（带30秒有效时间）
    if (hero.skillBonus.shield > 0) {
      hero.addShield(hero.skillBonus.shield, 30);
    }
  }

  // 保存到localStorage
  _save() {
    try {
      const key = `echo_skill_tree_${this.classId}`;
      localStorage.setItem(key, JSON.stringify(this.levels));
    } catch (e) { /* 忽略 */ }
  }

  // 从localStorage加载
  _load() {
    try {
      const key = `echo_skill_tree_${this.classId}`;
      const raw = localStorage.getItem(key);
      if (raw) {
        this.levels = JSON.parse(raw);
      }
    } catch (e) { /* 忽略 */ }
  }
}

// === 技能树UI ===
class SkillTreeUI {
  // options: { viewOnly: bool } — viewOnly 时只能查看技能等级和效果，不能升级
  static show(container, skillManager, talentManager, onClose, options = {}) {
    const viewOnly = options.viewOnly === true;

    const render = () => {
      const tree = skillManager._getTree();
      const classNames = { warrior: '⚔️ 战士', ranger: '🏹 游侠', mage: '🪄 法师' };
      const className = classNames[skillManager.classId] || '未知';
      const classColors = { warrior: '#dd4444', ranger: '#44dd44', mage: '#4488ff' };
      const classColor = classColors[skillManager.classId] || '#ccc';

      // 按Tier分组
      const tiers = [[], [], []];
      for (const skill of tree) {
        tiers[skill.tier - 1].push(skill);
      }

      container.innerHTML = `
        <div class="skill-tree-overlay">
          <div class="skill-tree-panel">
            <h1 class="skill-tree-title" style="color:${classColor}">${className} 技能树${viewOnly ? '<span style="font-size:14px;color:#888;"> (查看)</span>' : ''}</h1>
            ${viewOnly ? `
              <div class="skill-tree-hint" style="color:#ccaaff;">技能只能在主菜单的技能树中学习升级</div>
            ` : `
              <div class="skill-tree-souls">魂晶: <span id="skillSoulCount">${talentManager.totalSouls}</span> 💎</div>
              <div class="skill-tree-hint">低阶技能升到Lv3解锁高阶技能</div>
            `}
            <div class="skill-tree-content" id="skillTreeContent">
              ${tiers.map((tierSkills, ti) => {
                const tierName = ['初阶技能', '中阶技能', '高阶技能'][ti];
                const tierUnlocked = ti === 0 || tree.some(s => s.tier === ti && skillManager.isUnlocked(s.id));
                return `
                  <div class="skill-tier-section ${tierUnlocked ? '' : 'skill-tier-locked'}">
                    <h3 class="skill-tier-title">
                      ${tierName}
                      ${tierUnlocked ? '' : '<span class="skill-tier-lock-icon">🔒 (需前置技能Lv3)</span>'}
                    </h3>
                    <div class="skill-tier-grid">
                      ${tierSkills.map(s => {
                        const lv = skillManager.getLevel(s.id);
                        const maxLv = s.maxLevel;
                        const cost = skillManager.getCost(s.id);
                        const unlocked = skillManager.isUnlocked(s.id);
                        const canUpgrade = !viewOnly && unlocked && cost <= talentManager.totalSouls && lv < maxLv;
                        return `
                          <div class="skill-node ${lv > 0 ? 'skill-learned' : ''} ${canUpgrade ? 'skill-available' : ''} ${lv >= maxLv ? 'skill-maxed' : ''} ${!unlocked ? 'skill-locked' : ''}"
                               data-id="${s.id}" ${!unlocked ? 'data-locked="1"' : ''}>
                            <div class="skill-node-icon">${s.icon}</div>
                            <div class="skill-node-name">${s.name}</div>
                            <div class="skill-node-desc">${s.desc}</div>
                            <div class="skill-node-level">Lv.${lv}/${maxLv}</div>
                            ${!unlocked ? `<div class="skill-node-unlock-hint">🔒 需要 ${(s.requires && tree.find(ps => ps.id === s.requires) ? tree.find(ps => ps.id === s.requires).name : '前置技能')} Lv.3</div>` :
                              lv >= maxLv ? '<div class="skill-node-maxed-text">已满级</div>' :
                              viewOnly ? '' :
                              `<div class="skill-node-cost">需要 ${cost} 💎</div>`}
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
            <div class="skill-tree-actions">
              <button id="closeSkillTree" class="btn-glow">返回</button>
              ${viewOnly ? '' : '<button id="resetSkillTree" class="btn-danger">重置技能</button>'}
            </div>
          </div>
        </div>
      `;

      // 绑定所有事件
      const bindEvents = () => {
        if (!viewOnly) {
          // 技能节点点击（仅非只读模式）
          container.querySelectorAll('.skill-node').forEach(node => {
            if (node.dataset.locked === '1') return;
            node.addEventListener('click', () => {
              const result = skillManager.upgrade(node.dataset.id, talentManager);
              if (result.success) {
                render();
              }
            });
          });

          // 重置按钮（仅非只读模式）
          container.querySelector('#resetSkillTree').addEventListener('click', () => {
            if (confirm('确定重置所有技能？将返还已消耗的魂晶。')) {
              skillManager.reset(talentManager);
              render();
            }
          });
        }

        // 关闭按钮（始终绑定）
        container.querySelector('#closeSkillTree').addEventListener('click', onClose);
      };

      bindEvents();
    };

    render();
  }
}
