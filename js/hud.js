/**
 * Dragon's Realm - HUD (Heads-Up Display)
 * Modern UI overlay with health, stamina, score, popups
 */

// ---- Helpers ----

function roundRect(ctx, x, y, w, h, r) {
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }
}

function lerpColor(a, b, t) {
  // a, b are [r, g, b] arrays
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

// ---- ScorePopup ----

class ScorePopup {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 40;
    this.maxLife = 40;
    this.vy = -1.2;
  }

  update() {
    this.y += this.vy;
    this.vy *= 0.96;
    this.life--;
  }

  get alive() {
    return this.life > 0;
  }

  draw(ctx, camera) {
    const alpha = Math.min(1, this.life / (this.maxLife * 0.4));
    const scale = 1 + (1 - this.life / this.maxLife) * 0.15;
    const sx = this.x - camera.x - camera.shakeX;
    const sy = this.y - camera.y - camera.shakeY;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);

    ctx.font = "bold 12px 'Segoe UI', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Shadow
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;

    ctx.fillStyle = this.color;
    ctx.fillText(this.text, 0, 0);

    ctx.restore();
  }
}

// ---- HUD Class ----

export class HUD {
  constructor() {
    this.popups = [];

    // Animated health display (lerps toward actual health)
    this.displayHealth = 3;
    this.displayStamina = 100;

    // Score animation
    this.displayScore = 0;
    this.scoreAnimTimer = 0;
  }

  addScorePopup(x, y, text, color = '#fbbf24') {
    this.popups.push(new ScorePopup(x, y, text, color));
  }

