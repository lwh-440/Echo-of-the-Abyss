// ============================================================
// 深渊回响 - 祝福系统（每层战斗后三选一）
// ============================================================

class BlessingSystem {
  constructor() {
    this.available = [...BLESSINGS];
  }

  // 选出3个随机祝福（不重复）
  pickThree(floor) {
    // 根据层数，可以roll到更高级的祝福
    const pool = [...this.available];
    const chosen = [];
    const indices = new Set();

    // 挑选最多3个
    const count = Math.min(3, pool.length);
    while (indices.size < count) {
      const idx = randInt(0, pool.length - 1);
      if (!indices.has(idx)) {
        indices.add(idx);
        chosen.push(pool[idx]);
      }
    }

    return chosen;
  }

  // 应用祝福
  applyBlessing(hero, blessing) {
    // 确保不重复应用
    if (hero.blessings.includes(blessing.id)) {
      return false;
    }

    blessing.apply(hero);
    hero.blessings.push(blessing.id);
    return true;
  }
}

// === 祝福选择UI ===
class BlessingUI {
  static show(container, blessings, hero, onChoose) {
    container.innerHTML = `
      <div class="blessing-overlay">
        <div class="blessing-panel">
          <h1 class="blessing-title">选择祝福</h1>
          <p class="blessing-subtitle">深渊赐予你力量...</p>
          <div class="blessing-cards">
            ${blessings.map((b, i) => `
              <div class="blessing-card" data-index="${i}">
                <div class="blessing-icon">${b.icon}</div>
                <h3>${b.name}</h3>
                <p>${b.desc}</p>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    const cards = container.querySelectorAll('.blessing-card');
    cards.forEach(card => {
      card.addEventListener('click', () => {
        const idx = parseInt(card.dataset.index);
        const blessing = blessings[idx];
        const bs = new BlessingSystem();
        bs.applyBlessing(hero, blessing);
        container.innerHTML = '';
        onChoose();
      });
    });
  }
}
