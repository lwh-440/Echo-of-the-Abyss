// ============================================================
// 深渊回响 - 房间生成与地牢系统
// ============================================================

// 安全引用全局常量
const _TILE = window.TILE || TILE;
const _ROOMTYPE = window.ROOM_TYPE || ROOM_TYPE;
const _TS = window.TILE_SIZE || TILE_SIZE;

class Room {
  constructor(type, x, y, w, h) {
    this.type = type;
    this.x = x; // 图块坐标
    this.y = y;
    this.w = w;
    this.h = h;
    this.tiles = []; // 2D数组
    this.monsters = [];
    this.items = []; // 地上道具
    this.cleared = false;
    this.visited = false;
    this.doors = { up: false, down: false, left: false, right: false };
    this.hasChest = false;
    this.chestLooted = false;
    this.hasFountain = false;
    this.fountainUsed = false;
    this.hasShop = false;
    this.shopItems = [];
    this.shopOpenedThisVisit = false;
    this.hasStairs = false;    // 该房间是否被指定为楼梯房间
    this.stairsPlaced = false; // 楼梯是否已放置到地图上
    this.usedBoundaries = { up: false, down: false, left: false, right: false }; // 已用于过道的边界
  }

  // 生成房间地图
  generate() {
    this.tiles = [];
    for (let y = 0; y < this.h; y++) {
      this.tiles[y] = [];
      for (let x = 0; x < this.w; x++) {
        // 房间边界墙（不可被过道挖掘，仅出入口可开口）
        if (x === 0 || y === 0 || x === this.w - 1 || y === this.h - 1) {
          this.tiles[y][x] = _TILE.ROOM_WALL;
        } else {
          this.tiles[y][x] = _TILE.FLOOR;
        }
      }
    }

    // 根据类型添加特殊元素
    switch (this.type) {
      case _ROOMTYPE.TREASURE:
        this.hasChest = true;
        {
          const cx = Math.floor(this.w / 2);
          const cy = Math.floor(this.h / 2);
          this.tiles[cy][cx] = _TILE.CHEST;
        }
        break;
      case _ROOMTYPE.FOUNTAIN:
        this.hasFountain = true;
        const fx = Math.floor(this.w / 2);
        const fy = Math.floor(this.h / 2);
        this.tiles[fy][fx] = _TILE.FOUNTAIN;
        break;
      case _ROOMTYPE.SHOP:
        this.hasShop = true;
        // 在房间中心放置商店传送门
        { const spx = Math.floor(this.w / 2);
        const spy = Math.floor(this.h / 2);
        this.tiles[spy][spx] = _TILE.SHOP_PORTAL; }
        break;
      case _ROOMTYPE.START:
        // 重生点房间：仅墙壁+地板，不放置任何功能元素（无怪物、无宝箱、无喷泉、无商店、无楼梯）
        break;
      case _ROOMTYPE.BOSS:
        // BOSS房更大
        break;
      case _ROOMTYPE.ELITE:
        // 精英房 — 与战斗房相似但默认未清理（需战斗）
        break;
    }

    // 非战斗房间（起始/宝藏/喷泉/商店）默认已清理，确保楼梯可用
    if (this.type !== _ROOMTYPE.COMBAT && this.type !== _ROOMTYPE.BOSS && this.type !== _ROOMTYPE.ELITE) {
      this.cleared = true;
    }
  }

  // 在世界地图上放置房间
  placeOnMap(mapData, offsetX, offsetY) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const mx = offsetX + x;
        const my = offsetY + y;
        if (my >= 0 && my < mapData.length && mx >= 0 && mx < mapData[0].length) {
          mapData[my][mx] = this.tiles[y][x];
        }
      }
    }
  }
}

// === 房间/过道统一尺寸常量 ===
const NORMAL_ROOM_SIZE = 15;  // 普通房间内径（不含墙壁）
const ELITE_ROOM_SIZE = 17;   // 精英房间内径（不含墙壁）
const BOSS_ROOM_SIZE = 20;    // BOSS房间内径（不含墙壁）
const CORRIDOR_WIDTH = 3;     // 过道宽度（奇数，中心±(n-1)/2）
const ROOM_SPACING = 5;       // 房间之间的最小间隔（图块数）

// === 地牢生成器 ===
class DungeonGenerator {
  constructor() {
    this.mapWidth = 110;
    this.mapHeight = 80;
    this.mapData = [];
    this.rooms = [];
    this.heroStartX = 0;
    this.heroStartY = 0;
  }

