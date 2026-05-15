// ============================================================
// 深渊回响 - 永久天赋树系统
// 使用魂晶解锁，永久提升初始属性/能力
// ============================================================

class TalentManager {
  constructor() {
    // 天赋等级 { id: level }
    this.levels = {};
    this.totalSouls = 0;

    // 从localStorage加载
    this.load();
  }

  // 获取天赋当前等级
  getLevel(talentId) {
    return this.levels[talentId] || 0;
  }

  // 获取天赋最大等级
  getMaxLevel(talentId) {
    const talent = TALENT_TREE.find(t => t.id === talentId);
    return talent ? talent.maxLevel : 1;
  }

  // 获取升级所需魂晶
  getCost(talentId) {
    const talent = TALENT_TREE.find(t => t.id === talentId);
    if (!talent) return Infinity;
    const currentLevel = this.getLevel(talentId);
    if (currentLevel >= talent.maxLevel) return Infinity;
    return talent.cost;
  }

  // 尝试升级天赋
  upgrade(talentId) {
    const cost = this.getCost(talentId);
    if (this.totalSouls >= cost) {
      this.totalSouls -= cost;
      this.levels[talentId] = (this.levels[talentId] || 0) + 1;
      this.save();
      return true;
    }
    return false;
  }

  // 获取已学习的节点总数
  getTotalLearnedNodes() {
    return Object.values(this.levels).reduce((a, b) => a + b, 0);
  }

  // 保存到localStorage
  save() {
    try {
      localStorage.setItem('echo_abyss_talents', JSON.stringify({
        levels: this.levels,
        souls: this.totalSouls,
      }));
    } catch (e) { /* 忽略存储错误 */ }
  }

  // 从localStorage加载
  load() {
    try {
      const data = localStorage.getItem('echo_abyss_talents');
      if (data) {
        const parsed = JSON.parse(data);
        this.levels = parsed.levels || {};
        this.totalSouls = parsed.souls || 0;
      }
    } catch (e) { /* 忽略 */ }
  }

  // 重置所有天赋（返还已消耗的魂晶）
  reset() {
    let refund = 0;
    for (const [talentId, level] of Object.entries(this.levels)) {
      const talent = TALENT_TREE.find(t => t.id === talentId);
      if (talent) {
        refund += level * talent.cost;
      }
    }
    this.levels = {};
    this.totalSouls += refund;
    this.save();
  }

  // 应用天赋到英雄
  applyToHero(hero) {
    hero.applyTalents(this.levels);
  }
}

// === 天赋树UI ===
class TalentUI {
  static show(container, talentManager, onClose) {
    const render = () => {
      const rows = [];
      // 每行3个天赋
      for (let i = 0; i < TALENT_TREE.length; i += 3) {
        const row = TALENT_TREE.slice(i, i + 3);
        rows.push(row);
      }

      container.innerHTML = `
        <div class="talent-overlay">
          <div class="talent-panel">
            <h1 class="talent-title">永久天赋树</h1>
            <div class="talent-souls">魂晶: <span class="soul-count">${talentManager.totalSouls}</span></div>
            <div class="talent-grid">
              ${rows.map(row => `
                <div class="talent-row">
                  ${row.map(t => {
                    const level = talentManager.getLevel(t.id);
                    const maxLv = talentManager.getMaxLevel(t.id);
                    const cost = talentManager.getCost(t.id);
                    const canUpgrade = cost <= talentManager.totalSouls && level < maxLv;
                    return `
                      <div class="talent-node ${level > 0 ? 'learned' : ''} ${canUpgrade ? 'available' : ''} ${level >= maxLv ? 'maxed' : ''}" data-id="${t.id}">
                        <div class="talent-icon">${t.icon}</div>
                        <div class="talent-name">${t.name}</div>
                        <div class="talent-desc">${t.desc}</div>
                        <div class="talent-level">Lv.${level}/${maxLv}</div>
                        ${level < maxLv ? `<div class="talent-cost">需要 ${cost} 魂晶</div>` : '<div class="talent-cost maxed-text">已满级</div>'}
                      </div>
                    `;
                  }).join('')}
                </div>
              `).join('')}
            </div>
            <div class="talent-actions">
              <button id="closeTalents" class="btn-glow">返回</button>
              <button id="resetTalents" class="btn-danger">重置天赋</button>
            </div>
          </div>
        </div>
      `;

      // 点击升级
      container.querySelectorAll('.talent-node').forEach(node => {
        node.addEventListener('click', () => {
          const id = node.dataset.id;
          if (talentManager.upgrade(id)) {
            render(); // 重新渲染
          }
        });
      });

      container.querySelector('#closeTalents').addEventListener('click', onClose);

      container.querySelector('#resetTalents').addEventListener('click', () => {
        if (confirm('确定重置所有天赋？这将返还所有魂晶。')) {
          talentManager.reset();
          render();
        }
      });
    };

    render();
  }
}
