/**
 * Dragon's Realm - Items, Checkpoints, Fireballs
 * Collectibles, growth items, projectiles
 */

import { aabbOverlap, TILE_SIZE } from './physics.js';

// ---- Small particle helper for item effects ----

class Particle {
  constructor(x, y, vx, vy, color, life, size) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.size = size;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.03;
    this.life--;
  }

  get alive() {
    return this.life > 0;
  }

  draw(ctx) {
    const alpha = this.life / this.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// ---- Item class ----

const ITEM_COLORS = {
  gem:         '#fbbf24',
  heart:       '#ef4444',
  dragonGem:   '#a855f7',
  dragonHeart: '#ec4899',
  speed:       '#3b82f6',
  shield:      '#22d3ee',
};

const ITEM_SIZE = 14;

export class Item {
  /**
   * @param {'gem'|'heart'|'dragonGem'|'dragonHeart'|'speed'|'shield'} type
   * @param {number} x - World x position
   * @param {number} y - World y position
   */
  constructor(type, x, y) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.w = ITEM_SIZE;
    this.h = ITEM_SIZE;
    this.collected = false;

    // Bob animation
    this.bobTimer = Math.random() * Math.PI * 2;
    this.baseY = y;

    // Sparkle particles
    this.particles = [];
    this.sparkleTimer = 0;

    // Dragon gem color shift
    this.colorShift = 0;
  }

  update() {
    if (this.collected) return;

    // Bob up and down
    this.bobTimer += 0.06;
    this.y = this.baseY + Math.sin(this.bobTimer) * 3;

    // Dragon gem color cycling
    if (this.type === 'dragonGem' || this.type === 'dragonHeart') {
      this.colorShift += 0.04;

      // Persistent sparkle emitter
      this.sparkleTimer++;
      if (this.sparkleTimer % 8 === 0) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.3 + Math.random() * 0.5;
        const color = this.type === 'dragonGem' ? '#d8b4fe' : '#f9a8d4';
        this.particles.push(new Particle(
          this.x + this.w / 2 + (Math.random() - 0.5) * this.w,
          this.y + this.h / 2 + (Math.random() - 0.5) * this.h,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 0.3,
          color, 25, 1.5
        ));
      }
    }

    // General sparkle (less frequent for normal items)
    this.sparkleTimer++;
    if (this.sparkleTimer % 20 === 0 && this.type !== 'dragonGem' && this.type !== 'dragonHeart') {
      this.particles.push(new Particle(
        this.x + Math.random() * this.w,
        this.y + Math.random() * this.h,
        (Math.random() - 0.5) * 0.5,
        -0.5 - Math.random() * 0.3,
        ITEM_COLORS[this.type] || '#fff',
        20, 1.2
      ));
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update();
      if (!this.particles[i].alive) {
        this.particles.splice(i, 1);
      }
    }
  }

  /**
   * Apply item effect to player.
   * @param {Object} player
   * @returns {{ text: string, color: string } | null} Popup info
   */
  collect(player) {
    if (this.collected) return null;
    this.collected = true;

    // Spawn collection burst particles
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      const speed = 1 + Math.random() * 1.5;
      this.particles.push(new Particle(
        this.x + this.w / 2,
        this.y + this.h / 2,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 0.5,
        ITEM_COLORS[this.type] || '#fff',
        30, 2
      ));
    }

    switch (this.type) {
      case 'gem':
        player.score = (player.score || 0) + 100;
        player.gems = (player.gems || 0) + 1;
        return { text: '+100', color: '#fbbf24' };

      case 'heart':
        player.health = Math.min(player.health + 1, player.maxHealth || 3);
        return { text: '+1 HP', color: '#ef4444' };

      case 'dragonGem':
        if (player.grow) player.grow('young');
        if (player.audio && player.audio.growthEvolution) player.audio.growthEvolution();
        return { text: 'EVOLVED!', color: '#a855f7' };

      case 'dragonHeart':
        if (player.grow) player.grow('adult');
        if (player.audio && player.audio.growthEvolution) player.audio.growthEvolution();
        return { text: 'FINAL FORM!', color: '#ec4899' };

      case 'speed':
        player.hasSpeedBoost = true;
        player.speedBoostTimer = 480;
        return { text: 'SPEED!', color: '#3b82f6' };

      case 'shield':
        player.hasShield = true;
        player.shieldTimer = 300;
        return { text: 'SHIELD!', color: '#22d3ee' };

      default:
        return null;
    }
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  draw(ctx, spriteRenderer, camera) {
    // Draw particles (even after collected for burst effect)
    for (const p of this.particles) {
      p.draw(ctx);
    }

    if (this.collected) return;

    // Visibility check
    if (camera && !camera.isVisible(this.x, this.y, this.w, this.h)) return;

    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;

    // Glow for special items
    if (this.type === 'dragonGem' || this.type === 'dragonHeart') {
      const glowColor = this.type === 'dragonGem'
        ? `rgba(168, 85, 247, ${0.2 + 0.1 * Math.sin(this.colorShift)})`
        : `rgba(236, 72, 153, ${0.2 + 0.1 * Math.sin(this.colorShift)})`;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 16);
      grad.addColorStop(0, glowColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 16, cy - 16, 32, 32);
    }

    // Draw item shape
    switch (this.type) {
      case 'gem':
        this._drawGem(ctx, cx, cy);
        break;
      case 'heart':
        this._drawHeart(ctx, cx, cy);
        break;
      case 'dragonGem':
        this._drawDragonGem(ctx, cx, cy);
        break;
      case 'dragonHeart':
        this._drawDragonHeart(ctx, cx, cy);
        break;
      case 'speed':
        this._drawSpeedItem(ctx, cx, cy);
        break;
      case 'shield':
        this._drawShieldItem(ctx, cx, cy);
        break;
    }
  }

  _drawGem(ctx, cx, cy) {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx, cy + 6);
    ctx.lineTo(cx - 5, cy);
    ctx.closePath();
    ctx.fill();
    // Shine
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(cx - 1, cy - 4);
    ctx.lineTo(cx + 2, cy);
    ctx.lineTo(cx - 1, cy + 1);
    ctx.lineTo(cx - 3, cy);
    ctx.closePath();
    ctx.fill();
  }

  _drawHeart(ctx, cx, cy) {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 4);
    ctx.bezierCurveTo(cx - 8, cy - 1, cx - 5, cy - 7, cx, cy - 3);
    ctx.bezierCurveTo(cx + 5, cy - 7, cx + 8, cy - 1, cx, cy + 4);
    ctx.closePath();
    ctx.fill();
    // Shine
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 3, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawDragonGem(ctx, cx, cy) {
    const hue = (this.colorShift * 30) % 360;
    // Outer gem
    ctx.fillStyle = `hsl(${270 + Math.sin(this.colorShift) * 20}, 80%, 65%)`;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx + 6, cy - 1);
    ctx.lineTo(cx + 4, cy + 6);
    ctx.lineTo(cx - 4, cy + 6);
    ctx.lineTo(cx - 6, cy - 1);
    ctx.closePath();
    ctx.fill();
    // Inner facet
    ctx.fillStyle = `hsl(${280 + Math.sin(this.colorShift + 1) * 15}, 85%, 78%)`;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(cx + 3, cy);
    ctx.lineTo(cx, cy + 3);
    ctx.lineTo(cx - 3, cy);
    ctx.closePath();
    ctx.fill();
  }

  _drawDragonHeart(ctx, cx, cy) {
    const pulse = 1 + Math.sin(this.colorShift * 2) * 0.08;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    // Heart shape
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-9, -1, -6, -8, 0, -3);
    ctx.bezierCurveTo(6, -8, 9, -1, 0, 5);
    ctx.closePath();
    ctx.fill();
    // Dragon wing marks
    ctx.strokeStyle = '#f9a8d4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.lineTo(-5, -4);
    ctx.moveTo(2, -1);
    ctx.lineTo(5, -4);
    ctx.stroke();
    ctx.restore();
  }

  _drawSpeedItem(ctx, cx, cy) {
    // Lightning bolt shape
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 7);
    ctx.lineTo(cx - 3, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx - 1, cy + 7);
    ctx.lineTo(cx + 3, cy);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.fill();
    // Glow
    ctx.fillStyle = '#93c5fd';
    ctx.beginPath();
    ctx.moveTo(cx + 0.5, cy - 4);
    ctx.lineTo(cx - 1, cy);
    ctx.lineTo(cx + 0.5, cy);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx + 1, cy);
    ctx.lineTo(cx + 0.5, cy);
    ctx.closePath();
    ctx.fill();
  }

  _drawShieldItem(ctx, cx, cy) {
    // Shield shape
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 6, cy - 3);
    ctx.lineTo(cx + 5, cy + 2);
    ctx.lineTo(cx, cy + 6);
    ctx.lineTo(cx - 5, cy + 2);
    ctx.lineTo(cx - 6, cy - 3);
    ctx.closePath();
    ctx.fill();
    // Inner highlight
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 3);
    ctx.lineTo(cx + 3, cy - 1);
    ctx.lineTo(cx + 2, cy + 2);
    ctx.lineTo(cx, cy + 3);
    ctx.lineTo(cx - 2, cy + 2);
    ctx.lineTo(cx - 3, cy - 1);
    ctx.closePath();
    ctx.fill();
  }
}

