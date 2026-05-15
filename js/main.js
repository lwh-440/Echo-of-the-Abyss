// ============================================================
// 深渊回响 - 主游戏循环与初始化
// 包含：游戏状态管理、输入处理、场景切换
// ============================================================

// === 全局状态 ===
const GameState = {
  MENU: 'menu',
  CHAR_SELECT: 'charSelect',
  PLAYING: 'playing',
  SHOP: 'shop',
  BLESSING: 'blessing',
  INVENTORY: 'inventory',
  STAT_ALLOC: 'statAlloc',
  GAME_OVER: 'gameOver',
  TALENT: 'talent',
  CLEAR: 'clear',
  PAUSED: 'paused',
};

// === 全局变量 ===
let gameState = GameState.MENU;
let hero = null;
let dungeon = null;
let dungeonRenderer = null;
let combat = null;
let blessingSystem = null;
let talentManager = null;
let currentFloor = 1;
let shopPreviousFloor = 0;  // 进入商店楼层前记录的楼层号（用于返回）
let monsters = [];
let roomItems = []; // 地上的物品/掉落
let currentRoom = null;
let bombCallback = null;
let gameLoopId = null;
let skillTreeManager = null; // 技能树管理器
let gameTalentSnapshot = null; // 游戏开始时天赋快照
let gameSkillSnapshot = null;  // 游戏开始时技能快照

// 输入
const keys = {};

// === 初始化 ===
function initGame() {
  const container = document.getElementById('game-container');
  const canvas = document.getElementById('game-canvas');

  talentManager = new TalentManager();
  dungeonRenderer = new DungeonRenderer(canvas);
  combat = new CombatSystem();
  blessingSystem = new BlessingSystem();

  // 暴露bomb回调
  window.bombCallback = (damage) => {
    for (const m of monsters) {
      if (m.alive) {
        m.takeDamage(damage);
        combat.addDamageNumber(m.x, m.y - 15, damage, '#ff6600', 20);
        if (!m.alive) {
          combat.onMonsterDeath(m, hero);
        }
      }
    }
  };

  // 输入监听
  document.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    // ESC 暂停/继续
    if (e.key === 'Escape') {
      if (gameState === GameState.PLAYING) {
        showPauseMenu();
      } else if (gameState === GameState.PAUSED) {
        resumeGame();
      }
    }
    if (e.key === 'i' || e.key === 'I') {
      if (gameState === GameState.PLAYING) {
        toggleInventory();
      }
    }
    if (e.key === 'b' || e.key === 'B') {
      if (gameState === GameState.PLAYING) {
        openStatAllocation();
      }
    }
    if (e.key === 'k' || e.key === 'K') {
      if (gameState === GameState.PLAYING) {
        openSkillTree();
      }
    }
    // 数字键1-9释放主动技能
    if (e.key >= '1' && e.key <= '9') {
      if (gameState === GameState.PLAYING) {
        const slotIndex = parseInt(e.key) - 1;
        useActiveSkillSlot(slotIndex);
      }
    }
  });
  document.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  // 按钮事件（暂停、属性点）
  const pauseBtn = document.getElementById('pause-btn');
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      if (gameState === GameState.PLAYING) showPauseMenu();
    });
  }
  const statBtn = document.getElementById('stat-btn');
  if (statBtn) {
    statBtn.addEventListener('click', () => {
      if (gameState === GameState.PLAYING) openStatAllocation();
    });
  }
  const skillBtn = document.getElementById('skill-btn');
  if (skillBtn) {
    skillBtn.addEventListener('click', () => {
      if (gameState === GameState.PLAYING) openSkillTree();
    });
  }

  // 窗口大小调整
  window.addEventListener('resize', resizeGame);

  // 显示主菜单
  showMainMenu();
}

// === 主菜单 ===
function showMainMenu() {
  gameState = GameState.MENU;
  const container = document.getElementById('ui-overlay');
  const buttons = MainMenu.show(container, talentManager);

  buttons.newGame.addEventListener('click', () => {
    SaveManager.deleteSave();
    showCharSelect();
  });

  if (buttons.continue) {
    buttons.continue.addEventListener('click', () => {
      loadGame();
    });
  }

  buttons.talent.addEventListener('click', () => {
    showTalentTree(() => showMainMenu());
  });

  if (buttons.skills) {
    buttons.skills.addEventListener('click', () => {
      showSkillTreeFromMenu();
    });
  }

  buttons.settings.addEventListener('click', () => {
    showSettings();
  });
}

