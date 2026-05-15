// ============================================================
// 深渊回响 - UI渲染系统
// 包含：地牢视图渲染、HUD、菜单、背包、商店等全部UI
// ============================================================

// 安全引用全局常量
const _TILE_UI = window.TILE || TILE;
const _TS_UI = window.TILE_SIZE || TILE_SIZE;
const _PW = window.PLAY_WIDTH || PLAY_WIDTH;
const _PH = window.PLAY_HEIGHT || PLAY_HEIGHT;

// === 地牢渲染器 ===
class DungeonRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = _PW;
    this.canvas.height = _PH;

    // 摄像机偏移
    this.cameraX = 0;
    this.cameraY = 0;

    // 墙砖纹理（程序生成）
    this.wallColors = ['#1a1a28', '#1f1f2e', '#1c1c2a', '#181824'];
    this.wallTopColors = ['#2e2e42', '#333348', '#303044', '#2a2a3e'];
    this.floorColors = ['#2a2a3a', '#2e2e3e', '#2c2c3c', '#282838'];
    this.corridorColors = ['#252535', '#282838', '#262636'];
    this.doorColor = '#8a6a3a';
  }

  // 设置摄像机跟随
  follow(target, mapWidth, mapHeight, combatSystem) {
    const halfW = _PW / 2;
    const halfH = _PH / 2;
    this.cameraX = target.x - halfW;
    this.cameraY = target.y - halfH;

    // 应用屏幕震动偏移
    if (combatSystem && combatSystem.shakeDuration > 0) {
      this.cameraX += combatSystem.shakeX;
      this.cameraY += combatSystem.shakeY;
    }

    // 限制摄像机不超出地图边界
    const mapPixelsW = mapWidth * _TS_UI;
    const mapPixelsH = mapHeight * _TS_UI;
    this.cameraX = Math.max(0, Math.min(this.cameraX, mapPixelsW - _PW));
    this.cameraY = Math.max(0, Math.min(this.cameraY, mapPixelsH - _PH));
  }

  // 绘制整个场景
  draw(mapData, hero, monsters, items, combat, floor) {
    const ctx = this.ctx;
    const camX = this.cameraX;
    const camY = this.cameraY;

    // 清屏
    ctx.fillStyle = '#0a0a14';
    ctx.fillRect(0, 0, _PW, _PH);

    // 计算可见范围
    const startTileX = Math.max(0, Math.floor(camX / _TS_UI) - 1);
    const startTileY = Math.max(0, Math.floor(camY / _TS_UI) - 1);
    const endTileX = Math.min(mapData[0].length, Math.ceil((camX + _PW) / _TS_UI) + 1);
    const endTileY = Math.min(mapData.length, Math.ceil((camY + _PH) / _TS_UI) + 1);

    // 绘制地图
    for (let y = startTileY; y < endTileY; y++) {
      for (let x = startTileX; x < endTileX; x++) {
        const tile = mapData[y][x];
        const sx = x * _TS_UI - camX;
        const sy = y * _TS_UI - camY;

        switch (tile) {
          case _TILE_UI.WALL:
          case _TILE_UI.BOSS_WALL:
          case _TILE_UI.ROOM_WALL:
            // 墙壁主体 - 深色实体
            const wallIdx = (x + y) % this.wallColors.length;
            const isBossWall = tile === _TILE_UI.BOSS_WALL;
            const isRoomWall = tile === _TILE_UI.ROOM_WALL;
            ctx.fillStyle = isBossWall ? '#1a1020' : (isRoomWall ? '#1c1c2c' : this.wallColors[wallIdx]);
            ctx.fillRect(sx, sy, _TS_UI, _TS_UI);
            // 顶部高光3D效果
            ctx.fillStyle = isBossWall ? '#3a2040' : (isRoomWall ? '#303040' : this.wallTopColors[wallIdx]);
            ctx.fillRect(sx, sy, _TS_UI, 4);
            // 左侧暗边
            ctx.fillStyle = isBossWall ? 'rgba(80,20,80,0.4)' : (isRoomWall ? 'rgba(30,30,50,0.5)' : 'rgba(10,10,20,0.4)');
            ctx.fillRect(sx + _TS_UI - 3, sy, 3, _TS_UI);
            // 砖块纹理线
            ctx.strokeStyle = isBossWall ? 'rgba(60,30,60,0.5)' : (isRoomWall ? 'rgba(45,45,60,0.6)' : 'rgba(30,30,40,0.4)');
            ctx.lineWidth = 1;
            const hh = Math.floor(_TS_UI / 2);
            ctx.beginPath();
            ctx.moveTo(sx, sy + hh);
            ctx.lineTo(sx + _TS_UI, sy + hh);
            ctx.moveTo(sx + hh, sy);
            ctx.lineTo(sx + hh, sy + hh);
            ctx.stroke();
            break;

          case _TILE_UI.FLOOR:
            ctx.fillStyle = this.floorColors[(x + y) % this.floorColors.length];
            ctx.fillRect(sx, sy, _TS_UI, _TS_UI);
            // 地板网格纹理
            ctx.fillStyle = 'rgba(50,50,65,0.35)';
            const fs4 = Math.floor(_TS_UI / 4);
            ctx.fillRect(sx + fs4, sy + fs4, 2, 2);
            ctx.fillRect(sx + fs4 * 3, sy + fs4, 2, 2);
            ctx.fillRect(sx + fs4, sy + fs4 * 3, 2, 2);
            ctx.fillRect(sx + fs4 * 3, sy + fs4 * 3, 2, 2);
            // 中心十字（更明显的可行走标记）
            const fsc = Math.floor(_TS_UI / 2);
            ctx.fillStyle = 'rgba(60,60,75,0.25)';
            ctx.fillRect(sx + fsc - 1, sy + 4, 2, _TS_UI - 8);
            ctx.fillRect(sx + 4, sy + fsc - 1, _TS_UI - 8, 2);
            break;

          case _TILE_UI.DOOR:
            // 门框
            ctx.fillStyle = '#4a3020';
            ctx.fillRect(sx, sy, _TS_UI, _TS_UI);
            // 门板
            ctx.fillStyle = this.doorColor;
            ctx.fillRect(sx + 3, sy + 3, _TS_UI - 6, _TS_UI - 6);
            // 门纹理
            ctx.strokeStyle = '#6a4a2a';
            ctx.lineWidth = 1;
            const dm = Math.floor(_TS_UI / 2);
            ctx.beginPath();
            ctx.moveTo(sx + 3, sy + dm);
            ctx.lineTo(sx + _TS_UI - 3, sy + dm);
            ctx.stroke();
            // 门把手
            ctx.fillStyle = '#c0a060';
            ctx.beginPath();
            ctx.arc(sx + _TS_UI - 10, sy + dm, 3, 0, Math.PI * 2);
            ctx.fill();
            // 门光晕
            ctx.fillStyle = 'rgba(200,160,60,0.15)';
            ctx.fillRect(sx + 3, sy + 3, _TS_UI - 6, _TS_UI - 6);
            break;

          case _TILE_UI.FOUNTAIN:
            ctx.fillStyle = '#1a1a28';
            ctx.fillRect(sx, sy, _TS_UI, _TS_UI);
            // 喷泉
            ctx.fillStyle = '#3344aa';
            ctx.beginPath();
            ctx.arc(sx + _TS_UI/2, sy + _TS_UI/2, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#6688ff';
            ctx.beginPath();
            ctx.arc(sx + _TS_UI/2, sy + _TS_UI/2, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#aaccff';
            ctx.font = '16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('♒', sx + _TS_UI/2, sy + _TS_UI/2 + 5);
            break;

          case _TILE_UI.CHEST:
            ctx.fillStyle = this.floorColors[(x + y) % this.floorColors.length];
            ctx.fillRect(sx, sy, _TS_UI, _TS_UI);
            ctx.fillStyle = '#8a6a3a';
            ctx.fillRect(sx + 6, sy + 10, _TS_UI - 12, _TS_UI - 16);
            ctx.fillStyle = '#c0a060';
            ctx.fillRect(sx + 8, sy + 8, _TS_UI - 16, 6);
            ctx.fillStyle = '#ffdd00';
            ctx.font = '16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚜', sx + _TS_UI/2, sy + _TS_UI/2 + 5);
            break;

          case _TILE_UI.STAIRS:
            ctx.fillStyle = '#1a1a28';
            ctx.fillRect(sx, sy, _TS_UI, _TS_UI);
            if (floor < 25) {
              ctx.fillStyle = '#44aa44';
            } else {
              ctx.fillStyle = '#ff4444';
            }
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⬇', sx + _TS_UI/2, sy + _TS_UI/2 + 6);
            break;

          case _TILE_UI.SHOP:
            ctx.fillStyle = this.floorColors[(x + y) % this.floorColors.length];
            ctx.fillRect(sx, sy, _TS_UI, _TS_UI);
            ctx.fillStyle = '#666633';
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🏪', sx + _TS_UI/2, sy + _TS_UI/2 + 6);
            break;

          case _TILE_UI.SHOP_PORTAL:
            // 商店传送门 - 紫色发光效果
            ctx.fillStyle = this.floorColors[(x + y) % this.floorColors.length];
            ctx.fillRect(sx, sy, _TS_UI, _TS_UI);
            // 光环
            ctx.save();
            ctx.shadowColor = '#aa44ff';
            ctx.shadowBlur = 18;
            ctx.fillStyle = '#6633aa';
            ctx.beginPath();
            ctx.arc(sx + _TS_UI/2, sy + _TS_UI/2, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            ctx.fillStyle = '#cc88ff';
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🌀', sx + _TS_UI/2, sy + _TS_UI/2 + 6);
            break;

          case _TILE_UI.RETURN_PORTAL:
            // 返回传送门 - 蓝色发光效果
            ctx.fillStyle = this.floorColors[(x + y) % this.floorColors.length];
            ctx.fillRect(sx, sy, _TS_UI, _TS_UI);
            ctx.save();
            ctx.shadowColor = '#44aaff';
            ctx.shadowBlur = 18;
            ctx.fillStyle = '#3366aa';
            ctx.beginPath();
            ctx.arc(sx + _TS_UI/2, sy + _TS_UI/2, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            ctx.fillStyle = '#88ccff';
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⬆', sx + _TS_UI/2, sy + _TS_UI/2 + 6);
            break;
        }
      }
    }

    // 绘制地面物品
    for (const item of items) {
      if (!item.alive) continue;
      const sx = item.x - camX;
      const sy = item.y - camY;
      if (sx < -50 || sx > _PW + 50 || sy < -50 || sy > _PH + 50) continue;

      ctx.save();
      ctx.shadowColor = '#ffdd00';
      ctx.shadowBlur = 10;
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💎', sx, sy + 6);
      ctx.restore();
    }

    // 绘制怪物
    for (const m of monsters) {
      if (!m.alive) continue;
      const sx = m.x - camX;
      const sy = m.y - camY;
      if (sx < -50 || sx > _PW + 50 || sy < -50 || sy > _PH + 50) continue;

      const radius = m.size * 14;
      const isElite = m.tier === 'elite';

      // 阴影
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + radius + 4, radius * 0.8, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      // 根据怪物ID判断形状
      const monsterId = m.id || '';
      const isUndead = monsterId.startsWith('u_') || monsterId.startsWith('ue') || monsterId.startsWith('ub');
      const isElemental = monsterId.startsWith('e_') || monsterId.startsWith('ee') || monsterId.startsWith('eb');
      const isShadow = monsterId.startsWith('s_') || monsterId.startsWith('se') || monsterId.startsWith('sb');

      // 主体颜色渐变
      const bodyGrad = ctx.createRadialGradient(sx - radius*0.3, sy - radius*0.3, 0, sx, sy, radius);
      bodyGrad.addColorStop(0, lightenColor(m.color, 40));
      bodyGrad.addColorStop(0.6, m.color);
      bodyGrad.addColorStop(1, darkenColor(m.color, 30));

      // 精英/怪物光晕
      if (m.isBoss) {
        ctx.shadowColor = '#ffdd00';
        ctx.shadowBlur = 18;
      } else if (isElite) {
        ctx.shadowColor = '#ff8844';
        ctx.shadowBlur = 10;
      }

      ctx.fillStyle = bodyGrad;

      if (isUndead) {
        // 亡灵系 — 菱形/骨感轮廓
        this.drawDiamondShape(ctx, sx, sy, radius);
      } else if (isElemental) {
        // 元素系 — 六边形
        this.drawHexShape(ctx, sx, sy, radius);
      } else if (isShadow) {
        // 暗影系 — 倒三角/尖锐
        this.drawSpikeShape(ctx, sx, sy, radius);
      } else {
        // 默认 — 圆形
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 边框
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      if (m.isBoss) {
        ctx.strokeStyle = '#ffdd00';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ffdd00';
        ctx.shadowBlur = 8;
      } else if (isElite) {
        ctx.strokeStyle = '#ff8844';
        ctx.lineWidth = 2;
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 1;
      }

      if (isUndead) {
        this.drawDiamondShape(ctx, sx, sy, radius, true);
      } else if (isElemental) {
        this.drawHexShape(ctx, sx, sy, radius, true);
      } else if (isShadow) {
        this.drawSpikeShape(ctx, sx, sy, radius, true);
      } else {
        ctx.stroke();
      }
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      // 眼睛
      this.drawMonsterEyes(ctx, sx, sy, radius, m);

      // 名字 / 等级标记
      if (m.isBoss) {
        ctx.fillStyle = '#ffdd00';
        ctx.font = 'bold 13px "Courier New"';
        ctx.textAlign = 'center';
        ctx.fillText('👑 ' + m.name, sx, sy - radius - 12);
      } else if (isElite) {
        ctx.fillStyle = '#ff8844';
        ctx.font = 'bold 10px "Courier New"';
        ctx.textAlign = 'center';
        ctx.fillText('★ ' + m.name, sx, sy - radius - 8);
      }

      // BOSS血条
      if (m.isBoss) {
        this.drawHealthBar(sx - 30, sy - radius - 24, 60, 5, m.hp, m.maxHP, '#ff4444', '#440000');
      }

      ctx.restore();
    }

    // 绘制英雄
    if (hero.alive) {
      const sx = hero.x - camX;
      const sy = hero.y - camY;
      const radius = 16;

      // 阴影
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + radius + 6, radius * 0.8, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 光晕
      ctx.save();
      ctx.shadowColor = hero.color;
      ctx.shadowBlur = 15;

      // 主体渐变
      const heroGrad = ctx.createRadialGradient(sx - 4, sy - 4, 0, sx, sy, radius);
      heroGrad.addColorStop(0, lightenColor(hero.color, 60));
      heroGrad.addColorStop(0.5, hero.color);
      heroGrad.addColorStop(1, darkenColor(hero.color, 25));
      ctx.fillStyle = heroGrad;

      // 根据职业绘制不同形状
      if (hero.classId === 'warrior') {
        // 战士 — 盾形（宽体）
        ctx.beginPath();
        ctx.moveTo(sx, sy - radius);
        ctx.lineTo(sx + radius * 0.85, sy - radius * 0.55);
        ctx.lineTo(sx + radius * 0.7, sy + radius * 0.3);
        ctx.lineTo(sx + radius * 0.3, sy + radius * 0.65);
        ctx.lineTo(sx - radius * 0.3, sy + radius * 0.65);
        ctx.lineTo(sx - radius * 0.7, sy + radius * 0.3);
        ctx.lineTo(sx - radius * 0.85, sy - radius * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (hero.classId === 'ranger') {
        // 游侠 — 箭头形（锐利）
        ctx.beginPath();
        ctx.moveTo(sx, sy - radius * 1.1);
        ctx.lineTo(sx + radius * 0.55, sy - radius * 0.2);
        ctx.lineTo(sx + radius * 0.35, sy + radius * 0.1);
        ctx.lineTo(sx + radius * 0.6, sy + radius * 0.65);
        ctx.lineTo(sx, sy + radius * 0.4);
        ctx.lineTo(sx - radius * 0.6, sy + radius * 0.65);
        ctx.lineTo(sx - radius * 0.35, sy + radius * 0.1);
        ctx.lineTo(sx - radius * 0.55, sy - radius * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // 法师 — 菱形（尖顶帽+长袍）
        ctx.beginPath();
        ctx.moveTo(sx, sy - radius * 1.25);
        ctx.lineTo(sx + radius * 0.2, sy - radius * 0.7);
        ctx.lineTo(sx + radius * 0.55, sy - radius * 0.3);
        ctx.lineTo(sx + radius * 0.65, sy + radius * 0.3);
        ctx.lineTo(sx + radius * 0.35, sy + radius * 0.7);
        ctx.lineTo(sx - radius * 0.35, sy + radius * 0.7);
        ctx.lineTo(sx - radius * 0.65, sy + radius * 0.3);
        ctx.lineTo(sx - radius * 0.55, sy - radius * 0.3);
        ctx.lineTo(sx - radius * 0.2, sy - radius * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.restore();

      // 眼睛
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(sx - 5, sy - 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + 5, sy - 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(sx - 3, sy - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + 7, sy - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // 护盾指示
      if (hero.shield > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(100, 200, 255, 0.6)';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#4488ff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(sx, sy, radius + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 当前装备指示
      if (hero.equipment.weapon) {
        ctx.strokeStyle = '#ddd';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx + 12, sy - 10);
        ctx.lineTo(sx + 26, sy - 22);
        ctx.stroke();
      }
      if (hero.equipment.offhand) {
        ctx.strokeStyle = '#ddd';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx - 12, sy - 10);
        ctx.lineTo(sx - 26, sy - 22);
        ctx.stroke();
      }
    }

    // 绘制伤害数字和粒子
    combat.draw(ctx, camX, camY);

    // 最小地图
    this.drawMiniMap(ctx, mapData, hero, monsters, _PW - 130, 10, 120);
  }

  // 小地图
  drawMiniMap(ctx, mapData, hero, monsters, x, y, size) {
    const mapW = mapData[0].length;
    const mapH = mapData.length;
    const cellSize = Math.min(size / mapW, size / mapH);
    const drawW = mapW * cellSize;
    const drawH = mapH * cellSize;

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 2, y - 2, drawW + 4, drawH + 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 2, y - 2, drawW + 4, drawH + 4);

    for (let my = 0; my < mapH; my++) {
      for (let mx = 0; mx < mapW; mx++) {
        const tile = mapData[my][mx];
        const px = x + mx * cellSize;
        const py = y + my * cellSize;

        if (tile === _TILE_UI.WALL || tile === _TILE_UI.BOSS_WALL || tile === _TILE_UI.ROOM_WALL) {
          ctx.fillStyle = '#2a2a3a';
          ctx.fillRect(px, py, cellSize, cellSize);
        } else if (tile === _TILE_UI.FLOOR || tile === _TILE_UI.DOOR) {
          ctx.fillStyle = '#1a1a28';
          ctx.fillRect(px, py, cellSize, cellSize);
        } else if (tile === _TILE_UI.STAIRS) {
          // 小地图不显示楼梯位置——靠玩家自行探索
          ctx.fillStyle = '#1a1a28';
          ctx.fillRect(px, py, cellSize, cellSize);
        } else if (tile === _TILE_UI.FOUNTAIN) {
          ctx.fillStyle = '#4466cc';
          ctx.fillRect(px, py, cellSize, cellSize);
        } else if (tile === _TILE_UI.CHEST) {
          ctx.fillStyle = '#c0a000';
          ctx.fillRect(px, py, cellSize, cellSize);
        } else if (tile === _TILE_UI.SHOP || tile === _TILE_UI.SHOP_PORTAL) {
          ctx.fillStyle = '#8866aa';
          ctx.fillRect(px, py, cellSize, cellSize);
        }
      }
    }

    // 怪物点
    for (const m of monsters) {
      if (!m.alive) continue;
      const mmx = x + (m.x / _TS_UI) * cellSize;
      const mmy = y + (m.y / _TS_UI) * cellSize;
      ctx.fillStyle = m.isBoss ? '#ff4444' : '#ff8844';
      ctx.fillRect(mmx - 1, mmy - 1, 3, 3);
    }

    // 英雄点
    const hx = x + (hero.x / _TS_UI) * cellSize;
    const hy = y + (hero.y / _TS_UI) * cellSize;
    ctx.fillStyle = '#44ff44';
    ctx.beginPath();
    ctx.arc(hx, hy, 2, 0, Math.PI * 2);
    ctx.fill();

    // 视野框
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      x + (this.cameraX / _TS_UI) * cellSize,
      y + (this.cameraY / _TS_UI) * cellSize,
      (_PW / _TS_UI) * cellSize,
      (_PH / _TS_UI) * cellSize
    );
  }

  // 绘制小血条
  drawHealthBar(x, y, w, h, current, max, fg, bg) {
    const ctx = this.ctx;
    ctx.fillStyle = bg || '#333';
    ctx.fillRect(x, y, w, h);
    const pct = Math.max(0, current / max);
    ctx.fillStyle = fg || '#44cc44';
    ctx.fillRect(x, y, w * pct, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  }

  // 菱形（亡灵系怪物）
  drawDiamondShape(ctx, cx, cy, r, strokeOnly = false) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.85, cy);
    ctx.lineTo(cx, cy + r * 0.75);
    ctx.lineTo(cx - r * 0.85, cy);
    ctx.closePath();
    if (strokeOnly) ctx.stroke(); else ctx.fill();
  }

  // 六边形（元素系怪物）
  drawHexShape(ctx, cx, cy, r, strokeOnly = false) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const px = cx + Math.cos(angle) * r * 0.9;
      const py = cy + Math.sin(angle) * r * 0.9;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (strokeOnly) ctx.stroke(); else ctx.fill();
  }

  // 尖刺/倒三角（暗影系怪物）
  drawSpikeShape(ctx, cx, cy, r, strokeOnly = false) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.7, cy + r * 0.3);
    ctx.lineTo(cx + r * 0.3, cy + r * 0.7);
    ctx.lineTo(cx - r * 0.3, cy + r * 0.7);
    ctx.lineTo(cx - r * 0.7, cy + r * 0.3);
    ctx.closePath();
    // 额外尖刺
    ctx.moveTo(cx, cy - r * 1.1);
    ctx.lineTo(cx + r * 0.2, cy - r * 0.5);
    ctx.lineTo(cx - r * 0.2, cy - r * 0.5);
    ctx.closePath();
    ctx.moveTo(cx + r * 0.9, cy + r * 0.1);
    ctx.lineTo(cx + r * 0.5, cy - r * 0.1);
    ctx.lineTo(cx + r * 0.6, cy + r * 0.4);
    ctx.closePath();
    ctx.moveTo(cx - r * 0.9, cy + r * 0.1);
    ctx.lineTo(cx - r * 0.5, cy - r * 0.1);
    ctx.lineTo(cx - r * 0.6, cy + r * 0.4);
    ctx.closePath();
    if (strokeOnly) ctx.stroke(); else ctx.fill();
  }

  // 怪物眼睛绘制（根据类型有所不同）
  drawMonsterEyes(ctx, cx, cy, r, m) {
    const monsterId = m.id || '';
    const isUndead = monsterId.startsWith('u_') || monsterId.startsWith('ue') || monsterId.startsWith('ub');
    const isElemental = monsterId.startsWith('e_') || monsterId.startsWith('ee') || monsterId.startsWith('eb');
    const isShadow = monsterId.startsWith('s_') || monsterId.startsWith('se') || monsterId.startsWith('sb');

    if (isShadow) {
      // 暗影系 — 发光单眼/裂隙眼
      ctx.fillStyle = '#ff4444';
      ctx.shadowColor = '#ff0000';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.05, r * 0.3, r * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (isUndead) {
      // 亡灵系 — 空洞眼窝
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(cx - r * 0.3, cy - r * 0.1, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + r * 0.3, cy - r * 0.1, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      // 眼窝光点
      ctx.fillStyle = m.isBoss ? '#ff4444' : '#88ff88';
      ctx.beginPath();
      ctx.arc(cx - r * 0.28, cy - r * 0.12, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + r * 0.32, cy - r * 0.12, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 默认 — 圆眼
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cx - r * 0.3, cy - r * 0.1, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + r * 0.3, cy - r * 0.1, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(cx - r * 0.25, cy - r * 0.08, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + r * 0.35, cy - r * 0.08, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// === HUD渲染（HTML覆盖层） ===
class HUD {
  static update(hero, floor, currentRoom) {
    const hud = document.getElementById('hud');
    if (!hud) return;

    // 安全获取数值
    const safeNumber = (val, fallback) => {
      const n = Number(val);
      return isNaN(n) ? fallback : n;
    };

    // HP条
    const maxHP = safeNumber(hero.getMaxHP ? hero.getMaxHP() : 1, 1);
    const hpVal = safeNumber(hero.hp, maxHP);
    const hpPct = Math.max(0, (hpVal / maxHP) * 100);
    const hpFill = document.getElementById('hp-fill');
    const hpText = document.getElementById('hp-text');
    if (hpFill) hpFill.style.width = Math.min(100, hpPct) + '%';
    if (hpText) hpText.textContent = `${Math.floor(hpVal)} / ${maxHP}`;

    // 护盾
    const shieldEl = document.getElementById('shield-display');
    if (shieldEl) {
      if (hero.shield > 0) {
        shieldEl.textContent = `🛡️ ${Math.floor(hero.shield)}`;
        shieldEl.style.display = 'inline';
      } else {
        shieldEl.style.display = 'none';
      }
    }

    // 经验条
    const expPct = (hero.exp / hero.expToNext) * 100;
    const expFill = document.getElementById('exp-fill');
    if (expFill) expFill.style.width = Math.min(100, expPct) + '%';

    // 等级
    const levelEl = document.getElementById('level-text');
    if (levelEl) levelEl.textContent = `Lv.${hero.level}`;

    // 金币/魂晶
    const goldEl = document.getElementById('gold-text');
    const soulEl = document.getElementById('soul-text');
    if (goldEl) goldEl.textContent = `💰 ${hero.gold}`;
    if (soulEl) soulEl.textContent = `💎 ${hero.souls}`;

    // 层数
    const floorEl = document.getElementById('floor-text');
    if (floorEl) {
      if (typeof getFloorType === 'function' && typeof currentFloor !== 'undefined') {
        const ft = getFloorType(currentFloor);
        const seriesInfo = (typeof getCurrentSeries === 'function' && getCurrentSeries())
          ? ` [${getCurrentSeries().name}]` : '';
        if (ft === 'shop') {
          floorEl.textContent = '🏪 商店楼层';
        } else if (ft === 'elite') {
          floorEl.textContent = `💀 第 ${floor} 层 · 精英${seriesInfo}`;
        } else if (ft === 'boss') {
          floorEl.textContent = `👹 第 ${floor} 层 · BOSS${seriesInfo}`;
        } else if (ft === 'rest') {
          floorEl.textContent = `🏨 第 ${floor} 层 · 修整`;
        } else {
          floorEl.textContent = `第 ${floor} 层${seriesInfo}`;
        }
      } else {
        floorEl.textContent = `第 ${floor} 层`;
      }
    }

    // 房间类型
    const roomEl = document.getElementById('room-type');
    if (roomEl && currentRoom) {
      const roomNames = {
        combat: '⚔️ 战斗', treasure: '🎁 宝箱', fountain: '💧 恢复泉',
        shop: '🏪 商店', boss: '👹 BOSS', start: '🚪 入口',
        elite: '💀 精英', rest: '🏨 修整',
      };
      roomEl.textContent = roomNames[currentRoom.type] || '';
    }

    // 属性点按钮
    const statBtn = document.getElementById('stat-btn');
    const statCount = document.getElementById('stat-count');
    if (statBtn) {
      if (hero.statPoints > 0) {
        statBtn.style.display = 'inline-block';
        if (statCount) statCount.textContent = hero.statPoints;
      } else {
        statBtn.style.display = 'none';
      }
    }

    // 技能树按钮（始终显示）
    const skillBtn = document.getElementById('skill-btn');
    if (skillBtn) {
      skillBtn.style.display = 'inline-block';
    }

    // 祝福图标
    const blessingEl = document.getElementById('blessing-icons');
    if (blessingEl) {
      if (hero.blessings.length > 0) {
        const names = hero.blessings.map(id => {
          const b = (window.BLESSINGS || BLESSINGS).find(b => b.id === id);
          return b ? b.icon : '✨';
        });
        blessingEl.textContent = names.join(' ');
        blessingEl.style.display = 'inline';
      } else {
        blessingEl.style.display = 'none';
      }
    }

    // 快捷物品栏
    HUD.updateHotbar(hero);
  }

  // 渲染快捷物品栏
  static updateHotbar(hero) {
    const container = document.getElementById('hotbar-items');
    if (!container) return;

    // 最多显示10个物品
    const displayItems = hero.inventory.slice(0, 10);

    // 统计数量（用于消耗品）
    const countMap = new Map();
    for (const item of hero.inventory) {
      const key = item.id || item.name;
      if (item.type === 'equipment') continue; // 装备不计重复
      countMap.set(key, (countMap.get(key) || 0) + 1);
    }

    let html = '';
    for (let i = 0; i < 10; i++) {
      const item = displayItems[i];
      if (item) {
        const isEquip = item.type === 'equipment';
        const key = item.id || item.name;
        const count = countMap.get(key) || 0;
        html += `<div class="hotbar-slot" data-idx="${i}" title="${item.name}">`;
        html += item.icon || '📦';
        if (!isEquip && count > 1) {
          html += `<span class="hotbar-slot-count">${count}</span>`;
        }
        html += `</div>`;
      } else {
        html += `<div class="hotbar-slot" style="opacity:0.3"></div>`;
      }
    }

    container.innerHTML = html;

    // 点击物品栏打开背包
    container.querySelectorAll('.hotbar-slot').forEach(slot => {
      slot.addEventListener('click', () => {
        if (gameState === GameState.PLAYING) {
          toggleInventory();
        }
      });
    });
  }
}

// === 主菜单UI ===
class MainMenu {
  static show(container, talentManager) {
    const hasSave = SaveManager.hasSave();
    const saveInfo = SaveManager.getSaveInfo();

    container.innerHTML = `
      <div class="menu-overlay">
        <div class="menu-panel">
          <h1 class="game-title">深渊回响</h1>
          <p class="game-subtitle">Echo of the Abyss</p>
          <div class="menu-divider"></div>
          <div class="menu-buttons">
            <button id="newGameBtn" class="btn-glow">新游戏</button>
            ${hasSave ? `
              <button id="continueBtn" class="btn-glow">
                继续游戏
                <span class="save-info">${saveInfo.className} Lv.${saveInfo.level} · 第${saveInfo.floor}层</span>
              </button>
            ` : ''}
            <button id="talentBtn" class="btn-glow">天赋树 (${talentManager.totalSouls}💎)</button>
            <button id="skillsBtn" class="btn-glow">⭐ 技能树</button>
            <button id="settingsBtn" class="btn-glow">设置</button>
          </div>
          <div class="menu-footer">WASD移动 · 自动攻击 · 鼠标点击使用道具</div>
        </div>
      </div>
    `;

    return {
      newGame: document.getElementById('newGameBtn'),
      continue: document.getElementById('continueBtn'),
      talent: document.getElementById('talentBtn'),
      skills: document.getElementById('skillsBtn'),
      settings: document.getElementById('settingsBtn'),
    };
  }
}

// === 属性分配UI ===
class StatAllocationUI {
  static show(container, hero, onDone) {
    const render = () => {
      const cls = window.CLASSES || CLASSES;
      const hpBonus = cls[hero.classId] ? (hero.level - 1) * cls[hero.classId].hpPerLevel : 0;
      const atkBonus = cls[hero.classId] ? (hero.level - 1) * cls[hero.classId].atkPerLevel : 0;
      const defBonus = cls[hero.classId] ? (hero.level - 1) * cls[hero.classId].defPerLevel : 0;

      const hpCost = hero.getStatUpgradeCost('hp');
      const atkCost = hero.getStatUpgradeCost('attack');
      const defCost = hero.getStatUpgradeCost('defense');
      const bpCost = hero.getStatUpgradeCost('backpack');

      const hpLv = hero.statLevels['hp'] || 0;
      const atkLv = hero.statLevels['attack'] || 0;
      const defLv = hero.statLevels['defense'] || 0;
      const bpLv = hero.statLevels['backpack'] || 0;

      container.innerHTML = `
        <div class="stat-overlay">
          <div class="stat-panel">
            <h2>📊 属性分配 — <span style="color:#44ddff;">Lv.${hero.level}</span> (剩余: <span class="stat-points-count">${hero.statPoints}</span>)</h2>
            <div class="stat-row">
              <span>❤️ HP Lv.${hpLv}: ${hero.baseHP} (+${hpBonus}) <span class="stat-cost">消耗${hpCost}点</span></span>
              <button class="stat-btn stat-btn-small" data-stat="hp" ${hero.statPoints >= hpCost ? '' : 'disabled'}>${hpCost}点+</button>
            </div>
            <div class="stat-row">
              <span>⚔️ 攻击 Lv.${atkLv}: ${hero.baseAttack} (+${atkBonus}) <span class="stat-cost">消耗${atkCost}点</span></span>
              <button class="stat-btn stat-btn-small" data-stat="attack" ${hero.statPoints >= atkCost ? '' : 'disabled'}>${atkCost}点+</button>
            </div>
            <div class="stat-row">
              <span>🛡️ 防御 Lv.${defLv}: ${hero.baseDefense} (+${defBonus}) <span class="stat-cost">消耗${defCost}点</span></span>
              <button class="stat-btn stat-btn-small" data-stat="defense" ${hero.statPoints >= defCost ? '' : 'disabled'}>${defCost}点+</button>
            </div>
            <div class="stat-row">
              <span>🎒 背包容量 Lv.${bpLv}: ${hero.maxInventorySize} <span class="stat-cost">扩容+4消耗${bpCost}点</span></span>
              <button class="stat-btn stat-btn-small" data-stat="backpack" ${hero.statPoints >= bpCost ? '' : 'disabled'}>${bpCost}点+</button>
            </div>
            <button id="statDone" class="btn-glow">完成</button>
          </div>
        </div>
      `;

      const doAllocate = (stat) => {
        const cost = hero.getStatUpgradeCost(stat);
        if (hero.statPoints < cost) return;
        hero.statPoints -= cost;
        hero.statLevels[stat] = (hero.statLevels[stat] || 0) + 1;
        const oldMaxHP = hero.getMaxHP();
        switch (stat) {
          case 'hp': hero.baseHP += 8; break;
          case 'attack': hero.baseAttack += 2; break;
          case 'defense': hero.baseDefense += 2; break;
          case 'backpack': hero.expandBackpack(); break;
        }
        // 只恢复因最大HP提升而增加的差值，而非回满血
        const newMaxHP = hero.getMaxHP();
        const hpDiff = Math.max(0, newMaxHP - oldMaxHP);
        hero.hp = Math.min(newMaxHP, hero.hp + hpDiff);
        if (hero.statPoints <= 0) {
          container.innerHTML = '';
          if (onDone) onDone();
        } else {
          render();
        }
        HUD.update(hero, currentFloor, null);
      };

      const bindEvents = () => {
        container.querySelectorAll('.stat-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const stat = btn.dataset.stat;
            doAllocate(stat);
          });
        });
        container.querySelector('#statDone').addEventListener('click', () => {
          container.innerHTML = '';
          if (onDone) onDone();
        });
      };

      bindEvents();
    };

    render();
  }
}

// === 游戏结束界面 ===
class GameOverUI {
  static show(container, hero, floor, talentManager) {
    // 获得魂晶（按实际获取）
    const soulsEarned = hero.souls;
    talentManager.totalSouls += soulsEarned;
    talentManager.save();

    container.innerHTML = `
      <div class="gameover-overlay">
        <div class="gameover-panel">
          <h1 class="gameover-title">深渊陨落</h1>
          <div class="gameover-stats">
            <div>到达层数: <span>${floor}</span></div>
            <div>击杀怪物: <span>${hero.totalKills}</span></div>
            <div>英雄等级: <span>${hero.level}</span></div>
            <div>获得魂晶: <span class="soul-gain">+${soulsEarned} 💎</span></div>
          </div>
          <p class="gameover-hint">你的灵魂已回归，但深渊永存...</p>
          <div class="gameover-buttons">
            <button id="returnMenuBtn" class="btn-glow">返回主菜单</button>
            <button id="talentAfterBtn" class="btn-glow">天赋树</button>
          </div>
        </div>
      </div>
    `;

    return {
      menu: container.querySelector('#returnMenuBtn'),
      talent: container.querySelector('#talentAfterBtn'),
    };
  }
}

// === 商店UI ===
class ShopUI {
  static show(container, shopItems, hero, onClose) {
    let shopFilter = 'all'; // 'all' | 'equipment' | 'consumable'
    let shopSort = 'default'; // 'default' | 'price_asc' | 'price_desc' | 'rarity'
    let invFilter = 'all'; // 'all' | 'equipment' | 'consumable'
    let invSort = 'default'; // 'default' | 'price_desc' | 'rarity'

    const rarityOrder = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, ancient: 5 };

    const getFilteredSortedShop = () => {
      let items = shopItems.filter(item => item !== null);
      if (shopFilter === 'equipment') items = items.filter(i => i.type === 'equipment');
      if (shopFilter === 'consumable') items = items.filter(i => i.type !== 'equipment');
      if (shopSort === 'price_asc') items.sort((a, b) => a.price - b.price);
      if (shopSort === 'price_desc') items.sort((a, b) => b.price - a.price);
      if (shopSort === 'rarity') items.sort((a, b) => (rarityOrder[b.rarity] || 0) - (rarityOrder[a.rarity] || 0));
      return items;
    };

    const getFilteredSortedInv = () => {
      let items = hero.inventory.map((item, idx) => ({ item, idx }));
      if (invFilter === 'equipment') items = items.filter(i => i.item.type === 'equipment');
      if (invFilter === 'consumable') items = items.filter(i => i.item.type !== 'equipment');
      if (invSort === 'price_desc') items.sort((a, b) => b.item.price - a.item.price);
      if (invSort === 'rarity') items.sort((a, b) => (rarityOrder[b.item.rarity] || 0) - (rarityOrder[a.item.rarity] || 0));
      return items;
    };

    const render = () => {
      const filteredShop = getFilteredSortedShop();
      const filteredInv = getFilteredSortedInv();

      container.innerHTML = `
        <div class="shop-overlay">
          <div class="shop-panel">
            <h1 class="shop-title">🏪 商店</h1>
            <div class="shop-gold">💰 ${hero.gold}</div>
            <div class="shop-toolbar">
              <div class="filter-group">
                <label>筛选：</label>
                <select id="shopFilter" class="filter-select">
                  <option value="all" ${shopFilter === 'all' ? 'selected' : ''}>全部</option>
                  <option value="equipment" ${shopFilter === 'equipment' ? 'selected' : ''}>装备</option>
                  <option value="consumable" ${shopFilter === 'consumable' ? 'selected' : ''}>消耗品</option>
                </select>
                <label>排序：</label>
                <select id="shopSort" class="filter-select">
                  <option value="default" ${shopSort === 'default' ? 'selected' : ''}>默认</option>
                  <option value="price_asc" ${shopSort === 'price_asc' ? 'selected' : ''}>价格↑</option>
                  <option value="price_desc" ${shopSort === 'price_desc' ? 'selected' : ''}>价格↓</option>
                  <option value="rarity" ${shopSort === 'rarity' ? 'selected' : ''}>稀有度</option>
                </select>
              </div>
            </div>
            <div class="shop-items">
              ${filteredShop.map(item => {
                const canBuy = hero.gold >= item.price;
                const clsReq = item.classRequirement;
                const classMatch = !clsReq || clsReq === hero.classId;
                const clsName = clsReq ? (window.CLASSES[clsReq]?.name || clsReq) : '';
                const origIdx = shopItems.indexOf(item);
                return `
                  <div class="shop-item ${canBuy && classMatch ? 'buyable' : 'too-expensive'}" data-index="${origIdx}">
                    <div class="shop-item-icon">${item.icon || '📦'}</div>
                    <div class="shop-item-info">
                      <div class="shop-item-name">${item.name}${clsReq ? ` <span class="shop-class-tag ${classMatch ? 'match' : 'blocked'}">${clsName}专属</span>` : ''}</div>
                      <div class="shop-item-desc">${item.desc || equipStatString(item.stat) || ''}</div>
                    </div>
                    <div class="shop-item-price">💰 ${item.price}</div>
                    <button class="shop-buy-btn" ${canBuy && classMatch ? '' : 'disabled'}>${classMatch ? '购买' : '职业不符'}</button>
                  </div>
                `;
              }).join('')}
              ${filteredShop.length === 0 ? '<p style="color:#666;text-align:center">无符合条件的商品</p>' : ''}
            </div>
            <div class="inventory-section">
              <div class="inv-section-header">
                <h3>出售背包物品</h3>
                <div class="filter-group">
                  <label>筛选：</label>
                  <select id="invFilter" class="filter-select">
                    <option value="all" ${invFilter === 'all' ? 'selected' : ''}>全部</option>
                    <option value="equipment" ${invFilter === 'equipment' ? 'selected' : ''}>装备</option>
                    <option value="consumable" ${invFilter === 'consumable' ? 'selected' : ''}>消耗品</option>
                  </select>
                  <label>排序：</label>
                  <select id="invSort" class="filter-select">
                    <option value="default" ${invSort === 'default' ? 'selected' : ''}>默认</option>
                    <option value="price_desc" ${invSort === 'price_desc' ? 'selected' : ''}>价格↓</option>
                    <option value="rarity" ${invSort === 'rarity' ? 'selected' : ''}>稀有度</option>
                  </select>
                </div>
                <button id="sellAllBtn" class="btn-sell-all">💰 一键出售全部</button>
              </div>
              <div class="inv-items">
                ${filteredInv.map(({ item, idx }) => `
                  <div class="inv-sell-item" data-inv="${idx}">
                    <span>${item.icon || '📦'} ${item.name}${item.rarity ? ` <span class="rarity-tag ${item.rarity}">${item.rarity}</span>` : ''}</span>
                    <span class="sell-price">售价: 💰${Math.floor(item.price * 0.4)}</span>
                  </div>
                `).join('')}
                ${filteredInv.length === 0 ? '<p style="color:#666">背包为空</p>' : ''}
              </div>
            </div>
            <button id="closeShop" class="btn-glow">离开商店</button>
          </div>
        </div>
      `;

      // 商店筛选/排序
      container.querySelector('#shopFilter').addEventListener('change', (e) => {
        shopFilter = e.target.value;
        render();
      });
      container.querySelector('#shopSort').addEventListener('change', (e) => {
        shopSort = e.target.value;
        render();
      });

      // 背包筛选/排序
      container.querySelector('#invFilter').addEventListener('change', (e) => {
        invFilter = e.target.value;
        render();
      });
      container.querySelector('#invSort').addEventListener('change', (e) => {
        invSort = e.target.value;
        render();
      });

      // 一键出售
      container.querySelector('#sellAllBtn').addEventListener('click', () => {
        if (hero.inventory.length === 0) return;
        const totalValue = hero.inventory.reduce((sum, item) => sum + Math.floor(item.price * 0.4), 0);
        if (confirm(`确定出售背包中全部 ${hero.inventory.length} 件物品？\n总计获得 💰${totalValue}`)) {
          hero.gold += totalValue;
          hero.inventory = [];
          render();
          HUD.update(hero, currentFloor, null);
        }
      });

      // 购买
      container.querySelectorAll('.shop-buy-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.closest('.shop-item').dataset.index);
          const item = shopItems[idx];
          if (!item || hero.gold < item.price) return;
          if (item.classRequirement && item.classRequirement !== hero.classId) {
            alert(`【${item.name}】仅限${window.CLASSES[item.classRequirement]?.name || item.classRequirement}职业使用，无法购买！`);
            return;
          }
          hero.gold -= item.price;
          if (hero.inventory.length >= hero.maxInventorySize) {
            alert('背包已满！');
            hero.gold += item.price;
            return;
          }
          hero.inventory.push(item);
          shopItems[idx] = null;
          render();
          HUD.update(hero, currentFloor, null);
        });
      });

      // 出售
      container.querySelectorAll('.inv-sell-item').forEach(el => {
        el.addEventListener('click', () => {
          const idx = parseInt(el.dataset.inv);
          const item = hero.inventory[idx];
          if (!item) return;
          const sellPrice = Math.floor(item.price * 0.4);
          hero.gold += sellPrice;
          hero.inventory.splice(idx, 1);
          render();
          HUD.update(hero, currentFloor, null);
        });
      });

      container.querySelector('#closeShop').addEventListener('click', onClose);
    };
    render();
  }
}

// === 通关界面 ===
class FloorClearUI {
  static show(container, floor, monsters, hero) {
    const totalGold = monsters.reduce((sum, m) => {
      if (!m.alive && m.hp <= 0) {
        return sum + m.getGoldDrop();
      }
      return sum;
    }, 0);

    container.innerHTML = `
      <div class="clear-overlay">
        <div class="clear-panel">
          <h1 class="clear-title">🎉 房间已清理</h1>
          <p>击败了 ${monsters.filter(m => !m.alive).length} 个敌人</p>
          <button id="nextFloorBtn" class="btn-glow">前往下一层</button>
        </div>
      </div>
    `;
  }
}

// === 工具函数 ===
function lightenColor(hex, amt) {
  let r = parseInt(hex.slice(1, 3), 16);
  let g = parseInt(hex.slice(3, 5), 16);
  let b = parseInt(hex.slice(5, 7), 16);
  r = Math.min(255, r + amt);
  g = Math.min(255, g + amt);
  b = Math.min(255, b + amt);
  return `rgb(${r},${g},${b})`;
}

// === 道具栏UI ===
class InventoryUI {
  static show(container, hero, onClose) {
    let invFilter = 'all'; // 'all' | 'equipment' | 'consumable'
    let invSort = 'default'; // 'default' | 'rarity' | 'name'

    const rarityOrder = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, ancient: 5 };

    const getFilteredSortedInv = () => {
      let items = hero.inventory.map((item, idx) => ({ item, idx }));
      if (invFilter === 'equipment') items = items.filter(i => i.item.type === 'equipment');
      if (invFilter === 'consumable') items = items.filter(i => i.item.type !== 'equipment');
      if (invSort === 'rarity') items.sort((a, b) => (rarityOrder[b.item.rarity] || 0) - (rarityOrder[a.item.rarity] || 0));
      if (invSort === 'name') items.sort((a, b) => (a.item.name || '').localeCompare(b.item.name || ''));
      return items;
    };

    const render = () => {
      const filteredInv = getFilteredSortedInv();

      container.innerHTML = `
        <div class="inv-overlay">
          <div class="inv-panel">
            <h1 class="inv-title">背包 (${hero.inventory.length}/${hero.maxInventorySize})</h1>
            <div class="inv-toolbar">
              <div class="filter-group">
                <label>筛选：</label>
                <select id="invFilter" class="filter-select">
                  <option value="all" ${invFilter === 'all' ? 'selected' : ''}>全部</option>
                  <option value="equipment" ${invFilter === 'equipment' ? 'selected' : ''}>装备</option>
                  <option value="consumable" ${invFilter === 'consumable' ? 'selected' : ''}>消耗品</option>
                </select>
                <label>排序：</label>
                <select id="invSort" class="filter-select">
                  <option value="default" ${invSort === 'default' ? 'selected' : ''}>默认</option>
                  <option value="rarity" ${invSort === 'rarity' ? 'selected' : ''}>稀有度</option>
                  <option value="name" ${invSort === 'name' ? 'selected' : ''}>名称</option>
                </select>
              </div>
              <button id="equipAllBtn" class="btn-equip-all">⚡ 一键装备最优</button>
            </div>
            <div class="inv-grid">
              ${filteredInv.map(({ item, idx }) => `
                <div class="inv-slot" data-idx="${idx}">
                  <div class="inv-slot-icon">${item.icon || '📦'}</div>
                  <div class="inv-slot-name">${item.name}</div>
                  <div class="inv-slot-desc">${item.desc || equipStatString(item.stat) || ''}</div>
                  ${item.type === 'equipment' ? `<div class="inv-slot-rarity ${item.rarity}">${item.rarity}</div>` : ''}
                  ${item.classRequirement ? `<div class="inv-slot-class ${item.classRequirement === hero.classId ? 'match' : 'blocked'}">${window.CLASSES[item.classRequirement]?.name || item.classRequirement}专属</div>` : ''}
                  <button class="inv-use-btn" data-idx="${idx}">${item.type === 'equipment' ? '装备' : '使用'}</button>
                  <button class="inv-drop-btn" data-idx="${idx}">丢弃</button>
                </div>
              `).join('')}
              ${filteredInv.length === 0 ? '<p class="inv-empty">背包为空</p>' : ''}
            </div>
            <div class="equip-section">
              <h3>装备栏</h3>
              <div class="equip-grid">
                ${EQUIP_SLOTS.map(slot => {
                  const eq = hero.equipment[slot];
                  return `
                    <div class="equip-slot" data-slot="${slot}">
                      <div class="equip-slot-name">${SLOT_NAMES[slot]}</div>
                      ${eq ? `
                        <div class="equip-item ${eq.rarity}">
                          <span>${eq.icon} ${eq.name}</span>
                          <span class="equip-stat">${equipStatString(eq.stat)}</span>
                          <button class="equip-unequip" data-slot="${slot}">卸下</button>
                        </div>
                      ` : '<div class="equip-empty">空</div>'}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
            <button id="closeInv" class="btn-glow">关闭</button>
          </div>
        </div>
      `;

      // 筛选/排序
      container.querySelector('#invFilter').addEventListener('change', (e) => {
        invFilter = e.target.value;
        render();
      });
      container.querySelector('#invSort').addEventListener('change', (e) => {
        invSort = e.target.value;
        render();
      });

      // 一键装备最优
      container.querySelector('#equipAllBtn').addEventListener('click', () => {
        const equipItems = hero.inventory.filter(i => i.type === 'equipment');
        if (equipItems.length === 0) {
          alert('背包中没有装备！');
          return;
        }

        let equippedCount = 0;
        // 对每个装备槽，找到最优装备
        for (const slot of EQUIP_SLOTS) {
          const candidates = equipItems.filter(i => i.slot === slot);
          if (candidates.length === 0) continue;

          // 按"总属性评分"排序（稀有度加权）
          const scored = candidates.map(item => {
            let score = 0;
            if (item.stat) {
              score += (item.stat.attack || 0) * 2;
              score += (item.stat.defense || 0) * 2;
              score += (item.stat.hp || 0) * 0.5;
              score += (item.stat.critRate || 0) * 100;
              score += (item.stat.dodgeRate || 0) * 100;
            }
            score += (rarityOrder[item.rarity] || 0) * 5;
            // 职业专属加分
            if (item.classRequirement && item.classRequirement === hero.classId) score += 10;
            // 不可用的排除
            if (item.classRequirement && item.classRequirement !== hero.classId) score = -999;
            return { item, score };
          }).filter(s => s.score > -999);

          if (scored.length === 0) continue;
          scored.sort((a, b) => b.score - a.score);
          const best = scored[0].item;

          // 比较当前装备和候选装备
          const currentEquip = hero.equipment[slot];
          const currentScore = currentEquip ? (() => {
            let s = 0;
            if (currentEquip.stat) {
              s += (currentEquip.stat.attack || 0) * 2;
              s += (currentEquip.stat.defense || 0) * 2;
              s += (currentEquip.stat.hp || 0) * 0.5;
              s += (currentEquip.stat.critRate || 0) * 100;
              s += (currentEquip.stat.dodgeRate || 0) * 100;
            }
            s += (rarityOrder[currentEquip.rarity] || 0) * 5;
            return s;
          })() : -1;

          if (scored[0].score > currentScore) {
            // 装备更好的
            const idx = hero.inventory.indexOf(best);
            if (idx >= 0) {
              hero.inventory.splice(idx, 1);
              const old = hero.equipment[slot];
              hero.equipment[slot] = best;
              if (old) hero.inventory.push(old);
              equippedCount++;
            }
          }
        }

        if (equippedCount > 0) {
          if (typeof combat !== 'undefined' && combat) {
            combat.addDamageNumber(hero.x, hero.y - 30, `已装备${equippedCount}件最优装备`, '#ffdd00', 20);
          }
        } else {
          alert('当前装备已经是最优，无需更换。');
        }
        render();
        HUD.update(hero, currentFloor, null);
      });

      // 使用物品
      container.querySelectorAll('.inv-use-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.idx);
          const item = hero.inventory[idx];
          if (!item) return;

          if (item.type === 'equipment') {
            const result = hero.equipItem(item);
            if (result === 'class_blocked') {
              alert(`【${item.name}】仅限${window.CLASSES[item.classRequirement]?.name || item.classRequirement}职业使用！`);
              return;
            }
            hero.inventory.splice(idx, 1);
            if (result) hero.inventory.push(result);
          } else {
            const result = hero.useItem(item);
            if (result.used) {
              hero.inventory.splice(idx, 1);
              if (result.bombDamage) {
                window.bombCallback && window.bombCallback(result.bombDamage);
              }
            }
          }
          render();
          HUD.update(hero, currentFloor, null);
        });
      });

      // 丢弃
      container.querySelectorAll('.inv-drop-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.idx);
          hero.inventory.splice(idx, 1);
          render();
        });
      });

      // 卸下装备
      container.querySelectorAll('.equip-unequip').forEach(btn => {
        btn.addEventListener('click', () => {
          const slot = btn.dataset.slot;
          const old = hero.unequipSlot(slot);
          if (old && hero.inventory.length < hero.maxInventorySize) {
            hero.inventory.push(old);
          } else if (old) {
            alert('背包已满，无法卸下装备！');
            hero.equipment[slot] = old; // 恢复
          }
          render();
          HUD.update(hero, currentFloor, null);
        });
      });

      container.querySelector('#closeInv').addEventListener('click', onClose);
    };
    render();
  }
}