// ---- Checkpoint class ----

export class Checkpoint {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = TILE_SIZE;
    this.h = TILE_SIZE * 2; // flag pole height
    this.active = false;

    this.particles = [];
    this.sparkleTimer = 0;
    this.activateTimer = 0;
  }

  activate() {
    if (this.active) return;
    this.active = true;
    this.activateTimer = 30;

    // Emit activation sparkles
    for (let i = 0; i < 15; i++) {
      const angle = (Math.PI * 2 * i) / 15;
      const speed = 1.2 + Math.random();
      this.particles.push(new Particle(
        this.x + this.w / 2,
        this.y + this.h * 0.3,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 0.8,
        '#fbbf24', 35, 2
      ));
    }
  }

  update() {
    if (this.activateTimer > 0) this.activateTimer--;

    // Active sparkle emitter
    if (this.active) {
      this.sparkleTimer++;
      if (this.sparkleTimer % 12 === 0) {
        this.particles.push(new Particle(
          this.x + this.w / 2 + (Math.random() - 0.5) * 8,
          this.y + 6,
          (Math.random() - 0.5) * 0.4,
          -0.5 - Math.random() * 0.3,
          '#fde68a', 22, 1.2
        ));
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update();
      if (!this.particles[i].alive) {
        this.particles.splice(i, 1);
      }
    }
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  draw(ctx, spriteRenderer, camera) {
    if (camera && !camera.isVisible(this.x, this.y, this.w, this.h)) return;

    // Particles
    for (const p of this.particles) {
      p.draw(ctx);
    }

    const px = this.x + this.w / 2;
    const topY = this.y;
    const botY = this.y + this.h;

    // Pole
    ctx.fillStyle = '#888';
    ctx.fillRect(px - 1, topY, 2, this.h);

    // Flag
    const flagColor = this.active ? '#fbbf24' : '#666';
    ctx.fillStyle = flagColor;
    ctx.beginPath();
    ctx.moveTo(px + 1, topY + 2);
    ctx.lineTo(px + 12, topY + 7);
    ctx.lineTo(px + 1, topY + 12);
    ctx.closePath();
    ctx.fill();

    // Glow when just activated
    if (this.activateTimer > 0) {
      const alpha = this.activateTimer / 30 * 0.4;
      const grad = ctx.createRadialGradient(px, topY + this.h * 0.3, 0, px, topY + this.h * 0.3, 20);
      grad.addColorStop(0, `rgba(251, 191, 36, ${alpha})`);
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(px - 20, topY - 5, 40, this.h + 10);
    }

    // Base
    ctx.fillStyle = this.active ? '#d97706' : '#555';
    ctx.fillRect(px - 4, botY - 4, 8, 4);
  }
}

// ---- Fireball class ----

export class Fireball {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} direction - 1=right, -1=left
   * @param {number} damage - 1 small, 2 medium, 3 large
   * @param {number} speed - horizontal speed (default 4 player, 2.5 enemy)
   * @param {'player'|'enemy'} owner
   */
  constructor(x, y, direction, damage = 1, speed = 4, owner = 'player') {
    this.x = x;
    this.y = y;
    this.direction = direction;
    this.damage = damage;
    this.speed = speed;
    this.owner = owner;

    this.vx = direction * speed;
    this.vy = 0;

    // Size based on damage
    const sizes = { 1: 5, 2: 8, 3: 11 };
    const s = sizes[Math.min(damage, 3)] || 5;
    this.w = s;
    this.h = s;

    this.alive = true;
    this.life = 0;

    // Max lifetime (in frames)
    // 60 for baby, 120 for young, 0 = continuous (adult fire breath managed externally)
    this.maxLife = damage === 1 ? 60 : damage === 2 ? 120 : 180;

    // Trail particles
    this.particles = [];
  }

  /**
   * Update fireball position and check tile collision.
   * @param {Object} level - Level instance for tile collision
   */
  update(level) {
    if (!this.alive) return;

    // Move
    this.x += this.vx;
    this.vy += 0.02; // slight gravity arc
    this.y += this.vy;

    this.life++;

    // Die on lifetime exceeded
    if (this.maxLife > 0 && this.life >= this.maxLife) {
      this.alive = false;
    }

    // Die on solid tile collision
    if (level) {
      const col = Math.floor((this.x + this.w / 2) / TILE_SIZE);
      const row = Math.floor((this.y + this.h / 2) / TILE_SIZE);
      const tile = level.getTile(col, row);
      // Solid tiles (not lava, poison, swamp, platform, cloud)
      if (tile > 0 && tile !== 5 && tile !== 6 && tile !== 7 && tile !== 9 && tile !== 14) {
        this.alive = false;
        // Spawn impact particles
        for (let i = 0; i < 5; i++) {
          const angle = Math.random() * Math.PI * 2;
          const spd = 0.5 + Math.random() * 1.5;
          this.particles.push(new Particle(
            this.x + this.w / 2,
            this.y + this.h / 2,
            Math.cos(angle) * spd,
            Math.sin(angle) * spd,
            '#ff8800', 15, 1.5
          ));
        }
      }
    }

    // Trail particles
    if (this.alive) {
      const trailCount = this.damage >= 3 ? 2 : 1;
      for (let t = 0; t < trailCount; t++) {
        this.particles.push(new Particle(
          this.x + this.w / 2 + (Math.random() - 0.5) * this.w * 0.5,
          this.y + this.h / 2 + (Math.random() - 0.5) * this.h * 0.5,
          (Math.random() - 0.5) * 0.3 - this.vx * 0.05,
          -0.3 - Math.random() * 0.4,
          Math.random() > 0.5 ? '#ff6600' : '#ffaa00',
          12 + Math.random() * 8,
          1 + Math.random() * (this.damage * 0.5)
        ));
      }
    }

    // Out of bounds
    if (level) {
      if (this.x < -TILE_SIZE || this.x > level.widthPx + TILE_SIZE ||
          this.y < -TILE_SIZE || this.y > level.heightPx + TILE_SIZE) {
        this.alive = false;
      }
    }

    // Update trail particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update();
      if (!this.particles[i].alive) {
        this.particles.splice(i, 1);
      }
    }
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  draw(ctx, spriteRenderer, camera) {
    // Particles (trail and impact)
    for (const p of this.particles) {
      p.draw(ctx);
    }

    if (!this.alive) return;
    if (camera && !camera.isVisible(this.x, this.y, this.w, this.h)) return;

    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    const r = this.w / 2;

    // Glow
    const glowR = r * 2.5;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
    grad.addColorStop(0, 'rgba(255, 150, 0, 0.35)');
    grad.addColorStop(1, 'rgba(255, 80, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - glowR, cy - glowR, glowR * 2, glowR * 2);

    // Core fireball
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    if (this.owner === 'player') {
      coreGrad.addColorStop(0, '#fff8e0');
      coreGrad.addColorStop(0.4, '#ffaa00');
      coreGrad.addColorStop(1, '#ff4400');
    } else {
      coreGrad.addColorStop(0, '#e0ffe0');
      coreGrad.addColorStop(0.4, '#40c040');
      coreGrad.addColorStop(1, '#206020');
    }

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- Factory functions ----

/**
 * @param {Array<{type: string, x: number, y: number}>} itemData
 * @returns {Item[]}
 */
export function createItems(itemData) {
  return itemData.map(i => new Item(i.type, i.x, i.y));
}

/**
 * @param {Array<{x: number, y: number}>} cpData
 * @returns {Checkpoint[]}
 */
export function createCheckpoints(cpData) {
  return cpData.map(cp => new Checkpoint(cp.x, cp.y));
}