// === 从主菜单打开技能树（局外养成 - 可选择任意职业升级） ===
function showSkillTreeFromMenu() {
  const container = document.getElementById('ui-overlay');
  showSkillClassSelect();

  function showSkillClassSelect() {
    container.innerHTML = `
      <div class="skill-tree-overlay">
        <div class="skill-tree-panel">
          <h1 class="skill-tree-title">⭐ 技能树 — 选择职业</h1>
          <div class="skill-tree-souls">魂晶: <span style="color:#cc88ff;">${talentManager.totalSouls}</span> 💎</div>
          <p style="color:#888;margin:10px 0 20px 0;font-size:14px;">使用魂晶升级职业技能，永久生效。可随时升级任意职业。</p>
          <div class="skill-class-select">
            <div class="skill-class-card" data-class="warrior" style="border-color:#dd4444;">
              <div class="skill-class-icon">⚔️</div>
              <div class="skill-class-name" style="color:#dd4444;">战士</div>
              <div class="skill-class-desc">高血高防，近战猛将</div>
            </div>
            <div class="skill-class-card" data-class="ranger" style="border-color:#44dd44;">
              <div class="skill-class-icon">🏹</div>
              <div class="skill-class-name" style="color:#44dd44;">游侠</div>
              <div class="skill-class-desc">高暴击高闪避，远程射手</div>
            </div>
            <div class="skill-class-card" data-class="mage" style="border-color:#4488ff;">
              <div class="skill-class-icon">🪄</div>
              <div class="skill-class-name" style="color:#4488ff;">法师</div>
              <div class="skill-class-desc">高魔力范围伤害，身板脆弱</div>
            </div>
          </div>
          <button id="closeSkillClassSelect" class="btn-glow">返回主菜单</button>
        </div>
      </div>
    `;

    container.querySelector('#closeSkillClassSelect').addEventListener('click', showMainMenu);

    container.querySelectorAll('.skill-class-card').forEach(card => {
      card.addEventListener('click', () => {
        const classId = card.dataset.class;
        showSkillTreeForClass(classId);
      });
    });
  }

  function showSkillTreeForClass(classId) {
    const skillMgr = new SkillTreeManager(classId);
    SkillTreeUI.show(container, skillMgr, talentManager, () => {
      // 返回职业选择
      showSkillClassSelect();
    });
  }
}

// === 角色选择 ===
async function showCharSelect() {
  gameState = GameState.CHAR_SELECT;
  const container = document.getElementById('ui-overlay');
  const result = await CharacterCreator.show(container);
  if (result) {
    startNewGame(result.classId, result.name);
  }
}

// === 开始新游戏 ===
function startNewGame(classId, name) {
  hero = new Hero(classId, name);
  talentManager.applyToHero(hero);

  // 初始化技能树管理器
  skillTreeManager = new SkillTreeManager(classId);
  skillTreeManager.applyToHero(hero);

  // 游戏开始时保存天赋树和技能树快照，局内保持不变
  gameTalentSnapshot = JSON.parse(JSON.stringify(talentManager.levels));
  gameSkillSnapshot = JSON.parse(JSON.stringify(skillTreeManager.levels));

  // 初始化怪物系列（第一个大循环）
  currentSeriesId = null;
  previousSeriesId = null;
  if (typeof pickSeriesForBigCycle === 'function') pickSeriesForBigCycle();

  currentFloor = 1;
  startFloor(currentFloor);
}

// 判断楼层类型（新循环逻辑）
// 小循环 = 2战斗 + 1商店 + 1战斗 + 1精英 = 5层
// 大循环 = 3小循环(15层) + 1修整层 = 16层
// 第3小循环的精英替换为boss
function getFloorType(floor) {
  const _BCL = window.BIG_CYCLE_LENGTH || 16;
  const _SCL = window.SMALL_CYCLE_LENGTH || 5;
  const _SPB = window.SMALL_CYCLES_PER_BIG || 3;

  const posInBig = (floor - 1) % _BCL;

  // 修整层（每个大循环最后一层）
  if (posInBig === _BCL - 1) return 'rest';

  const smallCycleIdx = Math.floor(posInBig / _SCL); // 0, 1, 2
  const posInSmall = posInBig % _SCL;                 // 0-4

  if (posInSmall === 2) return 'shop';   // 第3层：商店
  if (posInSmall === 4) {
    // 第5层：第3小循环为boss，前2个为精英
    return smallCycleIdx === _SPB - 1 ? 'boss' : 'elite';
  }
  return 'combat'; // posInSmall 0,1,3
}
window.getFloorType = getFloorType;