  // 生成一层
  generate(floor, isBossFloor = false, isCombatFloor = true, isEliteFloor = false, floorType = 'combat') {
    // 初始化地图（全部为墙壁）
    this.mapData = [];
    for (let y = 0; y < this.mapHeight; y++) {
      this.mapData[y] = [];
      for (let x = 0; x < this.mapWidth; x++) {
        this.mapData[y][x] = _TILE.WALL;
      }
    }

    this.rooms = [];

    // 生成房间数量
    let roomCount;
    if (isBossFloor) roomCount = 3;
    else if (isEliteFloor) roomCount = randInt(6, 8);
    else roomCount = randInt(6, 8); // 增加房间数让地图更复杂

    // 统一房间尺寸：普通房间固定 NORMAL_ROOM_SIZE，BOSS房间固定 BOSS_ROOM_SIZE
    const placedRooms = [];
    // 辅助房间的生成概率（仅宝箱房和喷泉房，商店统一在独立商店楼层）
    const treasureChance = (isCombatFloor || isEliteFloor) ? 0.20 : 0; // 调低宝箱概率
    const fountainChance = (isCombatFloor || isEliteFloor) ? 0.20 : 0;
    let placedFountain = false; // 每层最多1个回血房
    let placedTreasure = false; // 每层最多1个宝箱房

    for (let attempt = 0; attempt < 50; attempt++) {
      if (placedRooms.length >= roomCount) break;

      // 根据房间类型决定尺寸（BOSS最大，精英居中）
      const willBeBoss = isBossFloor && placedRooms.length === 1;
      const isEliteRoom = isEliteFloor && !willBeBoss;
      const rw = willBeBoss ? BOSS_ROOM_SIZE : (isEliteRoom ? ELITE_ROOM_SIZE : NORMAL_ROOM_SIZE);
      const rh = willBeBoss ? BOSS_ROOM_SIZE : (isEliteRoom ? ELITE_ROOM_SIZE : NORMAL_ROOM_SIZE);
      const rx = randInt(2, this.mapWidth - rw - 4);
      const ry = randInt(2, this.mapHeight - rh - 4);

      // 检查是否与其他房间重叠（至少间隔 ROOM_SPACING 格）
      let overlaps = false;
      for (const pr of placedRooms) {
        if (rx < pr.x + pr.w + ROOM_SPACING && rx + rw + ROOM_SPACING > pr.x &&
            ry < pr.y + pr.h + ROOM_SPACING && ry + rh + ROOM_SPACING > pr.y) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      // 确定房间类型（商店不再出现在战斗/精英楼层）
      let type;
      if (placedRooms.length === 0) {
        type = _ROOMTYPE.START;
      } else if (isBossFloor && placedRooms.length === 1) {
        type = _ROOMTYPE.BOSS;
      } else if (isEliteFloor) {
        // 精英楼层：大部分精英战斗房，少量辅助房（最多各1个）
        const roll = Math.random();
        if (roll < treasureChance && !placedTreasure) {
          type = _ROOMTYPE.TREASURE;
          placedTreasure = true;
        } else if (roll < treasureChance + fountainChance && !placedFountain) {
          type = _ROOMTYPE.FOUNTAIN;
          placedFountain = true;
        } else {
          type = _ROOMTYPE.ELITE;
        }
      } else {
        // 战斗楼层：宝箱房/回血房有概率出现（最多各1个），其余为战斗房
        const roll = Math.random();
        if (roll < treasureChance && !placedTreasure) {
          type = _ROOMTYPE.TREASURE;
          placedTreasure = true;
        } else if (roll < treasureChance + fountainChance && !placedFountain) {
          type = _ROOMTYPE.FOUNTAIN;
          placedFountain = true;
        } else {
          type = _ROOMTYPE.COMBAT;
        }
      }

      const room = new Room(type, rx, ry, rw, rh);
      room.generate();
      placedRooms.push(room);
      room.placeOnMap(this.mapData, rx, ry);
    }

    // 战斗层必须至少有两个战斗房
    if (isCombatFloor && placedRooms.length > 1) {
      let combatCount = placedRooms.filter(r => r.type === _ROOMTYPE.COMBAT).length;
      while (combatCount < 2) {
        for (let i = placedRooms.length - 1; i >= 0; i--) {
          if (placedRooms[i].type !== _ROOMTYPE.START && placedRooms[i].type !== _ROOMTYPE.COMBAT) {
            placedRooms[i].type = _ROOMTYPE.COMBAT;
            placedRooms[i].cleared = false;
            break;
          }
        }
        combatCount = placedRooms.filter(r => r.type === _ROOMTYPE.COMBAT).length;
      }
    }

    // 用最小生成树收集连接边（Prim算法），然后统一挖过道并合并同向初始段
    if (placedRooms.length > 1) {
      const connected = new Set([0]);
      const remaining = new Set();
      for (let i = 1; i < placedRooms.length; i++) remaining.add(i);

      const mstEdges = []; // { from, to }

      while (remaining.size > 0) {
        let bestDist = Infinity;
        let bestFrom = -1, bestTo = -1;

        for (const ci of connected) {
          for (const ri of remaining) {
            const r1 = placedRooms[ci];
            const r2 = placedRooms[ri];
            const cx1 = r1.x + Math.floor(r1.w / 2);
            const cy1 = r1.y + Math.floor(r1.h / 2);
            const cx2 = r2.x + Math.floor(r2.w / 2);
            const cy2 = r2.y + Math.floor(r2.h / 2);
            const dist = Math.abs(cx2 - cx1) + Math.abs(cy2 - cy1);
            if (dist < bestDist) {
              bestDist = dist;
              bestFrom = ci;
              bestTo = ri;
            }
          }
        }

        if (bestFrom >= 0 && bestTo >= 0) {
          mstEdges.push({ from: bestFrom, to: bestTo });
          connected.add(bestTo);
          remaining.delete(bestTo);
        } else {
          break;
        }
      }

      // 统一挖过道：对同一房间同方向的多条连接合并初始段
      this.carveAllCorridors(placedRooms, mstEdges);

      // 在MST基础上添加额外环路连接，让地图更有探索性
      this.addExtraLoops(placedRooms, mstEdges);
    }

    // 合并被单墙隔开的平行过道
    this.mergeParallelCorridors();

    // 指定楼梯房间（从战斗/精英/BOSS房中选，延迟放置）
    let stairsRoom = null;
    if (isBossFloor) {
      stairsRoom = placedRooms.find(r => r.type === _ROOMTYPE.BOSS);
    } else if (isEliteFloor) {
      stairsRoom = placedRooms.find(r => r.type === _ROOMTYPE.ELITE);
    } else {
      // 战斗楼层：选一个战斗房作为楼梯房
      const combatRooms = placedRooms.filter(r => r.type === _ROOMTYPE.COMBAT);
      if (combatRooms.length > 0) {
        stairsRoom = combatRooms[combatRooms.length - 1]; // 选最后一个战斗房
      }
    }

    if (stairsRoom) {
      stairsRoom.hasStairs = true;
      // 战斗/精英/BOSS房间不立即放置楼梯——等房间清空后刷新
      // 非战斗房间（理论上不会走到这里）则立即放置
      if (stairsRoom.type !== _ROOMTYPE.COMBAT && stairsRoom.type !== _ROOMTYPE.ELITE && stairsRoom.type !== _ROOMTYPE.BOSS) {
        const sx = stairsRoom.x + Math.floor(stairsRoom.w / 2);
        const sy = stairsRoom.y + Math.floor(stairsRoom.h / 2);
        if (sy >= 0 && sy < this.mapHeight && sx >= 0 && sx < this.mapWidth) {
          this.mapData[sy][sx] = _TILE.STAIRS;
          stairsRoom.stairsPlaced = true;
        }
      }
    }

    // 设置起始位置
    const startRoom = placedRooms[0];
    this.heroStartX = (startRoom.x + Math.floor(startRoom.w / 2)) * _TS + _TS / 2;
    this.heroStartY = (startRoom.y + Math.floor(startRoom.h / 2)) * _TS + _TS / 2;

    this.rooms = placedRooms;

    return {
      mapData: this.mapData,
      rooms: this.rooms,
      startX: this.heroStartX,
      startY: this.heroStartY,
    };
  }

  // 计算两个房间边界中点（用于过道出入口）
  // 优先选择自然方向，若对应边界已被占用则尝试其他方向
  getBoundaryMidpoints(r1, r2) {
    const r1cx = r1.x + Math.floor(r1.w / 2);
    const r1cy = r1.y + Math.floor(r1.h / 2);
    const r2cx = r2.x + Math.floor(r2.w / 2);
    const r2cy = r2.y + Math.floor(r2.h / 2);

    const dx = r2cx - r1cx;
    const dy = r2cy - r1cy;

    // 四个方向对：(r1边界, r2边界) 及对应的出入口坐标
    const dirs = {
      right: { r1Side: 'right', r2Side: 'left',  exitX: r1.x + r1.w - 1, exitY: r1cy, entryX: r2.x,             entryY: r2cy },
      left:  { r1Side: 'left',  r2Side: 'right', exitX: r1.x,             exitY: r1cy, entryX: r2.x + r2.w - 1, entryY: r2cy },
      down:  { r1Side: 'down',  r2Side: 'up',    exitX: r1cx,             exitY: r1.y + r1.h - 1, entryX: r2cx, entryY: r2.y },
      up:    { r1Side: 'up',    r2Side: 'down',  exitX: r1cx,             exitY: r1.y,             entryX: r2cx, entryY: r2.y + r2.h - 1 },
    };

    // 按自然方向排优先级：主轴向优先，同轴内按正负方向
    let orderedKeys;
    if (Math.abs(dx) >= Math.abs(dy)) {
      orderedKeys = dx >= 0 ? ['right', 'left', 'down', 'up'] : ['left', 'right', 'down', 'up'];
    } else {
      orderedKeys = dy >= 0 ? ['down', 'up', 'right', 'left'] : ['up', 'down', 'right', 'left'];
    }

    // 选择第一个双方边界都未被占用的方向对
    for (const key of orderedKeys) {
      const d = dirs[key];
      if (!r1.usedBoundaries[d.r1Side] && !r2.usedBoundaries[d.r2Side]) {
        return { exitX: d.exitX, exitY: d.exitY, entryX: d.entryX, entryY: d.entryY, r1Side: d.r1Side, r2Side: d.r2Side };
      }
    }

    // 理论上链式连接不应走到这里（每房间最多4条边），但保留兜底
    const fallback = dirs[orderedKeys[0]];
    return { exitX: fallback.exitX, exitY: fallback.exitY, entryX: fallback.entryX, entryY: fallback.entryY, r1Side: fallback.r1Side, r2Side: fallback.r2Side };
  }

  // 连接两个房间：禁止连续拐弯与无用拐弯
  // - 同轴对齐 → 直通过道（0转弯）
  // - 同轴偏移 → 一次转向（2转弯，均为必要）
  // - 交叉轴   → L形过道（仅1转弯）
  connectRooms(r1, r2) {
    const { exitX, exitY, entryX, entryY, r1Side, r2Side } = this.getBoundaryMidpoints(r1, r2);

    r1.usedBoundaries[r1Side] = true;
    r2.usedBoundaries[r2Side] = true;

    const isHorizontal = (side) => side === 'left' || side === 'right';
    const r1H = isHorizontal(r1Side);
    const r2H = isHorizontal(r2Side);

    if (r1H === r2H) {
      // === 同轴：出口和入口在同一轴上 ===
      if (r1H) {
        // 水平轴
        if (exitY === entryY) {
          // 完全对齐 → 0转弯直通
          this.carveCorridor(exitX, exitY, entryX, entryY);
        } else {
          // Y偏移 → L形过道（1转弯）：先直行到入口X，再转向入口Y
          this.carveCorridor(exitX, exitY, entryX, exitY);
          this.carveCorridor(entryX, exitY, entryX, entryY);
        }
      } else {
        // 垂直轴
        if (exitX === entryX) {
          // 完全对齐 → 0转弯直通
          this.carveCorridor(exitX, exitY, entryX, entryY);
        } else {
          // X偏移 → L形过道（1转弯）：先直行到入口Y，再转向入口X
          this.carveCorridor(exitX, exitY, exitX, entryY);
          this.carveCorridor(exitX, entryY, entryX, entryY);
        }
      }
    } else {
      // === 交叉轴：出口与入口方向垂直 → L形过道（1转弯） ===
      if (r1H) {
        // 出口水平，入口垂直
        this.carveCorridor(exitX, exitY, entryX, exitY);
        this.carveCorridor(entryX, exitY, entryX, entryY);
      } else {
        // 出口垂直，入口水平
        this.carveCorridor(exitX, exitY, exitX, entryY);
        this.carveCorridor(exitX, entryY, entryX, entryY);
      }
    }

    this.placeDoor(exitX, exitY);
    this.placeDoor(entryX, entryY);
  }

  // 统一处理所有MST边：对同房间同方向的连接合并初始过道段
  carveAllCorridors(rooms, edges) {
    // 建立出边索引：fromIdx -> [toIdx, ...]
    const outgoing = {};
    for (const edge of edges) {
      if (!outgoing[edge.from]) outgoing[edge.from] = [];
      outgoing[edge.from].push(edge.to);
    }

    for (const key of Object.keys(outgoing)) {
      const fromIdx = parseInt(key);
      const fromRoom = rooms[fromIdx];
      const toIndices = outgoing[fromIdx];

      if (toIndices.length === 1) {
        // 单连接：直接挖
        this.connectRooms(fromRoom, rooms[toIndices[0]]);
        continue;
      }

      // 多连接：按自然出口方向分组，同向合并初始段
      const targets = toIndices.map(i => rooms[i]);
      const groups = this.groupByExitDirection(fromRoom, targets);

      for (const group of groups) {
        if (group.length === 1) {
          this.connectRooms(fromRoom, group[0]);
        } else {
          this.connectRoomsMerged(fromRoom, group);
        }
      }
    }
  }

  // 将目标房间按从 source 出发的自然方向分组
  groupByExitDirection(fromRoom, targets) {
    const fromCX = fromRoom.x + Math.floor(fromRoom.w / 2);
    const fromCY = fromRoom.y + Math.floor(fromRoom.h / 2);
    const groups = { right: [], left: [], down: [], up: [] };

    for (const target of targets) {
      const toCX = target.x + Math.floor(target.w / 2);
      const toCY = target.y + Math.floor(target.h / 2);
      const dx = toCX - fromCX;
      const dy = toCY - fromCY;

      let dir;
      if (Math.abs(dx) >= Math.abs(dy)) {
        dir = dx >= 0 ? 'right' : 'left';
      } else {
        dir = dy >= 0 ? 'down' : 'up';
      }
      groups[dir].push(target);
    }

    return Object.values(groups).filter(g => g.length > 0);
  }

  // 合并同一房间同方向的多条过道：共享初始段直到分叉点，再分流至各目标
  connectRoomsMerged(r1, targets) {
    const r1cx = r1.x + Math.floor(r1.w / 2);
    const r1cy = r1.y + Math.floor(r1.h / 2);

    // 用所有目标的平均中心确定出口方向
    let sumCX = 0, sumCY = 0;
    for (const t of targets) {
      sumCX += t.x + Math.floor(t.w / 2);
      sumCY += t.y + Math.floor(t.h / 2);
    }
    const avgCX = sumCX / targets.length;
    const avgCY = sumCY / targets.length;
    const dx = avgCX - r1cx;
    const dy = avgCY - r1cy;

    let r1Side;
    if (Math.abs(dx) >= Math.abs(dy)) {
      r1Side = dx >= 0 ? 'right' : 'left';
    } else {
      r1Side = dy >= 0 ? 'down' : 'up';
    }

    // 边界占用兜底
    const allSides = ['right', 'left', 'down', 'up'];
    if (r1.usedBoundaries[r1Side]) {
      for (const s of allSides) {
        if (!r1.usedBoundaries[s]) { r1Side = s; break; }
      }
    }
    r1.usedBoundaries[r1Side] = true;

    let exitX, exitY;
    switch (r1Side) {
      case 'right': exitX = r1.x + r1.w - 1; exitY = r1cy; break;
      case 'left':  exitX = r1.x;             exitY = r1cy; break;
      case 'down':  exitX = r1cx;             exitY = r1.y + r1.h - 1; break;
      case 'up':    exitX = r1cx;             exitY = r1.y; break;
    }

    const pushOut = Math.floor(CORRIDOR_WIDTH / 2) + 1;

    // 获取各目标的入口信息
    const infos = [];
    for (const target of targets) {
      const tcx = target.x + Math.floor(target.w / 2);
      const tcy = target.y + Math.floor(target.h / 2);

      // 尝试用自然入口方向
      let r2Side;
      if (r1Side === 'right') r2Side = 'left';
      else if (r1Side === 'left') r2Side = 'right';
      else if (r1Side === 'down') r2Side = 'up';
      else r2Side = 'down';

      if (target.usedBoundaries[r2Side]) {
        for (const s of allSides) {
          if (!target.usedBoundaries[s]) { r2Side = s; break; }
        }
      }
      target.usedBoundaries[r2Side] = true;

      let entryX, entryY;
      switch (r2Side) {
        case 'right': entryX = target.x + target.w - 1; entryY = tcy; break;
        case 'left':  entryX = target.x;                 entryY = tcy; break;
        case 'down':  entryX = tcx;                      entryY = target.y + target.h - 1; break;
        case 'up':    entryX = tcx;                      entryY = target.y; break;
      }

      infos.push({ target, entryX, entryY, r2Side });
    }

    // 计算分叉点 + 从分叉点到各目标的简化分支路径（同 connectRooms 规则）
    if (r1Side === 'right') {
      // 共享水平段：走到最早需要分离的位置
      let divergeX = exitX + pushOut;
      for (const info of infos) {
        let needTurnAt;
        if (info.r2Side === 'left' || info.r2Side === 'right') {
          // 同轴目标：若 Y 相同则直通，否则在 midX 处转向
          needTurnAt = info.entryX; // 以入口 X 为基准
        } else {
          needTurnAt = info.entryX; // 交叉轴：在 entryX 处垂直转向
        }
        if (needTurnAt < divergeX || divergeX === exitX + pushOut) divergeX = needTurnAt;
      }

      this.carveCorridor(exitX, exitY, divergeX, exitY);

      for (const info of infos) {
        if (info.r2Side === 'left' || info.r2Side === 'right') {
          // 同轴（水平）
          if (exitY === info.entryY) {
            this.carveCorridor(divergeX, exitY, info.entryX, info.entryY);
          } else {
            this.carveCorridor(divergeX, exitY, info.entryX, exitY);
            this.carveCorridor(info.entryX, exitY, info.entryX, info.entryY);
          }
        } else {
          // 交叉轴：L形
          this.carveCorridor(divergeX, exitY, info.entryX, exitY);
          this.carveCorridor(info.entryX, exitY, info.entryX, info.entryY);
        }
        this.placeDoor(info.entryX, info.entryY);
      }

    } else if (r1Side === 'left') {
      let divergeX = exitX - pushOut;
      for (const info of infos) {
        let needTurnAt;
        if (info.r2Side === 'left' || info.r2Side === 'right') {
          needTurnAt = info.entryX;
        } else {
          needTurnAt = info.entryX;
        }
        if (needTurnAt > divergeX || divergeX === exitX - pushOut) divergeX = needTurnAt;
      }

      this.carveCorridor(exitX, exitY, divergeX, exitY);

      for (const info of infos) {
        if (info.r2Side === 'left' || info.r2Side === 'right') {
          if (exitY === info.entryY) {
            this.carveCorridor(divergeX, exitY, info.entryX, info.entryY);
          } else {
            this.carveCorridor(divergeX, exitY, info.entryX, exitY);
            this.carveCorridor(info.entryX, exitY, info.entryX, info.entryY);
          }
        } else {
          this.carveCorridor(divergeX, exitY, info.entryX, exitY);
          this.carveCorridor(info.entryX, exitY, info.entryX, info.entryY);
        }
        this.placeDoor(info.entryX, info.entryY);
      }

    } else if (r1Side === 'down') {
      let divergeY = exitY + pushOut;
      for (const info of infos) {
        let needTurnAt;
        if (info.r2Side === 'up' || info.r2Side === 'down') {
          needTurnAt = info.entryY;
        } else {
          needTurnAt = info.entryY;
        }
        if (needTurnAt < divergeY || divergeY === exitY + pushOut) divergeY = needTurnAt;
      }

      this.carveCorridor(exitX, exitY, exitX, divergeY);

      for (const info of infos) {
        if (info.r2Side === 'up' || info.r2Side === 'down') {
          // 同轴（垂直）
          if (exitX === info.entryX) {
            this.carveCorridor(exitX, divergeY, info.entryX, info.entryY);
          } else {
            this.carveCorridor(exitX, divergeY, exitX, info.entryY);
            this.carveCorridor(exitX, info.entryY, info.entryX, info.entryY);
          }
        } else {
          // 交叉轴：L形
          this.carveCorridor(exitX, divergeY, exitX, info.entryY);
          this.carveCorridor(exitX, info.entryY, info.entryX, info.entryY);
        }
        this.placeDoor(info.entryX, info.entryY);
      }

    } else { // up
      let divergeY = exitY - pushOut;
      for (const info of infos) {
        let needTurnAt;
        if (info.r2Side === 'up' || info.r2Side === 'down') {
          needTurnAt = info.entryY;
        } else {
          needTurnAt = info.entryY;
        }
        if (needTurnAt > divergeY || divergeY === exitY - pushOut) divergeY = needTurnAt;
      }

      this.carveCorridor(exitX, exitY, exitX, divergeY);

      for (const info of infos) {
        if (info.r2Side === 'up' || info.r2Side === 'down') {
          if (exitX === info.entryX) {
            this.carveCorridor(exitX, divergeY, info.entryX, info.entryY);
          } else {
            this.carveCorridor(exitX, divergeY, exitX, info.entryY);
            this.carveCorridor(exitX, info.entryY, info.entryX, info.entryY);
          }
        } else {
          this.carveCorridor(exitX, divergeY, exitX, info.entryY);
          this.carveCorridor(exitX, info.entryY, info.entryX, info.entryY);
        }
        this.placeDoor(info.entryX, info.entryY);
      }
    }

    this.placeDoor(exitX, exitY);
  }

  carveCorridor(x1, y1, x2, y2) {
    const halfW = Math.floor(CORRIDOR_WIDTH / 2);
    const stepX = x1 < x2 ? 1 : -1;
    const stepY = y1 < y2 ? 1 : -1;

    let x = x1;
    while (x !== x2) {
      if (x >= 0 && x < this.mapWidth) {
        for (let dy = -halfW; dy <= halfW; dy++) {
          const ny = y1 + dy;
          if (ny >= 0 && ny < this.mapHeight) {
            if (this.mapData[ny][x] === _TILE.WALL || this.mapData[ny][x] === _TILE.ROOM_WALL) {
              this.mapData[ny][x] = _TILE.FLOOR;
            }
          }
        }
      }
      x += stepX;
    }

    let y = y1;
    while (y !== y2) {
      if (y >= 0 && y < this.mapHeight) {
        for (let dx = -halfW; dx <= halfW; dx++) {
          const nx = x2 + dx;
          if (nx >= 0 && nx < this.mapWidth) {
            if (this.mapData[y][nx] === _TILE.WALL || this.mapData[y][nx] === _TILE.ROOM_WALL) {
              this.mapData[y][nx] = _TILE.FLOOR;
            }
          }
        }
      }
      y += stepY;
    }
  }

  placeDoor(x, y) {
    if (x >= 0 && x < this.mapWidth && y >= 0 && y < this.mapHeight) {
      // DOOR 可覆盖任何图块（包括 ROOM_WALL），作为唯一合法的房间边界开口
      this.mapData[y][x] = _TILE.DOOR;
    }
  }

  // 判断某个图块是否为房间边界墙（不应被过道合并破坏）
  isRoomWall(x, y) {
    for (const room of this.rooms) {
      if (x >= room.x && x < room.x + room.w &&
          y >= room.y && y < room.y + room.h) {
        if (x === room.x || x === room.x + room.w - 1 ||
            y === room.y || y === room.y + room.h - 1) {
          return true;
        }
        return false; // 房间内部，不保护
      }
    }
    return false; // 不在任何房间内
  }

  // 合并平行过道：迭代式多遍扫描，将夹在两条地板/门之间的非房间墙壁全部挖成地板
  mergeParallelCorridors() {
    let changed = true;
    let pass = 0;
    const maxPasses = 20;

    while (changed && pass < maxPasses) {
      changed = false;
      pass++;

      // 水平方向合并：对每个WALL图块，若上下都是地板/门且不是房间边界墙 → 挖掉
      for (let y = 1; y < this.mapHeight - 1; y++) {
        for (let x = 0; x < this.mapWidth; x++) {
          if (this.mapData[y][x] === _TILE.WALL && !this.isRoomWall(x, y)) {
            const above = this.mapData[y - 1][x];
            const below = this.mapData[y + 1][x];
            if ((above === _TILE.FLOOR || above === _TILE.DOOR) &&
                (below === _TILE.FLOOR || below === _TILE.DOOR)) {
              this.mapData[y][x] = _TILE.FLOOR;
              changed = true;
            }
          }
        }
      }

      // 垂直方向合并：左右都是地板/门的WALL → 挖掉
      for (let y = 0; y < this.mapHeight; y++) {
        for (let x = 1; x < this.mapWidth - 1; x++) {
          if (this.mapData[y][x] === _TILE.WALL && !this.isRoomWall(x, y)) {
            const left = this.mapData[y][x - 1];
            const right = this.mapData[y][x + 1];
            if ((left === _TILE.FLOOR || left === _TILE.DOOR) &&
                (right === _TILE.FLOOR || right === _TILE.DOOR)) {
              this.mapData[y][x] = _TILE.FLOOR;
              changed = true;
            }
          }
        }
      }
    }
  }

  // 在MST基础上随机添加1-2条额外连接，形成环路让地图更有探索性
  addExtraLoops(rooms, mstEdges) {
    const extraCount = randInt(1, 2);
    const existingPairs = new Set();
    for (const edge of mstEdges) {
      existingPairs.add(`${edge.from}-${edge.to}`);
      existingPairs.add(`${edge.to}-${edge.from}`);
    }

    const allSides = ['right', 'left', 'down', 'up'];
    let added = 0;
    for (let attempt = 0; attempt < 30 && added < extraCount; attempt++) {
      const i = randInt(0, rooms.length - 1);
      const j = randInt(0, rooms.length - 1);
      if (i === j) continue;
      const key = `${i}-${j}`;
      if (existingPairs.has(key)) continue;

      const r1 = rooms[i];
      const r2 = rooms[j];
      const r1Free = allSides.filter(s => !r1.usedBoundaries[s]);
      const r2Free = allSides.filter(s => !r2.usedBoundaries[s]);
      if (r1Free.length === 0 || r2Free.length === 0) continue;

      existingPairs.add(key);
      existingPairs.add(`${j}-${i}`);
      this.connectRooms(r1, r2);
      added++;
    }
  }

  // 在房间中心放置楼梯（调用时机：房间清空后）
  placeStairsInRoom(room) {
    if (!room || !room.hasStairs || room.stairsPlaced) return false;
    const sx = room.x + Math.floor(room.w / 2);
    const sy = room.y + Math.floor(room.h / 2);
    if (sy >= 0 && sy < this.mapHeight && sx >= 0 && sx < this.mapWidth) {
      this.mapData[sy][sx] = _TILE.STAIRS;
      room.stairsPlaced = true;
      return true;
    }
    return false;
  }

  // 检查位置是否可行走
  isWalkable(mapX, mapY) {
    if (mapX < 0 || mapX >= this.mapWidth || mapY < 0 || mapY >= this.mapHeight) return false;
    const tile = this.mapData[mapY][mapX];
    return tile !== _TILE.WALL && tile !== _TILE.BOSS_WALL && tile !== _TILE.ROOM_WALL;
  }

  // 检查是否为特殊交互点
  getTileAt(mapX, mapY) {
    if (mapX < 0 || mapX >= this.mapWidth || mapY < 0 || mapY >= this.mapHeight) return _TILE.WALL;
    return this.mapData[mapY][mapX];
  }

  // 获取房间内可放置怪物的位置列表
  getMonsterSpawnPositions(room) {
    const positions = [];
    for (let y = 1; y < room.h - 1; y++) {
      for (let x = 1; x < room.w - 1; x++) {
        const mx = room.x + x;
        const my = room.y + y;
        if (this.mapData[my] && this.mapData[my][mx] === _TILE.FLOOR) {
          // 不要放在中心（玩家出生点/楼梯）
          if (x === Math.floor(room.w / 2) && y === Math.floor(room.h / 2)) continue;
          positions.push({ x: mx * _TS + _TS / 2, y: my * _TS + _TS / 2 });
        }
      }
    }
    return positions;
  }

  // 获取房间类型
  getRoomAtPos(worldX, worldY) {
    const mx = Math.floor(worldX / _TS);
    const my = Math.floor(worldY / _TS);
    for (const room of this.rooms) {
      if (mx >= room.x && mx < room.x + room.w &&
          my >= room.y && my < room.y + room.h) {
        return room;
      }
    }
    return null;
  }

  // 检查是否在楼梯上
  isOnStairs(worldX, worldY) {
    const mx = Math.floor(worldX / _TS);
    const my = Math.floor(worldY / _TS);
    return this.getTileAt(mx, my) === _TILE.STAIRS;
  }

  // 生成独立商店楼层（四房间：重生入口 + 商店 + 宝箱 + 楼梯出口，无回血房）
  static generateShopFloor() {
    const gen = new DungeonGenerator();
    const roomW = NORMAL_ROOM_SIZE;
    const roomH = NORMAL_ROOM_SIZE;
    const gapX = 3;
    const mapW = gapX + (roomW + gapX) * 4; // 4个房间
    const mapH = roomH + 8;

    gen.mapWidth = mapW;
    gen.mapHeight = mapH;
    gen.mapData = [];
    for (let y = 0; y < mapH; y++) {
      gen.mapData[y] = [];
      for (let x = 0; x < mapW; x++) {
        gen.mapData[y][x] = _TILE.WALL;
      }
    }

    // 四个房间：重生入口/传送门、商店房、宝箱房、出口房（楼梯）
    const rooms = [];
    // 重生入口房间（START类型，带返回传送门）
    const spawnRoom = new Room(_ROOMTYPE.START, gapX, Math.floor((mapH - roomH) / 2), roomW, roomH);
    spawnRoom.generate();
    spawnRoom.placeOnMap(gen.mapData, spawnRoom.x, spawnRoom.y);
    spawnRoom.tiles[Math.floor(roomH / 2)][Math.floor(roomW / 2)] = _TILE.RETURN_PORTAL;
    rooms.push(spawnRoom);

    // 功能房间：商店、宝箱、出口（楼梯）
    const funcTypes = [_ROOMTYPE.SHOP, _ROOMTYPE.TREASURE, _ROOMTYPE.START]; // 出口用START类型（自动清空）
    for (let i = 0; i < 3; i++) {
      const rx = gapX + (i + 1) * (roomW + gapX);
      const ry = Math.floor((mapH - roomH) / 2);
      const room = new Room(funcTypes[i], rx, ry, roomW, roomH);
      room.generate();
      if (funcTypes[i] === _ROOMTYPE.SHOP) {
        // 清除传送门图块，改用商店标记
        for (let y = 0; y < roomH; y++) {
          for (let x = 0; x < roomW; x++) {
            if (room.tiles[y][x] === _TILE.SHOP_PORTAL) {
              room.tiles[y][x] = _TILE.FLOOR;
            }
          }
        }
        room.tiles[2][Math.floor(roomW / 2)] = _TILE.SHOP;
      }
      room.placeOnMap(gen.mapData, rx, ry);
      rooms.push(room);
    }

    // 走廊连接四个房间
    for (let i = 1; i < rooms.length; i++) {
      gen.connectRooms(rooms[i - 1], rooms[i]);
    }
    gen.mergeParallelCorridors();

    // 楼梯放在出口房间（最右边房间），该房间非战斗类型，直接放置
    const exitRoom = rooms[3];
    exitRoom.hasStairs = true;
    const sx = exitRoom.x + Math.floor(exitRoom.w / 2);
    const sy = exitRoom.y + Math.floor(exitRoom.h / 2);
    if (sy >= 0 && sy < mapH && sx >= 0 && sx < mapW) {
      gen.mapData[sy][sx] = _TILE.STAIRS;
      exitRoom.stairsPlaced = true;
    }

    // 英雄起始位置（重生入口房间）
    const heroStartX = (spawnRoom.x + Math.floor(spawnRoom.w / 2)) * _TS + _TS / 2;
    const heroStartY = (spawnRoom.y + Math.floor(spawnRoom.h / 2)) * _TS + _TS / 2;

    gen.rooms = rooms;

    return {
      mapData: gen.mapData,
      rooms: gen.rooms,
      startX: heroStartX,
      startY: heroStartY,
      generator: gen,
    };
  }

  // 检查喷泉
  isOnFountain(worldX, worldY) {
    const mx = Math.floor(worldX / _TS);
    const my = Math.floor(worldY / _TS);
    return this.getTileAt(mx, my) === _TILE.FOUNTAIN;
  }

  // 生成修整层（重生入口 + 回血房 + 宝箱房 + 商店）
  static generateRestFloor(floor) {
    const gen = new DungeonGenerator();
    const roomW = NORMAL_ROOM_SIZE;
    const roomH = NORMAL_ROOM_SIZE;
    const gapX = 3;
    const mapW = gapX + (roomW + gapX) * 4; // 4个房间
    const mapH = roomH + 8;

    gen.mapWidth = mapW;
    gen.mapHeight = mapH;
    gen.mapData = [];
    for (let y = 0; y < mapH; y++) {
      gen.mapData[y] = [];
      for (let x = 0; x < mapW; x++) {
        gen.mapData[y][x] = _TILE.WALL;
      }
    }

    // 四个房间：重生入口、回血房、宝箱房、商店房
    const rooms = [];
    // 重生入口房间
    const spawnRoom = new Room(_ROOMTYPE.START, gapX, Math.floor((mapH - roomH) / 2), roomW, roomH);
    spawnRoom.generate();
    spawnRoom.placeOnMap(gen.mapData, spawnRoom.x, spawnRoom.y);
    spawnRoom.tiles[Math.floor(roomH / 2)][Math.floor(roomW / 2)] = _TILE.RETURN_PORTAL;
    rooms.push(spawnRoom);

    // 功能房间
    const funcTypes = [_ROOMTYPE.FOUNTAIN, _ROOMTYPE.TREASURE, _ROOMTYPE.SHOP];
    for (let i = 0; i < 3; i++) {
      const rx = gapX + (i + 1) * (roomW + gapX);
      const ry = Math.floor((mapH - roomH) / 2);
      const room = new Room(funcTypes[i], rx, ry, roomW, roomH);
      room.generate();
      if (funcTypes[i] === _ROOMTYPE.SHOP) {
        for (let y = 0; y < roomH; y++) {
          for (let x = 0; x < roomW; x++) {
            if (room.tiles[y][x] === _TILE.SHOP_PORTAL) {
              room.tiles[y][x] = _TILE.FLOOR;
            }
          }
        }
      }
      room.placeOnMap(gen.mapData, rx, ry);
      rooms.push(room);
    }

    // 走廊连接四个房间
    for (let i = 1; i < rooms.length; i++) {
      gen.connectRooms(rooms[i - 1], rooms[i]);
    }
    gen.mergeParallelCorridors();

    // 楼梯放在商店房间
    const shopRoom = rooms[3];
    const sx = shopRoom.x + Math.floor(shopRoom.w / 2);
    const sy = shopRoom.y + shopRoom.h - 2;
    if (sy >= 0 && sy < mapH && sx >= 0 && sx < mapW) {
      gen.mapData[sy][sx] = _TILE.STAIRS;
    }

    // 英雄起始位置（重生入口房间）
    const heroStartX = (spawnRoom.x + Math.floor(spawnRoom.w / 2)) * _TS + _TS / 2;
    const heroStartY = (spawnRoom.y + Math.floor(spawnRoom.h / 2)) * _TS + _TS / 2;

    gen.rooms = rooms;

    return {
      mapData: gen.mapData,
      rooms: gen.rooms,
      startX: heroStartX,
      startY: heroStartY,
      generator: gen,
    };
  }
}