  update() {
    // Update popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].update();
      if (!this.popups[i].alive) {
        this.popups.splice(i, 1);
      }
    }
  }

  /**
   * Draw world-space elements (score popups).
   */
  draw(ctx, camera) {
    for (const popup of this.popups) {
      popup.draw(ctx, camera);
    }
  }

  /**
   * Draw screen-space overlay UI.
   */
  drawOverlay(ctx, player, viewWidth, viewHeight, levelName) {
    // Lerp animated values toward actual
    this.displayHealth += (player.health - this.displayHealth) * 0.12;
    this.displayStamina += ((player.stamina || 0) - this.displayStamina) * 0.15;
    if (player.score !== undefined) {
      this.displayScore += (player.score - this.displayScore) * 0.15;
      if (Math.abs(player.score - this.displayScore) < 1) {
        this.displayScore = player.score;
      }
    }

    this._drawHealthBar(ctx, player);
    if (player.canFly) {
      this._drawStaminaBar(ctx, player);
    }
    this._drawScore(ctx, viewWidth);
    this._drawLevelName(ctx, levelName, viewWidth);
    this._drawLives(ctx, player, viewHeight);
    this._drawGrowthStage(ctx, player);
  }

  // ---- Health bar (top-left) ----

  _drawHealthBar(ctx, player) {
    const panelX = 8;
    const panelY = 6;
    const panelW = 80;
    const panelH = 22;

    // Semi-transparent panel background
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    roundRect(ctx, panelX, panelY, panelW, panelH, 6);
    ctx.fill();

    // Draw hearts
    const heartSize = 14;
    const startX = panelX + 6;
    const heartY = panelY + panelH / 2;
    const maxHearts = player.maxHealth || 3;

    for (let i = 0; i < maxHearts; i++) {
      const hx = startX + i * (heartSize + 2);
      const fillAmount = Math.max(0, Math.min(1, this.displayHealth - i));

      if (fillAmount > 0) {
        // Full or partial heart with red gradient
        const grad = ctx.createLinearGradient(hx, heartY - heartSize / 2, hx, heartY + heartSize / 2);
        grad.addColorStop(0, '#ff4060');
        grad.addColorStop(1, '#d02040');
        ctx.fillStyle = grad;
        this._drawHeart(ctx, hx + heartSize / 2, heartY, heartSize * 0.45, fillAmount);
      }

      if (fillAmount < 1) {
        // Empty part
        ctx.fillStyle = '#333340';
        this._drawHeart(ctx, hx + heartSize / 2, heartY, heartSize * 0.45, 1, fillAmount > 0);
      }
    }
    ctx.restore();
  }

  _drawHeart(ctx, cx, cy, r, fillAmount = 1, outline = false) {
    ctx.save();

    if (outline) {
      ctx.globalAlpha = 0.4;
    }

    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.6);
    ctx.bezierCurveTo(cx - r * 1.4, cy - r * 0.2, cx - r * 0.8, cy - r * 1.2, cx, cy - r * 0.4);
    ctx.bezierCurveTo(cx + r * 0.8, cy - r * 1.2, cx + r * 1.4, cy - r * 0.2, cx, cy + r * 0.6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // ---- Stamina bar (below health) ----

  _drawStaminaBar(ctx, player) {
    const barX = 8;
    const barY = 32;
    const barW = 62;
    const barH = 8;

    // Background panel
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    roundRect(ctx, barX, barY, barW + 8, barH + 4, 4);
    ctx.fill();

    // Bar background
    ctx.fillStyle = '#1a2a40';
    roundRect(ctx, barX + 3, barY + 2, barW, barH, 3);
    ctx.fill();

    // Filled portion
    const maxStamina = player.maxStamina || 100;
    const ratio = Math.max(0, this.displayStamina / maxStamina);
    const fillW = barW * ratio;

    if (fillW > 0) {
      const grad = ctx.createLinearGradient(barX + 3, 0, barX + 3 + barW, 0);
      grad.addColorStop(0, '#3090ff');
      grad.addColorStop(1, '#60b0ff');
      ctx.fillStyle = grad;
      roundRect(ctx, barX + 3, barY + 2, fillW, barH, 3);
      ctx.fill();

      // Shine
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      roundRect(ctx, barX + 3, barY + 2, fillW, barH / 2, [3, 3, 0, 0]);
      ctx.fill();
    }

    ctx.restore();
  }

  // ---- Score (top-center) ----

  _drawScore(ctx, viewWidth) {
    ctx.save();

    const text = Math.round(this.displayScore).toString();
    const cx = viewWidth / 2;

    ctx.font = "bold 16px 'Segoe UI', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // Shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;

    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, cx, 8);

    // Small gem icon before score
    ctx.shadowBlur = 0;
    ctx.font = "10px 'Segoe UI', sans-serif";
    const scoreWidth = ctx.measureText(text).width;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    const ix = cx - scoreWidth / 2 - 12;
    ctx.moveTo(ix, 14);
    ctx.lineTo(ix + 4, 10);
    ctx.lineTo(ix + 8, 14);
    ctx.lineTo(ix + 4, 20);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // ---- Level name (top-right) ----

  _drawLevelName(ctx, name, viewWidth) {
    if (!name) return;

    ctx.save();
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';

    const textW = ctx.measureText(name).width;
    const padX = 8;
    const padY = 4;
    const bx = viewWidth - textW - padX * 2 - 6;
    const by = 6;

    // Badge background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    roundRect(ctx, bx, by, textW + padX * 2, 18, 5);
    ctx.fill();

    // Text
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 2;
    ctx.fillStyle = '#e0e0e0';
    ctx.fillText(name, viewWidth - 6 - padX, by + padY);

    ctx.restore();
  }

  // ---- Lives (bottom-left) ----

  _drawLives(ctx, player, viewHeight) {
    const lives = player.lives !== undefined ? player.lives : 3;
    const x = 10;
    const y = viewHeight - 20;

    ctx.save();

    // Small dragon icon (simplified)
    for (let i = 0; i < lives; i++) {
      const dx = x + i * 18;
      this._drawMiniDragon(ctx, dx, y);
    }

    ctx.restore();
  }

  _drawMiniDragon(ctx, x, y) {
    // Tiny simplified dragon silhouette
    ctx.fillStyle = '#60d060';
    // Body
    ctx.beginPath();
    ctx.ellipse(x + 5, y + 4, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.beginPath();
    ctx.arc(x + 10, y + 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Wing
    ctx.fillStyle = '#40a040';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 2);
    ctx.lineTo(x + 2, y - 2);
    ctx.lineTo(x + 7, y + 1);
    ctx.closePath();
    ctx.fill();
  }

  // ---- Growth stage indicator (below hearts) ----

  _drawGrowthStage(ctx, player) {
    const stage = player.growthStage || 'baby';
    const x = 10;
    const y = player.canFly ? 46 : 32;

    ctx.save();
    ctx.font = "9px 'Segoe UI', sans-serif";
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Stage icon: colored circle with letter
    const colors = { baby: '#60d060', young: '#40a0e0', adult: '#e06030' };
    const labels = { baby: 'B', young: 'Y', adult: 'A' };
    const fullLabels = { baby: 'Baby', young: 'Young', adult: 'Adult' };

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    roundRect(ctx, x, y, 42, 14, 4);
    ctx.fill();

    // Circle
    ctx.fillStyle = colors[stage] || '#888';
    ctx.beginPath();
    ctx.arc(x + 8, y + 7, 4, 0, Math.PI * 2);
    ctx.fill();

    // Letter inside
    ctx.fillStyle = '#fff';
    ctx.font = "bold 7px 'Segoe UI', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(labels[stage] || '?', x + 8, y + 3.5);

    // Label
    ctx.textAlign = 'left';
    ctx.font = "9px 'Segoe UI', sans-serif";
    ctx.fillStyle = '#c0c0c0';
    ctx.fillText(fullLabels[stage] || stage, x + 16, y + 3);

    ctx.restore();
  }

  // ---- Boss health bar ----

  drawBossHealth(ctx, boss, viewWidth) {
    if (!boss || boss.health <= 0) return;

    const barW = Math.min(200, viewWidth * 0.5);
    const barH = 12;
    const x = (viewWidth - barW) / 2;
    const y = 250; // near bottom of 270-high canvas

    ctx.save();

    // Panel background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    roundRect(ctx, x - 6, y - 18, barW + 12, barH + 24, 6);
    ctx.fill();

    // Boss name
    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 3;
    ctx.fillStyle = '#e0c040';
    ctx.fillText(boss.name || 'Boss', viewWidth / 2, y - 4);
    ctx.shadowBlur = 0;

    // Bar background
    ctx.fillStyle = '#2a0a0a';
    roundRect(ctx, x, y, barW, barH, 4);
    ctx.fill();

    // Health fill
    const maxHP = boss.maxHealth || boss.health;
    const ratio = Math.max(0, boss.health / maxHP);
    const fillW = barW * ratio;

    if (fillW > 0) {
      const grad = ctx.createLinearGradient(x, 0, x + barW, 0);
      grad.addColorStop(0, '#c02020');
      grad.addColorStop(0.5, '#e04040');
      grad.addColorStop(1, '#c02020');
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, fillW, barH, 4);
      ctx.fill();

      // Shine
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      roundRect(ctx, x, y, fillW, barH / 2, [4, 4, 0, 0]);
      ctx.fill();
    }

    ctx.restore();
  }
}