// === 开始一层 ===
function startFloor(floor) {
  const floorType = getFloorType(floor);

  // 商店楼层：直接进入独立商店
  if (floorType === 'shop') {
    startShopFloor(floor);
    return;
  }

  // 修整层：必定回血房+宝箱房+商店（奖励更好）
  if (floorType === 'rest') {
    startRestFloor(floor);
    return;
  }

  const isBossFloor = floorType === 'boss';
  const isEliteFloor = floorType === 'elite';
  const isCombatFloor = floorType === 'combat';

  dungeon = new DungeonGenerator();
  const result = dungeon.generate(floor, isBossFloor, isCombatFloor, isEliteFloor, floorType);

  // 定位英雄
  hero.x = result.startX;
  hero.y = result.startY;
  hero.floorReached = floor;

  // 生成怪物
  monsters = [];
  roomItems = [];
  combat.damageNumbers = [];
  combat.particles = [];
  combat.pendingDrops = [];

  for (const room of result.rooms) {
    if (room.type === _ROOMTYPE.COMBAT) {
      const spawnCount = isBossFloor ? 2 : randInt(2, 4 + Math.floor(floor / 3));
      const positions = dungeon.getMonsterSpawnPositions(room);
      const newMonsters = generateMonstersForFloor(floor, spawnCount, monsters);
      for (let i = 0; i < newMonsters.length && i < positions.length; i++) {
        newMonsters[i].x = positions[i].x;
        newMonsters[i].y = positions[i].y;
        newMonsters[i].boundRoom = room;
      }
      monsters.push(...newMonsters);
    } else if (room.type === _ROOMTYPE.ELITE) {
      const spawnCount = randInt(3, 5 + Math.floor(floor / 4));
      const positions = dungeon.getMonsterSpawnPositions(room);
      const newMonsters = generateEliteMonstersForFloor(floor, spawnCount, monsters);
      for (let i = 0; i < newMonsters.length && i < positions.length; i++) {
        newMonsters[i].x = positions[i].x;
        newMonsters[i].y = positions[i].y;
        newMonsters[i].boundRoom = room;
      }
      monsters.push(...newMonsters);
    } else if (room.type === _ROOMTYPE.BOSS) {
      const bossTemplate = getBossForFloor(floor);
      const boss = new BossMonster(bossTemplate, floor);
      const centerX = (room.x + Math.floor(room.w / 2)) * _TS + _TS / 2;
      const centerY = (room.y + Math.floor(room.h / 2)) * _TS + _TS / 2;
      boss.x = centerX;
      boss.y = centerY;
      boss.boundRoom = room;
      monsters.push(boss);
    }
  }

  currentRoom = result.rooms[0];
  gameState = GameState.PLAYING;

  // 显示游戏UI
  document.getElementById('hud').style.display = 'block';
  document.getElementById('bottom-panel').style.display = 'block';
  document.getElementById('ui-overlay').innerHTML = '';
  updateSkillHotbar();

  // 自动保存
  SaveManager.save(hero, floor, dungeon, combat, blessingSystem);

  // 取消之前的游戏循环（如有），重新开始
  if (gameLoopId) {
    cancelAnimationFrame(gameLoopId);
    gameLoopId = null;
  }
  lastFrameTime = performance.now();
  gameLoop(lastFrameTime);
}

// === 开始商店楼层 ===
function startShopFloor(floor) {
  shopPreviousFloor = floor; // 标记当前为商店楼层
  const result = DungeonGenerator.generateShopFloor();
  dungeon = result.generator;

  hero.x = result.startX;
  hero.y = result.startY;
  hero.floorReached = floor;

  monsters = [];
  roomItems = [];
  combat.damageNumbers = [];
  combat.particles = [];
  combat.pendingDrops = [];

  currentRoom = result.rooms[0];
  currentRoom.visited = true;
  // 商店在 rooms[1]
  const shopRoom = result.rooms[1];
  const shopItems = generateShopItems(floor, hero);
  shopRoom.shopItems = shopItems;

  gameState = GameState.PLAYING;

  document.getElementById('hud').style.display = 'block';
  document.getElementById('bottom-panel').style.display = 'block';
  document.getElementById('ui-overlay').innerHTML = '';

  updateSkillHotbar();
  SaveManager.save(hero, floor, dungeon, combat, blessingSystem);

  if (gameLoopId) {
    cancelAnimationFrame(gameLoopId);
    gameLoopId = null;
  }
  lastFrameTime = performance.now();
  gameLoop(lastFrameTime);
  // 不再自动弹出商店——玩家需自行走到商店房间
}

// === 开始修整层 ===
function startRestFloor(floor) {
  const result = DungeonGenerator.generateRestFloor(floor);
  dungeon = result.generator;

  hero.x = result.startX;
  hero.y = result.startY;
  hero.floorReached = floor;

  monsters = [];
  roomItems = [];
  combat.damageNumbers = [];
  combat.particles = [];
  combat.pendingDrops = [];

  currentRoom = result.rooms[0];
  currentRoom.visited = true;

  // 商店在 rooms[3]，喷泉在 rooms[1]，宝箱在 rooms[2]
  const shopRoom = result.rooms[3];
  const shopItems = generateRestShopItems(floor, hero);
  shopRoom.shopItems = shopItems;

  // 在宝箱房中预置豪华宝箱掉落
  for (const room of result.rooms) {
    if (room.type === _ROOMTYPE.TREASURE) {
      room._restChest = true; // 标记为修整层豪华宝箱
    }
  }

  gameState = GameState.PLAYING;

  document.getElementById('hud').style.display = 'block';
  document.getElementById('bottom-panel').style.display = 'block';
  document.getElementById('ui-overlay').innerHTML = '';

  updateSkillHotbar();
  SaveManager.save(hero, floor, dungeon, combat, blessingSystem);

  if (gameLoopId) {
    cancelAnimationFrame(gameLoopId);
    gameLoopId = null;
  }
  lastFrameTime = performance.now();
  gameLoop(lastFrameTime);

  // 商店通过走进商店房间触发，不自动弹出
}

// === 游戏循环 ===
let lastFrameTime = 0;

function gameLoop(timestamp) {
  if (gameState === GameState.PLAYING) {
    const dt = Math.min(0.05, (timestamp - lastFrameTime) / 1000);
    lastFrameTime = timestamp;
    update(dt);
    render();
  } else if (gameState === GameState.PAUSED) {
    lastFrameTime = timestamp; // 防止恢复时时间跳跃
    render();
  }

  gameLoopId = requestAnimationFrame(gameLoop);
}

// === 更新逻辑 ===
let stairsCooldown = 0; // 楼梯防重复触发

function update(dt) {
  if (!hero.alive) {
    gameOver();
    return;
  }

  // 移动
  let dx = 0, dy = 0;
  if (keys['w'] || keys['arrowup']) dy = -1;
  if (keys['s'] || keys['arrowdown']) dy = 1;
  if (keys['a'] || keys['arrowleft']) dx = -1;
  if (keys['d'] || keys['arrowright']) dx = 1;

  // 对角线归一化
  if (dx !== 0 && dy !== 0) {
    dx *= 0.707;
    dy *= 0.707;
  }

  if ((dx !== 0 || dy !== 0) && hero.frozenTimer <= 0) {
    const speed = hero.getSpeed();
    const newX = hero.x + dx * speed * dt;
    const newY = hero.y + dy * speed * dt;

    // 碰撞检测（分轴）
    let canMoveX = dx !== 0 && dungeon && canWalk(newX, hero.y);
    let canMoveY = dy !== 0 && dungeon && canWalk(hero.x, newY);

    // 房间封锁：未清理的战斗/精英/BOSS房间禁止离开
    if (currentRoom && dungeon &&
        (currentRoom.type === _ROOMTYPE.COMBAT || currentRoom.type === _ROOMTYPE.ELITE || currentRoom.type === _ROOMTYPE.BOSS) &&
        !currentRoom.cleared) {
      const roomAfterX = canMoveX ? dungeon.getRoomAtPos(newX, hero.y) : currentRoom;
      const roomAfterY = canMoveY ? dungeon.getRoomAtPos(hero.x, newY) : currentRoom;
      if (roomAfterX !== currentRoom) canMoveX = false;
      if (roomAfterY !== currentRoom) canMoveY = false;
    }

    if (canMoveX) hero.x = newX;
    if (canMoveY) hero.y = newY;
  }

  // 减少楼梯冷却
  if (stairsCooldown > 0) stairsCooldown -= dt;

  // 更新房间（检测房间切换）
  if (dungeon) {
    const room = dungeon.getRoomAtPos(hero.x, hero.y);
    if (room && room !== currentRoom) {
      // 离开旧房间时标记
      if (currentRoom && currentRoom.hasShop) {
        currentRoom.shopOpenedThisVisit = false; // 离开商店后重置，下次进入可重新打开
      }
      currentRoom = room;
      // 进入商店房间时自动打开商店
      if (room.hasShop && room.shopItems && room.shopItems.length > 0 && !room.shopOpenedThisVisit) {
        room.shopOpenedThisVisit = true;
        setTimeout(() => {
          if (gameState === GameState.PLAYING && currentRoom === room) {
            openShop(room.shopItems);
          }
        }, 50);
      }
    }
  }

  // 战斗更新
  if (combat) combat.update(dt, hero, monsters, dungeon);

  // 收集战斗系统产生的掉落物
  if (combat) {
    const pendingDrops = combat.collectDrops();
    for (const pd of pendingDrops) {
      roomItems.push({
        x: pd.x,
        y: pd.y,
        drop: pd.drop,
        alive: true,
        life: 15,
      });
    }
  }

  // 检查所有怪物是否死亡（战斗/精英房间清除）
  if (currentRoom && (currentRoom.type === _ROOMTYPE.COMBAT || currentRoom.type === _ROOMTYPE.ELITE) && !currentRoom.cleared && dungeon) {
    const aliveInRoom = monsters.filter(m => m.alive && dungeon.getRoomAtPos(m.x, m.y) === currentRoom);
    if (aliveInRoom.length === 0 && (monsters.some(m => !m.alive) || monsters.length === 0)) {
      currentRoom.cleared = true;
      combat.damageNumbers = [];
      combat.particles = [];
      // 房间清空后刷新楼梯
      if (dungeon.placeStairsInRoom(currentRoom)) {
        combat.addDamageNumber(hero.x, hero.y - 40, '楼梯已出现!', '#44ff44', 22);
      }
      SaveManager.save(hero, currentFloor, dungeon, combat, blessingSystem);
    }
  }

  // BOSS房
  if (currentRoom && currentRoom.type === _ROOMTYPE.BOSS && dungeon) {
    const aliveInRoom = monsters.filter(m => m.alive && dungeon.getRoomAtPos(m.x, m.y) === currentRoom);
    if (aliveInRoom.length === 0 && currentRoom.cleared === false) {
      currentRoom.cleared = true;
      combat.addDamageNumber(hero.x, hero.y - 40, '👹 BOSS已击败!', '#ffdd00', 28);
      // 房间清空后刷新楼梯
      if (dungeon.placeStairsInRoom(currentRoom)) {
        combat.addDamageNumber(hero.x, hero.y - 60, '楼梯已出现!', '#44ff44', 22);
      }
      SaveManager.save(hero, currentFloor, dungeon, combat, blessingSystem);
    }
  }

  // 检测是否在楼梯上 && 房间已清理 && 冷却结束
  if (currentRoom && currentRoom.cleared && dungeon && dungeon.isOnStairs(hero.x, hero.y) && stairsCooldown <= 0) {
    goToNextFloor();
  }

  // 检测喷泉
  if (currentRoom && currentRoom.type === _ROOMTYPE.FOUNTAIN && !currentRoom.fountainUsed && dungeon) {
    if (dungeon.isOnFountain(hero.x, hero.y)) {
      const healed = hero.heal(Math.floor(hero.getMaxHP() * 0.1));
      currentRoom.fountainUsed = true;
      combat.addDamageNumber(hero.x, hero.y - 30, `恢复 ${healed} HP (10%)`, '#44ff44', 24);
    }
  }

  // 检测宝箱
  if (currentRoom && currentRoom.type === _ROOMTYPE.TREASURE && !currentRoom.chestLooted) {
    const cx = (currentRoom.x + Math.floor(currentRoom.w / 2)) * _TS + _TS / 2;
    const cy = (currentRoom.y + Math.floor(currentRoom.h / 2)) * _TS + _TS / 2;
    if (dist(hero, { x: cx, y: cy }) < 40) {
      currentRoom.chestLooted = true;
      const loot = currentRoom._restChest
        ? generateRestChestLoot(currentFloor)   // 修整层豪华宝箱
        : generateChestLoot(currentFloor);
      for (const drop of loot) {
        roomItems.push({
          x: cx + randInt(-10, 10),
          y: cy + randInt(-5, 15),
          drop: drop,
          alive: true,
          life: 15,
        });
      }
      combat.addDamageNumber(cx, cy - 30, currentRoom._restChest ? '🎁 豪华宝箱!' : '🎁 宝箱!', '#ffdd00', 26);
    }
  }

  // 收集地上的物品
  collectItems(dt);

  // 更新技能快捷栏（实时冷却显示）
  updateSkillHotbar();
}

// 碰撞检测辅助
function canWalk(newX, newY) {
  const r = 10;
  const corners = [
    { x: newX - r, y: newY - r },
    { x: newX + r, y: newY - r },
    { x: newX - r, y: newY + r },
    { x: newX + r, y: newY + r },
  ];
  for (const c of corners) {
    const mx = Math.floor(c.x / _TS);
    const my = Math.floor(c.y / _TS);
    if (!dungeon.isWalkable(mx, my)) return false;
  }
  return true;
}

// === 生成掉落物 ===
function spawnDrops(drops, x, y) {
  let delayY = y;
  for (const drop of drops) {
    roomItems.push({
      x: x + randInt(-15, 15),
      y: delayY,
      drop: drop,
      alive: true,
      life: 10, // 10秒后消失
    });
    delayY += 15;
  }
}

// === 收集物品 ===
function collectItems(dt) {
  for (let i = roomItems.length - 1; i >= 0; i--) {
    const ri = roomItems[i];
    if (!ri.alive) continue;
    ri.life -= dt;
    if (ri.life <= 0) {
      ri.alive = false;
      continue;
    }
    if (dist(hero, ri) < 30) {
      // 拾取
      const drop = ri.drop;
      ri.alive = false;

      if (drop.type === 'gold') {
        hero.gold += drop.amount;
        combat.addDamageNumber(ri.x, ri.y - 20, `+${drop.amount}💰`, '#ffdd00', 18);
      } else if (drop.type === 'souls') {
        hero.souls += drop.amount;
        combat.addDamageNumber(ri.x, ri.y - 20, `+${drop.amount}💎`, '#cc88ff', 18);
      } else if (drop.type === 'equipment') {
        const canEquip = !drop.item.classRequirement || drop.item.classRequirement === hero.classId;
        if (hero.inventory.length < hero.maxInventorySize) {
          hero.inventory.push(drop.item);
          const label = canEquip ? drop.item.name : `${drop.item.name}(不可用)`;
          combat.addDamageNumber(ri.x, ri.y - 20, label, canEquip ? '#5599ff' : '#ff6644', 16);
        } else {
          combat.addDamageNumber(ri.x, ri.y - 20, '背包已满!', '#ff4444', 18);
        }
      } else if (drop.type === 'item') {
        if (hero.inventory.length < hero.maxInventorySize) {
          hero.inventory.push(drop.item);
          combat.addDamageNumber(ri.x, ri.y - 20, `+${drop.item.name}`, '#44dd44', 16);
        } else {
          combat.addDamageNumber(ri.x, ri.y - 20, '背包已满!', '#ff4444', 18);
        }
      }
      HUD.update(hero, currentFloor, currentRoom);
    }
  }

  // 清理
  roomItems = roomItems.filter(ri => ri.alive);
}

// === 前往下一层 ===
function goToNextFloor() {
  stairsCooldown = 1.5; // 防止重复触发

  // 离开商店楼层时清除标记
  if (getFloorType(currentFloor) === 'shop') {
    shopPreviousFloor = 0;
  }

  currentFloor++;

  // 商店或修整层不显示祝福选择
  const nextType = getFloorType(currentFloor);
  if (nextType === 'shop' || nextType === 'rest') {
    startFloor(currentFloor);
    return;
  }

  // 祝福选择
  if (blessingSystem) {
    const blessings = blessingSystem.pickThree(currentFloor);
    showBlessing(blessings);
  } else {
    startFloor(currentFloor);
  }
}

// === 显示祝福 ===
function showBlessing(blessings) {
  gameState = GameState.BLESSING;
  const container = document.getElementById('ui-overlay');
  BlessingUI.show(container, blessings, hero, () => {
    startFloor(currentFloor);
  });
}

// === 打开商店 ===
function openShop(shopItems) {
  gameState = GameState.SHOP;
  const container = document.getElementById('ui-overlay');
  ShopUI.show(container, shopItems, hero, () => {
    gameState = GameState.PLAYING;
    container.innerHTML = '';
  });
}

// === 切换背包 ===
function toggleInventory() {
  if (gameState === GameState.INVENTORY) {
    gameState = GameState.PLAYING;
    document.getElementById('ui-overlay').innerHTML = '';
  } else if (gameState === GameState.PLAYING) {
    gameState = GameState.INVENTORY;
    const container = document.getElementById('ui-overlay');
    InventoryUI.show(container, hero, () => {
      gameState = GameState.PLAYING;
      container.innerHTML = '';
    });
  }
}

// === 打开属性分配 ===
function openStatAllocation() {
  if (hero.statPoints <= 0) return;
  gameState = GameState.STAT_ALLOC;
  const container = document.getElementById('ui-overlay');
  StatAllocationUI.show(container, hero, () => {
    gameState = GameState.PLAYING;
    container.innerHTML = '';
  });
}

// === 使用主动技能（通过数字键槽位） ===
function useActiveSkillSlot(slotIndex) {
  if (!skillTreeManager || !hero || !combat) return;
  const activeSkills = skillTreeManager.getActiveSkills();
  if (slotIndex >= activeSkills.length) return;

  const skillInfo = activeSkills[slotIndex];
  const eff = skillInfo.activeEffect;
  const cd = eff.cooldown;

  // 检查冷却
  if (!hero.useActiveSkill(skillInfo.id, cd)) {
    // 冷却中，飘字提示
    const remaining = hero.getSkillCooldown(skillInfo.id);
    combat.addDamageNumber(hero.x, hero.y - 30, `冷却中 ${remaining.toFixed(1)}s`, '#888', 14);
    return;
  }

  // 执行技能
  const used = combat.executeActiveSkill(hero, monsters, skillInfo);
  if (used) {
    // 更新技能栏
    updateSkillHotbar();
  } else {
    // 技能未实际使用（如目标超出范围），重置冷却
    hero.skillCooldowns[skillInfo.id] = 0;
  }
}

// === 更新技能快捷栏 ===
function updateSkillHotbar() {
  if (!skillTreeManager || !hero) return;
  const container = document.getElementById('skill-hotbar-items');
  if (!container) return;

  const activeSkills = skillTreeManager.getActiveSkills();
  let html = '';
  for (let i = 0; i < 9; i++) {
    const skill = activeSkills[i];
    if (skill) {
      const cd = hero.getSkillCooldown(skill.id);
      const onCooldown = cd > 0;
      const cdPct = cd > 0 ? (cd / skill.activeEffect.cooldown) * 100 : 0;
      html += `<div class="skill-slot ${onCooldown ? 'skill-on-cd' : ''}" data-idx="${i}" title="${skill.name} Lv.${skill.level} [${i + 1}]
${skill.activeEffect.desc || ''}
冷却: ${skill.activeEffect.cooldown}s
${onCooldown ? `剩余: ${cd.toFixed(1)}s` : '就绪'}" style="${onCooldown ? `--cd-pct:${cdPct}%` : ''}">`;
      html += `<span class="skill-slot-key">${i + 1}</span>`;
      html += `<span class="skill-slot-icon">${skill.icon}</span>`;
      if (onCooldown) {
        html += `<span class="skill-slot-cd">${cd.toFixed(1)}s</span>`;
        html += `<div class="skill-slot-cd-overlay" style="height:${cdPct}%"></div>`;
      }
      html += `</div>`;
    } else {
      html += `<div class="skill-slot skill-slot-empty">
        <span class="skill-slot-key">${i + 1}</span>
      </div>`;
    }
  }
  container.innerHTML = html;

  // 点击事件
  container.querySelectorAll('.skill-slot:not(.skill-slot-empty)').forEach(slot => {
    slot.addEventListener('click', () => {
      const idx = parseInt(slot.dataset.idx);
      useActiveSkillSlot(idx);
    });
  });
}

// === 查看技能树（局内只读，不可升级） ===
function openSkillTree() {
  if (!skillTreeManager) return;
  gameState = GameState.TALENT; // 复用天赋状态
  const container = document.getElementById('ui-overlay');
  SkillTreeUI.show(container, skillTreeManager, talentManager, () => {
    gameState = GameState.PLAYING;
    container.innerHTML = '';
  }, { viewOnly: true });
}

// === 游戏结束 ===
function gameOver() {
  gameState = GameState.GAME_OVER;
  document.getElementById('hud').style.display = 'none';
  document.getElementById('bottom-panel').style.display = 'none';
  const container = document.getElementById('ui-overlay');
  const buttons = GameOverUI.show(container, hero, currentFloor, talentManager);

  SaveManager.deleteSave();

  buttons.menu.addEventListener('click', () => {
    if (gameLoopId) {
      cancelAnimationFrame(gameLoopId);
      gameLoopId = null;
    }
    container.innerHTML = '';
    showMainMenu();
  });

  buttons.talent.addEventListener('click', () => {
    showTalentTree(() => {
      container.innerHTML = '';
      showMainMenu();
    });
  });
}

// === 天赋树 ===
function showTalentTree(onClose) {
  const container = document.getElementById('ui-overlay');
  TalentUI.show(container, talentManager, () => {
    container.innerHTML = '';
    if (onClose) onClose();
  });
}

// === 设置 ===
function showSettings() {
  const container = document.getElementById('ui-overlay');
  container.innerHTML = `
    <div class="settings-overlay">
      <div class="settings-panel">
        <h1>⚙️ 设置</h1>
        <div class="setting-row">
          <span>音效</span>
          <input type="range" id="volumeSlider" min="0" max="100" value="${localStorage.getItem('echo_volume') || 50}">
        </div>
        <div class="setting-row">
          <span>显示帧率</span>
          <label class="toggle">
            <input type="checkbox" id="fpsToggle" ${localStorage.getItem('echo_fps') === 'true' ? 'checked' : ''}>
            <span class="toggle-slider"></span>
          </label>
        </div>
        <div class="setting-row">
          <span>重置所有数据</span>
          <button id="resetAllData" class="btn-danger" style="padding:4px 12px;font-size:14px;">重置</button>
        </div>
        <button id="closeSettings" class="btn-glow">返回</button>
      </div>
    </div>
  `;
  container.querySelector('#volumeSlider').addEventListener('input', (e) => {
    localStorage.setItem('echo_volume', e.target.value);
  });
  container.querySelector('#fpsToggle').addEventListener('change', (e) => {
    localStorage.setItem('echo_fps', e.target.checked);
  });
  container.querySelector('#resetAllData').addEventListener('click', () => {
    if (confirm('确定重置所有数据？这将清除存档、天赋和设置！')) {
      localStorage.clear();
      talentManager = new TalentManager();
      container.innerHTML = '';
      showMainMenu();
    }
  });
  container.querySelector('#closeSettings').addEventListener('click', () => {
    container.innerHTML = '';
    showMainMenu();
  });
}

// === 暂停菜单 ===
function showPauseMenu() {
  gameState = GameState.PAUSED;
  const container = document.getElementById('ui-overlay');
  container.innerHTML = `
    <div class="pause-overlay">
      <div class="pause-panel">
        <h2>⏸️ 游戏暂停</h2>
        <p class="pause-floor-info">${hero.name} Lv.${hero.level} · 第 ${currentFloor} 层</p>
        <div class="pause-buttons">
          <button id="resumeBtn" class="btn-glow">▶ 继续游戏</button>
          <button id="skillTreePauseBtn" class="btn-glow">⭐ 技能树</button>
          <button id="saveQuitBtn" class="btn-glow">💾 保存并退出</button>
          <button id="quitNoSaveBtn" class="btn-glow">🚪 放弃并返回主菜单</button>
        </div>
        <p class="pause-hint">按 ESC 继续游戏</p>
      </div>
    </div>
  `;

  container.querySelector('#resumeBtn').addEventListener('click', resumeGame);

  container.querySelector('#skillTreePauseBtn').addEventListener('click', () => {
    if (!skillTreeManager) return;
    const overlay = document.getElementById('ui-overlay');
    SkillTreeUI.show(overlay, skillTreeManager, talentManager, () => {
      showPauseMenu(); // 返回暂停菜单
    }, { viewOnly: true });
  });

  container.querySelector('#saveQuitBtn').addEventListener('click', () => {
    SaveManager.save(hero, currentFloor, dungeon, combat, blessingSystem);
    container.innerHTML = '';
    document.getElementById('hud').style.display = 'none';
    document.getElementById('bottom-panel').style.display = 'none';
    gameState = GameState.MENU;
    showMainMenu();
  });

  container.querySelector('#quitNoSaveBtn').addEventListener('click', () => {
    if (confirm('确定放弃当前进度？将结算魂晶奖励。')) {
      // 结算魂晶奖励（按实际获取）
      const soulsEarned = hero.souls;
      talentManager.totalSouls += soulsEarned;
      talentManager.save();
      alert(`获得魂晶：${soulsEarned} 💎\n到达第 ${currentFloor} 层，击杀 ${hero.totalKills} 个敌人。`);

      SaveManager.deleteSave();
      container.innerHTML = '';
      document.getElementById('hud').style.display = 'none';
      document.getElementById('bottom-panel').style.display = 'none';
      gameState = GameState.MENU;
      showMainMenu();
    }
  });
}

function resumeGame() {
  gameState = GameState.PLAYING;
  const container = document.getElementById('ui-overlay');
  container.innerHTML = '';
}

// === 加载存档 ===
function loadGame() {
  const data = SaveManager.load();
  if (!data) {
    showMainMenu();
    return;
  }

  // 先恢复天赋
  if (data.savedTalents) {
    talentManager.levels = data.savedTalents;
    talentManager.save();
  }
  // 恢复游戏快照
  gameTalentSnapshot = data.savedTalents ? JSON.parse(JSON.stringify(data.savedTalents)) : {};
  gameSkillSnapshot = data.savedSkills ? JSON.parse(JSON.stringify(data.savedSkills)) : {};
  // 恢复怪物系列状态
  if (data.currentSeriesId) {
    currentSeriesId = data.currentSeriesId;
    previousSeriesId = data.previousSeriesId || null;
  }
  hero = SaveManager.restoreHero(data.hero, talentManager);
  // 恢复技能树
  if (data.savedSkills && data.skillTreeClassId) {
    skillTreeManager = new SkillTreeManager(data.skillTreeClassId);
    skillTreeManager.levels = data.savedSkills;
    skillTreeManager._save();
    skillTreeManager.applyToHero(hero);
  } else if (hero) {
    // 没有存档技能树但仍需初始化
    skillTreeManager = new SkillTreeManager(hero.classId);
    skillTreeManager.applyToHero(hero);
  }
  currentFloor = data.floor;
  shopPreviousFloor = data.shopPreviousFloor || 0;

  // v2完整存档：恢复地牢、怪物、物品
  if (data.version >= 2 && data.dungeon) {
    // 恢复地牢
    dungeon = SaveManager.restoreDungeon(data.dungeon);
    if (dungeon) {
      // 恢复英雄位置
      hero.x = data.heroX || 0;
      hero.y = data.heroY || 0;
      hero.floorReached = data.floor;

      // 恢复怪物
      monsters = SaveManager.restoreMonsters(data.monsters, data.floor, dungeon);

      // 恢复地面物品
      roomItems = SaveManager.restoreRoomItems(data.roomItems);

      // 恢复当前房间
      if (data.currentRoomIdx >= 0 && data.currentRoomIdx < dungeon.rooms.length) {
        currentRoom = dungeon.rooms[data.currentRoomIdx];
      } else {
        currentRoom = dungeon.getRoomAtPos(hero.x, hero.y) || dungeon.rooms[0];
      }

      // 清理战斗系统
      combat.damageNumbers = [];
      combat.particles = [];
      combat.pendingDrops = [];

      gameState = GameState.PLAYING;

      document.getElementById('hud').style.display = 'block';
      document.getElementById('bottom-panel').style.display = 'block';
      updateSkillHotbar();
      document.getElementById('ui-overlay').innerHTML = '';

      if (gameLoopId) {
        cancelAnimationFrame(gameLoopId);
        gameLoopId = null;
      }
      lastFrameTime = performance.now();
      gameLoop(lastFrameTime);
      return;
    }
  }

  // 降级：重新生成楼层
  startFloor(currentFloor);
}

// === 渲染 ===
function render() {
  if (!dungeon || !hero) return;

  // 摄像机跟随
  dungeonRenderer.follow(hero, dungeon.mapWidth, dungeon.mapHeight, combat);

  // 绘制地牢
  dungeonRenderer.draw(dungeon.mapData, hero, monsters, roomItems, combat, currentFloor);

  // 更新HUD
  HUD.update(hero, currentFloor, currentRoom);

  // 帧率
  if (localStorage.getItem('echo_fps') === 'true') {
    const ctx = dungeonRenderer.ctx;
    ctx.fillStyle = '#0f0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    const fps = Math.round(1 / Math.max(0.001, (performance.now() - lastFrameTime) / 1000));
    ctx.fillText(`FPS: ${fps}`, 5, 15);
  }
}

// === 自适应大小 ===
function resizeGame() {
  const container = document.getElementById('game-container');
  const canvas = document.getElementById('game-canvas');
  if (!container || !canvas) return;

  const maxW = window.innerWidth;
  const maxH = window.innerHeight;

  // 保持比例
  const scale = Math.min(maxW / GAME_WIDTH, maxH / GAME_HEIGHT);

  container.style.width = Math.floor(GAME_WIDTH * scale) + 'px';
  container.style.height = Math.floor(GAME_HEIGHT * scale) + 'px';
  canvas.style.width = Math.floor(PLAY_WIDTH * scale) + 'px';
  canvas.style.height = Math.floor(PLAY_HEIGHT * scale) + 'px';
}

// === 启动游戏 ===
window.onload = function() {
  initGame();
  resizeGame();
};
