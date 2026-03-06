/**
 * Dragon's Realm - Enemy & Boss Classes
 * All enemy types, boss encounters, and factory function.
 * 480x270 canvas, 24x24 tiles, modern vector art style.
 */

import { TILE_SIZE, aabbOverlap, moveEntity, isSolid } from './physics.js';

// ────────────────────────────────────────────────────────────
// Helper constants
// ────────────────────────────────────────────────────────────

const DEATH_FADE_FRAMES = 30;

// ────────────────────────────────────────────────────────────
// Base helpers shared across enemies
// ────────────────────────────────────────────────────────────

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

/** Simple tile-solid check for projectiles. */
function projectileHitsSolid(proj, level) {
  const col = Math.floor((proj.x + 4) / TILE_SIZE);
  const row = Math.floor((proj.y + 4) / TILE_SIZE);
  return isSolid(level, col, row);
}

// ────────────────────────────────────────────────────────────
// ██  REGULAR ENEMIES
// ────────────────────────────────────────────────────────────

// ── Goblin ──────────────────────────────────────────────────

export class Goblin {
  constructor(x, y, patrolLeft, patrolRight) {
    this.x = x;
    this.y = y;
    this.w = 16;
    this.h = 18;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;

    this.hp = 1;
    this.alive = true;
    this.deathTimer = 0;

    this.facingRight = true;
    this.patrolLeft = patrolLeft;
    this.patrolRight = patrolRight;
    this.speed = 1;
    this.aggroSpeed = 2;
    this.aggroRange = 120;
    this.seesPlayer = false;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      return this.deathTimer < DEATH_FADE_FRAMES;
    }

    // Aggro detection
    const dx = (playerX !== undefined) ? playerX - this.x : Infinity;
    const dy = (playerY !== undefined) ? playerY - this.y : Infinity;
    this.seesPlayer = Math.abs(dx) < this.aggroRange && Math.abs(dy) < 48;

    const currentSpeed = this.seesPlayer ? this.aggroSpeed : this.speed;

    if (this.seesPlayer) {
      this.vx = dx > 0 ? currentSpeed : -currentSpeed;
      this.facingRight = dx > 0;
    } else {
      // Patrol
      if (this.facingRight) {
        this.vx = currentSpeed;
        if (this.x >= this.patrolRight) this.facingRight = false;
      } else {
        this.vx = -currentSpeed;
        if (this.x <= this.patrolLeft) this.facingRight = true;
      }
    }

    moveEntity(this, level);
    return true;
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  stomp(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  hit(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  draw(ctx, spriteRenderer, camera) {
    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    const alpha = this.alive ? 1 : 1 - (this.deathTimer / DEATH_FADE_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'goblin', this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ── Bat ─────────────────────────────────────────────────────

export class Bat {
  constructor(x, y, patrolLeft, patrolRight) {
    this.x = x;
    this.y = y;
    this.w = 18;
    this.h = 14;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;

    this.hp = 1;
    this.alive = true;
    this.deathTimer = 0;

    this.facingRight = true;
    this.patrolLeft = patrolLeft;
    this.patrolRight = patrolRight;
    this.speed = 1;

    this.baseY = y;
    this.sineTimer = 0;
    this.swoopState = 'none'; // none | telegraph | dive | cooldown
    this.swoopTimer = 0;
    this.swoopVx = 0;
    this.swoopCooldown = 0;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      this.vy += 0.3; // fall when dead
      this.y += this.vy;
      return this.deathTimer < DEATH_FADE_FRAMES;
    }

    this.sineTimer += 0.03;

    const dx = (playerX !== undefined) ? playerX - this.x : Infinity;
    const dy = (playerY !== undefined) ? playerY - this.y : Infinity;
    const inRange = Math.abs(dx) < 80;

    // Start telegraph when player is below and in range
    if (inRange && this.swoopState === 'none' && dy > 0 && this.swoopCooldown <= 0) {
      this.swoopState = 'telegraph';
      this.swoopTimer = 25; // pause before diving (gives player time to react)
    }

    if (this.swoopCooldown > 0) this.swoopCooldown--;

    if (this.swoopState === 'telegraph') {
      // Hover and shake — telegraph the incoming dive
      this.vx = 0;
      this.vy = 0;
      this.x += (Math.random() - 0.5) * 2; // shake
      this.swoopTimer--;
      if (this.swoopTimer <= 0) {
        // Lock dive direction at this moment (no tracking during dive)
        this.swoopVx = dx > 0 ? 1.2 : -1.2;
        this.swoopState = 'dive';
        this.swoopTimer = 25;
      }
    } else if (this.swoopState === 'dive') {
      // Dive in locked direction
      this.vy = 2.5;
      this.vx = this.swoopVx;
      this.swoopTimer--;
      if (this.swoopTimer <= 0) {
        this.swoopState = 'none';
        this.swoopCooldown = 120; // can't swoop again for 2 seconds
      }
    } else {
      // Patrol with sine wave
      if (this.facingRight) {
        this.vx = this.speed;
        if (this.x >= this.patrolRight) this.facingRight = false;
      } else {
        this.vx = -this.speed;
        if (this.x <= this.patrolLeft) this.facingRight = true;
      }

      this.y = this.baseY + Math.sin(this.sineTimer) * 20;
      this.vy = 0;
    }

    this.x += this.vx;

    if (this.swoopState === 'dive') {
      this.y += this.vy;
    }

    // Return to base Y after dive
    if (this.swoopState === 'none' && Math.abs(this.y - this.baseY) > 22) {
      this.y += (this.baseY - this.y) * 0.1;
    }

    this.facingRight = this.vx >= 0;
    return true;
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  /** Bat is only stompable from above. */
  stomp(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  hit(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  draw(ctx, spriteRenderer, camera) {
    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    const alpha = this.alive ? 1 : 1 - (this.deathTimer / DEATH_FADE_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'bat', this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ── Skeleton ────────────────────────────────────────────────

export class Skeleton {
  constructor(x, y, patrolLeft, patrolRight) {
    this.x = x;
    this.y = y;
    this.w = 16;
    this.h = 20;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;

    this.hp = 2;
    this.alive = true;
    this.deathTimer = 0;

    this.facingRight = true;
    this.patrolLeft = patrolLeft;
    this.patrolRight = patrolRight;
    this.speed = 1;

    this.throwTimer = 0;
    this.throwCooldown = 120;
    this.bones = [];
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      this._updateBones(level);
      return this.deathTimer < DEATH_FADE_FRAMES;
    }

    // Patrol
    if (this.throwTimer <= 0) {
      if (this.facingRight) {
        this.vx = this.speed;
        if (this.x >= this.patrolRight) this.facingRight = false;
      } else {
        this.vx = -this.speed;
        if (this.x <= this.patrolLeft) this.facingRight = true;
      }
    } else {
      this.vx = 0; // stop while throwing
    }

    moveEntity(this, level);

    // Bone throw logic
    this.throwTimer++;
    if (this.throwTimer >= this.throwCooldown && playerX !== undefined) {
      const dx = playerX - this.x;
      const boneVx = dx > 0 ? 2.5 : -2.5;
      this.bones.push({
        x: this.x + this.w / 2,
        y: this.y,
        vx: boneVx,
        vy: -3,
        alive: true,
        timer: 0,
      });
      this.facingRight = dx > 0;
      this.throwTimer = 0;
    }

    this._updateBones(level);
    return true;
  }

  _updateBones(level) {
    for (let i = this.bones.length - 1; i >= 0; i--) {
      const b = this.bones[i];
      b.vy += 0.15; // gravity on arc
      b.x += b.vx;
      b.y += b.vy;
      b.timer++;
      if (b.timer > 90 || projectileHitsSolid(b, level)) {
        this.bones.splice(i, 1);
      }
    }
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  stomp(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  hit(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  draw(ctx, spriteRenderer, camera) {
    // Draw bones first
    for (const b of this.bones) {
      if (!camera.isVisible(b.x, b.y, 8, 8)) continue;
      spriteRenderer.draw(ctx, 'bone_projectile', b.x, b.y, 8, 8, b.vx > 0);
    }

    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    const alpha = this.alive ? 1 : 1 - (this.deathTimer / DEATH_FADE_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'skeleton', this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ── Fire Imp ────────────────────────────────────────────────

export class FireImp {
  constructor(x, y, patrolLeft, patrolRight) {
    this.x = x;
    this.y = y;
    this.w = 14;
    this.h = 14;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;

    this.hp = 1;
    this.alive = true;
    this.deathTimer = 0;

    this.facingRight = true;
    this.patrolLeft = patrolLeft;
    this.patrolRight = patrolRight;
    this.speed = 1;

    this.baseY = y;
    this.sineTimer = 0;

    this.fireTimer = 0;
    this.fireballs = [];
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      this._updateFireballs(level);
      return this.deathTimer < DEATH_FADE_FRAMES;
    }

    this.sineTimer += 0.04;
    this.y = this.baseY + Math.sin(this.sineTimer) * 12;

    // Patrol horizontally
    if (this.facingRight) {
      this.vx = this.speed;
      if (this.x >= this.patrolRight) this.facingRight = false;
    } else {
      this.vx = -this.speed;
      if (this.x <= this.patrolLeft) this.facingRight = true;
    }
    this.x += this.vx;

    // Fireball shooting
    this.fireTimer++;
    if (this.fireTimer >= 90 && playerX !== undefined && playerY !== undefined) {
      const dx = playerX - this.x;
      const dy = playerY - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      this.fireballs.push({
        x: this.x + this.w / 2,
        y: this.y + this.h / 2,
        vx: (dx / dist) * 2,
        vy: (dy / dist) * 2,
        alive: true,
        timer: 0,
      });
      this.fireTimer = 0;
    }

    this._updateFireballs(level);
    return true;
  }

  _updateFireballs(level) {
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const f = this.fireballs[i];
      f.x += f.vx;
      f.y += f.vy;
      f.timer++;
      if (f.timer > 90 || projectileHitsSolid(f, level)) {
        this.fireballs.splice(i, 1);
      }
    }
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  stomp(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  hit(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  draw(ctx, spriteRenderer, camera) {
    for (const f of this.fireballs) {
      if (!camera.isVisible(f.x, f.y, 6, 6)) continue;
      spriteRenderer.draw(ctx, 'imp_fireball', f.x, f.y, 6, 6, f.vx > 0);
    }

    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    const alpha = this.alive ? 1 : 1 - (this.deathTimer / DEATH_FADE_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'fire_imp', this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ── Ice Wolf ────────────────────────────────────────────────

export class IceWolf {
  constructor(x, y, patrolLeft, patrolRight) {
    this.x = x;
    this.y = y;
    this.w = 22;
    this.h = 16;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;

    this.hp = 2;
    this.alive = true;
    this.deathTimer = 0;

    this.facingRight = true;
    this.patrolLeft = patrolLeft;
    this.patrolRight = patrolRight;
    this.speed = 1;

    this.charging = false;
    this.chargeSpeed = 4;
    this.stunTimer = 0;
    this.chargeDirection = 0;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      return this.deathTimer < DEATH_FADE_FRAMES;
    }

    // Stunned state
    if (this.stunTimer > 0) {
      this.stunTimer--;
      this.vx *= 0.9; // slow down
      moveEntity(this, level);
      return true;
    }

    const dx = (playerX !== undefined) ? playerX - this.x : Infinity;

    // Start charge when player within range
    if (!this.charging && Math.abs(dx) < 150 && playerX !== undefined) {
      this.charging = true;
      this.chargeDirection = dx > 0 ? 1 : -1;
      this.facingRight = dx > 0;
    }

    if (this.charging) {
      this.vx = this.chargeDirection * this.chargeSpeed;

      // Ice slide friction (takes long distance to stop)
      const hitWall = this.x <= this.patrolLeft || this.x >= this.patrolRight;
      if (hitWall) {
        this.charging = false;
        this.stunTimer = 40;
        this.vx = 0;
      }
    } else {
      // Patrol
      if (this.facingRight) {
        this.vx = this.speed;
        if (this.x >= this.patrolRight) this.facingRight = false;
      } else {
        this.vx = -this.speed;
        if (this.x <= this.patrolLeft) this.facingRight = true;
      }
    }

    moveEntity(this, level);
    return true;
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  /** Only stompable during stun. */
  stomp(damage = 1) {
    if (this.stunTimer > 0) {
      this.hp -= damage;
      if (this.hp <= 0) this.alive = false;
      return true;
    }
    return false; // bounce off - wolf not stunned
  }

  hit(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  draw(ctx, spriteRenderer, camera) {
    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    const alpha = this.alive ? 1 : 1 - (this.deathTimer / DEATH_FADE_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    const spriteName = this.stunTimer > 0 ? 'ice_wolf_stunned' : 'ice_wolf';
    spriteRenderer.draw(ctx, spriteName, this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ── Ghost ───────────────────────────────────────────────────

export class Ghost {
  constructor(x, y, patrolLeft, patrolRight) {
    this.x = x;
    this.y = y;
    this.w = 16;
    this.h = 18;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;

    this.hp = 2;
    this.alive = true;
    this.deathTimer = 0;

    this.facingRight = true;
    this.patrolLeft = patrolLeft;
    this.patrolRight = patrolRight;
    this.speed = 0.5;

    this.tangible = true;
    this.phaseTimer = 0;
    this.tangibleDuration = 90;
    this.intangibleDuration = 60;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      return this.deathTimer < DEATH_FADE_FRAMES;
    }

    // Phase timer
    this.phaseTimer++;
    if (this.tangible && this.phaseTimer >= this.tangibleDuration) {
      this.tangible = false;
      this.phaseTimer = 0;
    } else if (!this.tangible && this.phaseTimer >= this.intangibleDuration) {
      this.tangible = true;
      this.phaseTimer = 0;
    }

    // Movement: drift toward player when tangible, free-float when intangible
    if (playerX !== undefined && playerY !== undefined) {
      const dx = playerX - this.x;
      const dy = playerY - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      this.vx = (dx / dist) * this.speed;
      this.vy = (dy / dist) * this.speed;
      this.facingRight = dx > 0;
    }

    if (this.tangible) {
      // Respect solid tiles when tangible
      moveEntity(this, level);
    } else {
      // Pass through walls when intangible
      this.x += this.vx;
      this.y += this.vy;
    }

    return true;
  }

  getHitbox() {
    if (!this.tangible) return null; // cannot be hit or hit player
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  stomp(damage = 1) {
    if (!this.tangible) return false;
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
    return true;
  }

  hit(damage = 1) {
    if (!this.tangible) return false;
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
    return true;
  }

  draw(ctx, spriteRenderer, camera) {
    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    let alpha;
    if (!this.alive) {
      alpha = 1 - (this.deathTimer / DEATH_FADE_FRAMES);
    } else {
      alpha = this.tangible ? 1 : 0.3;
    }
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'ghost', this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ── Dark Knight ─────────────────────────────────────────────

export class DarkKnight {
  constructor(x, y, patrolLeft, patrolRight) {
    this.x = x;
    this.y = y;
    this.w = 18;
    this.h = 22;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;

    this.hp = 3;
    this.alive = true;
    this.deathTimer = 0;

    this.facingRight = true;
    this.patrolLeft = patrolLeft;
    this.patrolRight = patrolRight;
    this.speed = 1;

    this.shieldUp = true;
    this.slashTimer = 0;
    this.slashActive = false;
    this.slashFrames = 0;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      return this.deathTimer < DEATH_FADE_FRAMES;
    }

    // Face player if nearby
    if (playerX !== undefined) {
      const dx = playerX - this.x;
      if (Math.abs(dx) < 120) {
        this.facingRight = dx > 0;
      }
    }

    // Patrol
    if (!this.slashActive) {
      if (this.facingRight) {
        this.vx = this.speed;
        if (this.x >= this.patrolRight) this.facingRight = false;
      } else {
        this.vx = -this.speed;
        if (this.x <= this.patrolLeft) this.facingRight = true;
      }
    } else {
      this.vx = 0;
    }

    moveEntity(this, level);

    // Slash timer
    this.slashTimer++;
    if (this.slashTimer >= 60) {
      this.slashActive = true;
      this.slashFrames++;
      if (this.slashFrames >= 10) {
        this.slashActive = false;
        this.slashFrames = 0;
        this.slashTimer = 0;
      }
    }

    return true;
  }

  /** Slash hitbox in front of the knight (active for 10 frames). */
  getSlashHitbox() {
    if (!this.slashActive) return null;
    const offsetX = this.facingRight ? this.x + this.w : this.x - 20;
    return { x: offsetX, y: this.y + 2, w: 20, h: this.h - 4 };
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  stomp(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  /**
   * Hit by fireball — shield blocks frontal attacks.
   * @param {number} damage
   * @param {number} fromX - x position of the damage source
   * @returns {boolean} true if damage was applied
   */
  hit(damage = 1, fromX) {
    if (this.shieldUp && fromX !== undefined) {
      const frontal = (this.facingRight && fromX > this.x) ||
                      (!this.facingRight && fromX < this.x);
      if (frontal) return false; // blocked
    }
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
    return true;
  }

  draw(ctx, spriteRenderer, camera) {
    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    const alpha = this.alive ? 1 : 1 - (this.deathTimer / DEATH_FADE_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'dark_knight', this.x, this.y, this.w, this.h, this.facingRight);

    // Draw slash effect
    if (this.slashActive) {
      const sb = this.getSlashHitbox();
      if (sb) {
        spriteRenderer.draw(ctx, 'sword_slash', sb.x, sb.y, sb.w, sb.h, this.facingRight);
      }
    }

    ctx.globalAlpha = 1;
  }
}

// ── Shadow Minion ───────────────────────────────────────────

export class ShadowMinion {
  constructor(x, y, targetX, targetY) {
    this.x = x;
    this.y = y;
    this.w = 14;
    this.h = 16;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;

    this.hp = 1;
    this.alive = true;
    this.deathTimer = 0;

    this.facingRight = true;
    this.speed = 3;
    this.rushSpeed = 3;
    this.lifeTimer = 180;
    this.targetX = targetX || x;
    this.targetY = targetY || y;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      return this.deathTimer < DEATH_FADE_FRAMES;
    }

    this.lifeTimer--;
    if (this.lifeTimer <= 0) {
      this.alive = false;
      return true;
    }

    // Update target to current player position
    if (playerX !== undefined) this.targetX = playerX;
    if (playerY !== undefined) this.targetY = playerY;

    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    this.vx = (dx / dist) * this.rushSpeed;
    this.vy = (dy / dist) * this.rushSpeed;
    this.facingRight = dx > 0;

    this.x += this.vx;
    this.y += this.vy;

    return true;
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  stomp(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  hit(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) this.alive = false;
  }

  draw(ctx, spriteRenderer, camera) {
    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    let alpha;
    if (!this.alive) {
      alpha = 1 - (this.deathTimer / DEATH_FADE_FRAMES);
    } else {
      // Flicker when about to expire
      alpha = this.lifeTimer < 30 ? (this.lifeTimer % 4 < 2 ? 1 : 0.4) : 1;
    }
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'shadow_minion', this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ────────────────────────────────────────────────────────────
// ██  BOSS CLASSES
// ────────────────────────────────────────────────────────────

// Shared boss base mixin (applied in each constructor)
function initBossBase(boss, hp, name) {
  boss.hp = hp;
  boss.maxHp = hp;
  boss.alive = true;
  boss.stunTimer = 0;
  boss.stunDuration = 0;
  boss.state = 'idle';
  boss.stateTimer = 0;
  boss.bossName = name;
  boss.name = name;            // game.js accesses .name
  boss.active = false;
  boss.defeated = false;
  boss.deathTimer = 0;
  boss.scoreValue = hp * 500;  // game.js accesses .scoreValue
  boss.damage = 2;             // game.js accesses .damage
  boss.projectiles = [];       // game.js iterates .projectiles

  // game.js checks .stunned (boolean)
  Object.defineProperty(boss, 'stunned', {
    get() { return this.stunTimer > 0; },
    configurable: true,
  });
}

const BOSS_DEATH_FRAMES = 60;

// ── Crystal Golem (Level 2) ────────────────────────────────

export class CrystalGolem {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 36;
    this.h = 40;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.facingRight = false;

    initBossBase(this, 6, 'Crystal Golem');

    this.walkSpeed = 0.8;
    this.slamRange = 60;
    this.slamMissCount = 0;
    this.shockwaveActive = false;
    this.shockwaveTimer = 0;
    this.throwTimer = 0;
    this.throwCooldown = 180;
    this.crystalShards = [];
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      this._updateShards(level);
      return this.deathTimer < BOSS_DEATH_FRAMES;
    }
    if (!this.active) return true;

    this.stateTimer++;
    this.throwTimer++;

    const dx = (playerX !== undefined) ? playerX - this.x : 0;
    this.facingRight = dx > 0;

    switch (this.state) {
      case 'idle':
        if (this.stateTimer > 30) this._setState('walk');
        break;

      case 'walk':
        this.vx = dx > 0 ? this.walkSpeed : -this.walkSpeed;
        moveEntity(this, level);

        if (Math.abs(dx) < this.slamRange) {
          this._setState('slam');
        } else if (this.throwTimer >= this.throwCooldown) {
          this._setState('throw');
        }
        break;

      case 'slam':
        this.vx = 0;
        if (this.stateTimer === 10) {
          this.shockwaveActive = true;
          this.shockwaveTimer = 15;
        }
        if (this.shockwaveTimer > 0) {
          this.shockwaveTimer--;
          if (this.shockwaveTimer <= 0) this.shockwaveActive = false;
        }
        if (this.stateTimer > 30) {
          // Check if slam missed — if player is not nearby
          if (playerX !== undefined && Math.abs(dx) > this.slamRange + 20) {
            this.slamMissCount++;
          }
          if (this.slamMissCount >= 2) {
            this._setState('stunned');
            this.stunTimer = 60;
            this.stunDuration = 60;
            this.slamMissCount = 0;
          } else {
            this._setState('walk');
          }
        }
        moveEntity(this, level);
        break;

      case 'throw':
        this.vx = 0;
        if (this.stateTimer === 15 && playerX !== undefined && playerY !== undefined) {
          const tdx = playerX - this.x;
          const tdy = playerY - this.y;
          const dist = Math.sqrt(tdx * tdx + tdy * tdy) || 1;
          this.crystalShards.push({
            x: this.x + this.w / 2,
            y: this.y,
            vx: (tdx / dist) * 3,
            vy: Math.min((tdy / dist) * 3, -1),
            alive: true,
            bounced: false,
          });
          this.throwTimer = 0;
        }
        if (this.stateTimer > 30) this._setState('walk');
        moveEntity(this, level);
        break;

      case 'stunned':
        this.vx = 0;
        this.stunTimer--;
        if (this.stunTimer <= 0) this._setState('walk');
        moveEntity(this, level);
        break;
    }

    this._updateShards(level);
    return true;
  }

  _updateShards(level) {
    for (let i = this.crystalShards.length - 1; i >= 0; i--) {
      const s = this.crystalShards[i];
      s.vy += 0.15; // gravity arc
      s.x += s.vx;
      s.y += s.vy;
      if (projectileHitsSolid(s, level)) {
        if (!s.bounced) {
          s.vx *= -0.6;
          s.vy *= -0.5;
          s.bounced = true;
        } else {
          this.crystalShards.splice(i, 1);
        }
      }
      // Remove if off-screen far
      if (s.y > (level.heightPx || 1000) + 50) {
        this.crystalShards.splice(i, 1);
      }
    }
  }

  getShockwaveHitbox() {
    if (!this.shockwaveActive) return null;
    return {
      x: this.x - 80,
      y: this.y + this.h - 10,
      w: this.w + 160,
      h: 10,
    };
  }

  _setState(s) {
    this.state = s;
    this.stateTimer = 0;
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  stomp(damage = 1) {
    if (this.state === 'stunned') {
      this.hp -= damage;
      if (this.hp <= 0) { this.alive = false; this.defeated = true; }
      return true;
    }
    return false;
  }

  hit(damage = 1) {
    if (this.state === 'stunned') {
      // Full damage when stunned
      this.hp -= damage;
    } else {
      // Reduced damage when not stunned (armor)
      this.hp -= Math.max(damage * 0.5, 0.5);
    }
    if (this.hp <= 0) { this.alive = false; this.defeated = true; }
    return true;
  }

  draw(ctx, spriteRenderer, camera) {
    // Draw shards
    for (const s of this.crystalShards) {
      if (!camera.isVisible(s.x, s.y, 8, 8)) continue;
      spriteRenderer.draw(ctx, 'crystal_shard', s.x, s.y, 8, 8, s.vx > 0);
    }

    // Shockwave effect
    if (this.shockwaveActive) {
      const sb = this.getShockwaveHitbox();
      if (sb && camera.isVisible(sb.x, sb.y, sb.w, sb.h)) {
        spriteRenderer.draw(ctx, 'shockwave', sb.x, sb.y, sb.w, sb.h, this.facingRight);
      }
    }

    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    let alpha = 1;
    if (!this.alive) {
      alpha = 1 - (this.deathTimer / BOSS_DEATH_FRAMES);
    } else if (this.state === 'stunned') {
      alpha = (this.stunTimer % 4 < 2) ? 1 : 0.6; // flicker
    }
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'crystal_golem', this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ── Sky Serpent (Level 3) ──────────────────────────────────

export class SkySerpent {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 20;
    this.h = 16;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.facingRight = true;

    initBossBase(this, 8, 'Sky Serpent');

    this.segments = [];
    this.positionHistory = [];
    const segmentSpacing = 12;
    for (let i = 0; i < 6; i++) {
      this.segments.push({
        x: x - (i + 1) * segmentSpacing,
        y: y,
        w: 16,
        h: 16,
      });
    }
    // Pre-fill history
    for (let i = 0; i < 100; i++) {
      this.positionHistory.push({ x: this.x, y: this.y });
    }

    this.sineTimer = 0;
    this.weaveSpeed = 2;
    this.chargeTarget = { x: 0, y: 0 };
    this.lightningX = 0;
    this.lightningActive = false;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      return this.deathTimer < BOSS_DEATH_FRAMES;
    }
    if (!this.active) return true;

    this.stateTimer++;

    switch (this.state) {
      case 'idle':
        this._setState('weave');
        break;

      case 'weave':
        this.sineTimer += 0.05;
        this.x += this.facingRight ? this.weaveSpeed : -this.weaveSpeed;
        this.y = this.y + Math.cos(this.sineTimer) * 1.5;

        // Bounce off level edges
        if (level.widthPx) {
          if (this.x > level.widthPx - 40) this.facingRight = false;
          if (this.x < 40) this.facingRight = true;
        }

        if (this.stateTimer > 120) {
          this._setState('charge');
          if (playerX !== undefined && playerY !== undefined) {
            this.chargeTarget = { x: playerX, y: playerY };
          }
        }
        break;

      case 'charge': {
        const cdx = this.chargeTarget.x - this.x;
        const cdy = this.chargeTarget.y - this.y;
        const cdist = Math.sqrt(cdx * cdx + cdy * cdy) || 1;
        this.x += (cdx / cdist) * 4;
        this.y += (cdy / cdist) * 4;
        this.facingRight = cdx > 0;

        if (cdist < 20 || this.stateTimer > 60) {
          this._setState('lightning');
          this.lightningX = playerX !== undefined ? playerX : this.x;
        }
        break;
      }

      case 'lightning':
        // Charge up for 30 frames, then fire
        if (this.stateTimer === 30) {
          this.lightningActive = true;
        }
        if (this.stateTimer === 40) {
          this.lightningActive = false;
          this._setState('stunned');
          this.stunTimer = 45;
          this.stunDuration = 45;
        }
        break;

      case 'stunned':
        this.stunTimer--;
        this.vy = 0.3; // drift down slightly
        this.y += this.vy;
        if (this.stunTimer <= 0) {
          this._setState('weave');
        }
        break;
    }

    // Record position history for body segments
    this.positionHistory.unshift({ x: this.x, y: this.y });
    if (this.positionHistory.length > 100) this.positionHistory.pop();

    // Update segment positions from history
    const spacing = 10;
    for (let i = 0; i < this.segments.length; i++) {
      const histIdx = (i + 1) * spacing;
      if (histIdx < this.positionHistory.length) {
        this.segments[i].x = this.positionHistory[histIdx].x;
        this.segments[i].y = this.positionHistory[histIdx].y;
      }
    }

    return true;
  }

  getLightningHitbox() {
    if (!this.lightningActive) return null;
    return {
      x: this.lightningX - 16,
      y: 0,
      w: 32,
      h: (this.y + this.h) || 270,
    };
  }

  _setState(s) {
    this.state = s;
    this.stateTimer = 0;
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  /** Only head is stompable, and only when stunned. */
  stomp(damage = 1) {
    if (this.state === 'stunned') {
      this.hp -= damage;
      if (this.hp <= 0) { this.alive = false; this.defeated = true; }
      return true;
    }
    return false;
  }

  hit(damage = 1) {
    if (this.state === 'stunned') {
      this.hp -= damage;
    } else {
      this.hp -= Math.max(damage * 0.5, 0.5);
    }
    if (this.hp <= 0) { this.alive = false; this.defeated = true; }
    return true;
  }

  draw(ctx, spriteRenderer, camera) {
    // Lightning effect
    if (this.lightningActive) {
      const lb = this.getLightningHitbox();
      if (lb) {
        spriteRenderer.draw(ctx, 'lightning_bolt', lb.x, lb.y, lb.w, lb.h, true);
      }
    }

    // Draw body segments back to front
    for (let i = this.segments.length - 1; i >= 0; i--) {
      const seg = this.segments[i];
      if (!camera.isVisible(seg.x, seg.y, seg.w, seg.h)) continue;
      spriteRenderer.draw(ctx, 'serpent_body', seg.x, seg.y, seg.w, seg.h, this.facingRight);
    }

    // Draw head
    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    let alpha = 1;
    if (!this.alive) alpha = 1 - (this.deathTimer / BOSS_DEATH_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'serpent_head', this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ── Forge Guardian (Level 4) ──────────────────────────────

export class ForgeGuardian {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 40;
    this.h = 44;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.facingRight = false;

    initBossBase(this, 8, 'Forge Guardian');

    this.swingCount = 0;
    this.shockwaveActive = false;
    this.shockwaveTimer = 0;
    this.geysers = [];
    this.hammerStuckTimer = 0;
    this.walkSpeed = 1.0;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      this._updateGeysers();
      return this.deathTimer < BOSS_DEATH_FRAMES;
    }
    if (!this.active) return true;

    this.stateTimer++;
    const dx = (playerX !== undefined) ? playerX - this.x : 0;
    if (playerX !== undefined) {
      this.facingRight = dx > 0;
    }

    switch (this.state) {
      case 'idle':
        // Chase the player
        this.vx = dx > 0 ? this.walkSpeed : -this.walkSpeed;
        if (this.stateTimer > 40) this._setState('chase');
        break;

      case 'chase':
        // Walk toward player, attack when close
        this.vx = dx > 0 ? this.walkSpeed : -this.walkSpeed;
        if (Math.abs(dx) < 70) {
          this._setState('hammerSwing');
        } else if (this.stateTimer > 90) {
          // If player is far, do lava geysers
          this._setState('lavaGeyser');
        }
        break;

      case 'hammerSwing':
        this.vx = 0;
        if (this.stateTimer === 15) {
          this.shockwaveActive = true;
          this.shockwaveTimer = 12;
          this.swingCount++;
        }
        if (this.shockwaveTimer > 0) {
          this.shockwaveTimer--;
          if (this.shockwaveTimer <= 0) this.shockwaveActive = false;
        }
        if (this.stateTimer > 30) {
          if (this.swingCount >= 3) {
            this._setState('hammerStuck');
            this.hammerStuckTimer = 50;
            this.swingCount = 0;
          } else {
            this._setState('chase');
          }
        }
        break;

      case 'lavaGeyser':
        this.vx = 0;
        if (this.stateTimer === 1) {
          // Spawn 3 geysers near the player
          for (let i = 0; i < 3; i++) {
            const gx = (playerX || this.x) + (i - 1) * 50 + (Math.random() - 0.5) * 30;
            this.geysers.push({
              x: gx,
              y: (level.heightPx || 270) - TILE_SIZE,
              w: 16,
              h: 0,
              timer: 0,
              maxH: 60 + Math.random() * 30,
              rising: true,
            });
          }
        }
        if (this.stateTimer > 60) this._setState('chase');
        break;

      case 'hammerStuck':
        this.vx = 0;
        this.hammerStuckTimer--;
        if (this.hammerStuckTimer <= 0) this._setState('chase');
        break;

      case 'stunned':
        this.vx = 0;
        this.stunTimer--;
        if (this.stunTimer <= 0) this._setState('chase');
        break;
    }

    moveEntity(this, level);
    this._updateGeysers();
    return true;
  }

  _updateGeysers() {
    for (let i = this.geysers.length - 1; i >= 0; i--) {
      const g = this.geysers[i];
      g.timer++;
      if (g.rising) {
        g.h = Math.min(g.h + 3, g.maxH);
        if (g.h >= g.maxH) g.rising = false;
      } else {
        g.h -= 2;
        if (g.h <= 0) {
          this.geysers.splice(i, 1);
        }
      }
    }
  }

  getShockwaveHitbox() {
    if (!this.shockwaveActive) return null;
    return {
      x: this.x - 60,
      y: this.y + this.h - 8,
      w: this.w + 120,
      h: 8,
    };
  }

  _setState(s) {
    this.state = s;
    this.stateTimer = 0;
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  /** Vulnerable when hammer is stuck. */
  stomp(damage = 1) {
    if (this.state === 'hammerStuck') {
      this.hp -= damage;
      if (this.hp <= 0) { this.alive = false; this.defeated = true; }
      return true;
    }
    return false;
  }

  hit(damage = 1) {
    if (this.state === 'hammerStuck') {
      this.hp -= damage;
    } else {
      this.hp -= Math.max(damage * 0.5, 0.5);
    }
    if (this.hp <= 0) { this.alive = false; this.defeated = true; }
    return true;
  }

  draw(ctx, spriteRenderer, camera) {
    // Draw geysers
    for (const g of this.geysers) {
      if (g.h > 0) {
        const gy = g.y - g.h;
        if (camera.isVisible(g.x, gy, g.w, g.h)) {
          spriteRenderer.draw(ctx, 'lava_geyser', g.x, gy, g.w, g.h, true);
        }
      }
    }

    // Draw shockwave
    if (this.shockwaveActive) {
      const sb = this.getShockwaveHitbox();
      if (sb && camera.isVisible(sb.x, sb.y, sb.w, sb.h)) {
        spriteRenderer.draw(ctx, 'shockwave', sb.x, sb.y, sb.w, sb.h, this.facingRight);
      }
    }

    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    let alpha = 1;
    if (!this.alive) {
      alpha = 1 - (this.deathTimer / BOSS_DEATH_FRAMES);
    } else if (this.state === 'hammerStuck') {
      alpha = (this.stateTimer % 6 < 3) ? 1 : 0.7;
    }
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'forge_guardian', this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ── Ice Wyrm (Level 6) ────────────────────────────────────

export class IceWyrm {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 24;
    this.h = 20;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.facingRight = true;

    initBossBase(this, 10, 'Ice Wyrm');

    this.segments = [];
    for (let i = 0; i < 5; i++) {
      this.segments.push({ x: x - (i + 1) * 14, y: y, w: 18, h: 18 });
    }
    this.positionHistory = [];
    for (let i = 0; i < 80; i++) {
      this.positionHistory.push({ x: this.x, y: this.y });
    }

    this.underground = false;
    this.emergeX = x;
    this.emergeY = y;
    this.iceBreathActive = false;
    this.iceBreathTimer = 0;
    this.tailWhipActive = false;
    this.particles = []; // telegraph particles
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      return this.deathTimer < BOSS_DEATH_FRAMES;
    }
    if (!this.active) return true;

    this.stateTimer++;

    switch (this.state) {
      case 'idle':
        this._setState('burrow');
        break;

      case 'burrow':
        this.underground = true;
        // Telegraph with particles near emergence point
        if (this.stateTimer === 1 && playerX !== undefined) {
          this.emergeX = playerX;
          this.emergeY = playerY !== undefined ? playerY - 20 : this.y;
        }
        // Spawn ice/snow particles to warn player
        if (this.stateTimer % 10 === 0 && this.stateTimer < 50) {
          this.particles.push({
            x: this.emergeX + (Math.random() - 0.5) * 30,
            y: this.emergeY + 20,
            vy: -1,
            timer: 20,
          });
        }
        if (this.stateTimer > 60) this._setState('emerge');
        break;

      case 'emerge':
        this.underground = false;
        this.x = this.emergeX;
        this.y = this.emergeY;
        // Vulnerable for 30 frames
        if (this.stateTimer > 30) this._setState('iceBreath');
        break;

      case 'iceBreath':
        this.iceBreathActive = true;
        this.iceBreathTimer++;
        if (playerX !== undefined) this.facingRight = playerX > this.x;
        if (this.stateTimer > 45) {
          this.iceBreathActive = false;
          this.iceBreathTimer = 0;
          this._setState('tailWhip');
        }
        break;

      case 'tailWhip':
        this.tailWhipActive = this.stateTimer >= 10 && this.stateTimer <= 25;
        if (this.stateTimer > 35) {
          this.tailWhipActive = false;
          this._setState('submerge');
        }
        break;

      case 'submerge':
        this.vy = 3;
        this.y += this.vy;
        if (this.stateTimer > 20) {
          this.underground = true;
          this._setState('burrow');
        }
        break;
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.y += p.vy;
      p.timer--;
      if (p.timer <= 0) this.particles.splice(i, 1);
    }

    // Update body segments from position history
    if (!this.underground) {
      this.positionHistory.unshift({ x: this.x, y: this.y });
      if (this.positionHistory.length > 80) this.positionHistory.pop();
      const spacing = 8;
      for (let i = 0; i < this.segments.length; i++) {
        const histIdx = (i + 1) * spacing;
        if (histIdx < this.positionHistory.length) {
          this.segments[i].x = this.positionHistory[histIdx].x;
          this.segments[i].y = this.positionHistory[histIdx].y;
        }
      }
    }

    return true;
  }

  getIceBreathHitbox() {
    if (!this.iceBreathActive) return null;
    const bx = this.facingRight ? this.x + this.w : this.x - 50;
    return { x: bx, y: this.y - 10, w: 50, h: 30 };
  }

  getTailWhipHitbox() {
    if (!this.tailWhipActive || this.segments.length === 0) return null;
    const tail = this.segments[this.segments.length - 1];
    return { x: tail.x - 20, y: tail.y, w: 60, h: tail.h };
  }

  _setState(s) {
    this.state = s;
    this.stateTimer = 0;
  }

  getHitbox() {
    if (this.underground) return null;
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  stomp(damage = 1) {
    if (this.underground) return false;
    this.hp -= damage;
    if (this.hp <= 0) { this.alive = false; this.defeated = true; }
    return true;
  }

  hit(damage = 1) {
    if (this.underground) return false;
    this.hp -= damage;
    if (this.hp <= 0) { this.alive = false; this.defeated = true; }
    return true;
  }

  draw(ctx, spriteRenderer, camera) {
    // Telegraph particles
    for (const p of this.particles) {
      ctx.globalAlpha = p.timer / 20;
      spriteRenderer.draw(ctx, 'ice_particle', p.x, p.y, 4, 4, true);
    }
    ctx.globalAlpha = 1;

    if (this.underground) return;

    // Ice breath effect
    if (this.iceBreathActive) {
      const ib = this.getIceBreathHitbox();
      if (ib && camera.isVisible(ib.x, ib.y, ib.w, ib.h)) {
        spriteRenderer.draw(ctx, 'ice_breath', ib.x, ib.y, ib.w, ib.h, this.facingRight);
      }
    }

    // Body segments back to front
    for (let i = this.segments.length - 1; i >= 0; i--) {
      const seg = this.segments[i];
      if (!camera.isVisible(seg.x, seg.y, seg.w, seg.h)) continue;
      spriteRenderer.draw(ctx, 'wyrm_body', seg.x, seg.y, seg.w, seg.h, this.facingRight);
    }

    // Head
    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    let alpha = 1;
    if (!this.alive) alpha = 1 - (this.deathTimer / BOSS_DEATH_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'wyrm_head', this.x, this.y, this.w, this.h, this.facingRight);
    ctx.globalAlpha = 1;
  }
}

// ── Swamp Hydra (Level 7) ─────────────────────────────────

export class SwampHydra {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 40;
    this.h = 36;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.facingRight = false;

    initBossBase(this, 10, 'Swamp Hydra');

    // 3 independent heads
    this.heads = [
      this._createHead(0, 4),
      this._createHead(1, 3),
      this._createHead(2, 3),
    ];
    this.maxHeads = 5;
    this.bodyVulnerable = false;
    this.bodyVulnerableTimer = 0;
    this.poisonBalls = [];
  }

  _createHead(index, hp) {
    const offsets = [
      { ox: -10, oy: -20 },
      { ox: 10, oy: -22 },
      { ox: 25, oy: -18 },
      { ox: -20, oy: -16 },
      { ox: 35, oy: -14 },
    ];
    const off = offsets[index] || { ox: 0, oy: -20 };
    return {
      hp,
      maxHp: hp,
      alive: true,
      cauterized: false,
      offsetX: off.ox,
      offsetY: off.oy,
      lungeTimer: 60 + index * 30,
      lunging: false,
      lungeX: 0,
      lungeY: 0,
    };
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      return this.deathTimer < BOSS_DEATH_FRAMES;
    }
    if (!this.active) return true;

    this.stateTimer++;

    // Check if all heads destroyed/cauterized
    const aliveHeads = this.heads.filter(h => h.alive);
    if (aliveHeads.length === 0) {
      this.bodyVulnerable = true;
      this.bodyVulnerableTimer++;
      if (this.bodyVulnerableTimer > 40) {
        // Regrow heads that weren't cauterized (handled per-head on death)
        this.bodyVulnerable = false;
        this.bodyVulnerableTimer = 0;
      }
    } else {
      this.bodyVulnerable = false;
      this.bodyVulnerableTimer = 0;
    }

    // Update each head
    for (const head of this.heads) {
      if (!head.alive) continue;

      head.lungeTimer--;
      if (head.lungeTimer <= 0 && !head.lunging) {
        head.lunging = true;
        head.lungeX = playerX !== undefined ? playerX : this.x;
        head.lungeY = playerY !== undefined ? playerY : this.y - 20;

        // Spit poison ball
        const dx = head.lungeX - (this.x + head.offsetX);
        const dy = head.lungeY - (this.y + head.offsetY);
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        this.poisonBalls.push({
          x: this.x + head.offsetX + this.w / 2,
          y: this.y + head.offsetY,
          vx: (dx / dist) * 2.5,
          vy: (dy / dist) * 2.5,
          timer: 0,
        });
      }

      if (head.lunging) {
        head.lungeTimer++;
        if (head.lungeTimer > 20) {
          head.lunging = false;
          head.lungeTimer = 80 + Math.floor(Math.random() * 40);
        }
      }
    }

    // Update poison balls
    for (let i = this.poisonBalls.length - 1; i >= 0; i--) {
      const pb = this.poisonBalls[i];
      pb.x += pb.vx;
      pb.y += pb.vy;
      pb.timer++;
      if (pb.timer > 90 || projectileHitsSolid(pb, level)) {
        this.poisonBalls.splice(i, 1);
      }
    }

    moveEntity(this, level);
    return true;
  }

  /**
   * Damage a specific head.
   * @param {number} headIndex
   * @param {number} damage
   * @param {boolean} isFire - if true, cauterizes the stump
   */
  hitHead(headIndex, damage, isFire = false) {
    const head = this.heads[headIndex];
    if (!head || !head.alive) return;

    head.hp -= damage;
    if (head.hp <= 0) {
      head.alive = false;
      if (isFire) {
        head.cauterized = true;
      } else if (this.heads.length < this.maxHeads) {
        // Grow 2 smaller heads to replace
        const newIdx = this.heads.length;
        this.heads.push(this._createHead(newIdx, 2));
        if (this.heads.length < this.maxHeads) {
          this.heads.push(this._createHead(this.heads.length, 2));
        }
      }
    }
  }

  _setState(s) {
    this.state = s;
    this.stateTimer = 0;
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  /** Get head hitboxes for individual targeting. */
  getHeadHitboxes() {
    return this.heads
      .map((h, i) => {
        if (!h.alive) return null;
        return {
          index: i,
          x: this.x + h.offsetX + this.w / 2 - 6,
          y: this.y + h.offsetY,
          w: 12,
          h: 12,
        };
      })
      .filter(Boolean);
  }

  stomp(damage = 1) {
    if (this.bodyVulnerable) {
      this.hp -= damage;
      if (this.hp <= 0) { this.alive = false; this.defeated = true; }
      return true;
    }
    return false;
  }

  hit(damage = 1) {
    if (this.bodyVulnerable) {
      this.hp -= damage;
    } else {
      this.hp -= Math.max(damage * 0.5, 0.5);
    }
    if (this.hp <= 0) { this.alive = false; this.defeated = true; }
    return true;
  }

  draw(ctx, spriteRenderer, camera) {
    // Poison balls
    for (const pb of this.poisonBalls) {
      if (camera.isVisible(pb.x, pb.y, 8, 8)) {
        spriteRenderer.draw(ctx, 'poison_ball', pb.x, pb.y, 8, 8, true);
      }
    }

    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;

    let alpha = 1;
    if (!this.alive) alpha = 1 - (this.deathTimer / BOSS_DEATH_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    // Body
    const bodySprite = this.bodyVulnerable ? 'hydra_body_vulnerable' : 'hydra_body';
    spriteRenderer.draw(ctx, bodySprite, this.x, this.y, this.w, this.h, this.facingRight);

    // Heads
    for (const head of this.heads) {
      if (!head.alive) {
        // Draw stump — cauterized or normal
        const stumpSprite = head.cauterized ? 'hydra_stump_burnt' : 'hydra_stump';
        spriteRenderer.draw(
          ctx, stumpSprite,
          this.x + head.offsetX + this.w / 2 - 6, this.y + head.offsetY, 12, 12, this.facingRight,
        );
        continue;
      }
      const headSprite = head.lunging ? 'hydra_head_attack' : 'hydra_head';
      spriteRenderer.draw(
        ctx, headSprite,
        this.x + head.offsetX + this.w / 2 - 6, this.y + head.offsetY, 12, 12, this.facingRight,
      );
    }

    ctx.globalAlpha = 1;
  }
}

// ── Bone Dragon (Level 8) ─────────────────────────────────

export class BoneDragon {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 44;
    this.h = 40;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.facingRight = false;

    initBossBase(this, 12, 'Bone Dragon');

    this.flySpeed = 2;
    this.swoopTarget = { x: 0, y: 0 };
    this.wingBuffetActive = false;
    this.wingBuffetDir = 0; // -1 or 1
    this.boneShards = [];
    this.roarTimer = 0;
    this.roaring = false;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      this._updateShards(level);
      return this.deathTimer < BOSS_DEATH_FRAMES;
    }
    if (!this.active) return true;

    this.stateTimer++;
    if (playerX !== undefined) this.facingRight = playerX > this.x;

    switch (this.state) {
      case 'idle':
        this._setState('fly');
        break;

      case 'fly': {
        // Swoop around arena in a figure pattern
        const t = this.stateTimer * 0.03;
        const arenaW = level.widthPx || 480;
        const arenaH = level.heightPx || 270;
        this.x += Math.cos(t) * this.flySpeed;
        this.y += Math.sin(t * 2) * (this.flySpeed * 0.5);

        // Clamp
        this.x = clamp(this.x, 20, arenaW - this.w - 20);
        this.y = clamp(this.y, 20, arenaH - this.h - 60);

        if (this.stateTimer > 90) {
          // Cycle through attacks
          const attacks = ['wingBuffet', 'boneBreath', 'roar'];
          const next = attacks[Math.floor(Math.random() * attacks.length)];
          this._setState(next);
        }
        break;
      }

      case 'wingBuffet':
        this.wingBuffetActive = true;
        // Push toward arena edge
        this.wingBuffetDir = (playerX !== undefined && playerX < this.x) ? -1 : 1;
        if (this.stateTimer > 30) {
          this.wingBuffetActive = false;
          this._setState('fly');
        }
        break;

      case 'boneBreath':
        if (this.stateTimer === 15) {
          // Fire bone shards in spread pattern
          const baseAngle = playerX !== undefined
            ? Math.atan2((playerY || this.y) - this.y, playerX - this.x)
            : (this.facingRight ? 0 : Math.PI);
          for (let i = -2; i <= 2; i++) {
            const angle = baseAngle + i * 0.25;
            this.boneShards.push({
              x: this.x + this.w / 2,
              y: this.y + this.h / 2,
              vx: Math.cos(angle) * 3,
              vy: Math.sin(angle) * 3,
              timer: 0,
            });
          }
        }
        if (this.stateTimer > 30) this._setState('fly');
        break;

      case 'roar':
        this.roaring = true;
        // Channeling for 40 frames — heal 2 HP, vulnerable
        if (this.stateTimer >= 40) {
          this.hp = Math.min(this.hp + 2, this.maxHp);
          this.roaring = false;
          this._setState('fly');
        }
        break;

      case 'stunned':
        this.stunTimer--;
        this.vy = 0.5;
        this.y += this.vy;
        if (this.stunTimer <= 0) this._setState('fly');
        break;
    }

    this._updateShards(level);
    return true;
  }

  _updateShards(level) {
    for (let i = this.boneShards.length - 1; i >= 0; i--) {
      const s = this.boneShards[i];
      s.x += s.vx;
      s.y += s.vy;
      s.timer++;
      if (s.timer > 60 || projectileHitsSolid(s, level)) {
        this.boneShards.splice(i, 1);
      }
    }
  }

  /** Wind pushback vector for the player. */
  getWindPushback() {
    if (!this.wingBuffetActive) return null;
    return { vx: this.wingBuffetDir * 3, vy: 0 };
  }

  _setState(s) {
    this.state = s;
    this.stateTimer = 0;
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  /** Stompable/fireable during roar. */
  stomp(damage = 1) {
    if (this.roaring) {
      this.hp -= damage;
      this.roaring = false;
      this._setState('stunned');
      this.stunTimer = 30;
      if (this.hp <= 0) { this.alive = false; this.defeated = true; }
      return true;
    }
    return false;
  }

  hit(damage = 1) {
    if (this.roaring) {
      this.hp -= damage;
      this.roaring = false;
      this._setState('stunned');
      this.stunTimer = 30;
      if (this.hp <= 0) { this.alive = false; this.defeated = true; }
      return true;
    }
    return false;
  }

  draw(ctx, spriteRenderer, camera) {
    // Bone shards
    for (const s of this.boneShards) {
      if (camera.isVisible(s.x, s.y, 6, 6)) {
        spriteRenderer.draw(ctx, 'bone_shard', s.x, s.y, 6, 6, s.vx > 0);
      }
    }

    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    let alpha = 1;
    if (!this.alive) alpha = 1 - (this.deathTimer / BOSS_DEATH_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    const sprite = this.roaring ? 'bone_dragon_roar' : 'bone_dragon';
    spriteRenderer.draw(ctx, sprite, this.x, this.y, this.w, this.h, this.facingRight);

    // Wing buffet visual
    if (this.wingBuffetActive) {
      const windX = this.wingBuffetDir > 0 ? this.x + this.w : this.x - 30;
      spriteRenderer.draw(ctx, 'wind_effect', windX, this.y, 30, this.h, this.wingBuffetDir > 0);
    }

    ctx.globalAlpha = 1;
  }
}

// ── Dark Knight Captain (Level 9) ─────────────────────────

export class DarkKnightCaptain {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 24;
    this.h = 28;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.facingRight = false;

    initBossBase(this, 10, 'Dark Knight Captain');

    this.shieldHp = 3;
    this.shieldMaxHp = 3;
    this.hasShield = true;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.comboActive = false;
    this.summonTimer = 0;
    this.summonCooldown = 200;
    this.dashSpeed = 5;
    this.minions = [];
    this.slashHitbox = null;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      this._updateMinions(level, playerX, playerY);
      return this.deathTimer < BOSS_DEATH_FRAMES;
    }
    if (!this.active) return true;

    this.stateTimer++;
    this.summonTimer++;
    if (playerX !== undefined) this.facingRight = playerX > this.x;

    switch (this.state) {
      case 'idle':
        if (this.stateTimer > 20) {
          this._setState(this.hasShield ? 'guard' : 'dash');
        }
        break;

      case 'guard':
        // Walk toward player slowly
        if (playerX !== undefined) {
          this.vx = (playerX > this.x ? 1 : -1) * 0.8;
        }
        moveEntity(this, level);

        if (this.stateTimer > 60) this._setState('combo');
        if (this.summonTimer >= this.summonCooldown && this.hasShield) {
          this._setState('summon');
        }
        break;

      case 'combo':
        this.comboTimer++;
        // 3-hit combo, each 12 frames apart
        if (this.comboTimer % 12 === 1 && this.comboCount < 3) {
          this.comboActive = true;
          this.comboCount++;
          const slashX = this.facingRight ? this.x + this.w : this.x - 24;
          this.slashHitbox = { x: slashX, y: this.y + 4, w: 24, h: this.h - 8 };
        }
        if (this.comboTimer % 12 === 6) {
          this.comboActive = false;
          this.slashHitbox = null;
        }
        if (this.comboCount >= 3 && this.comboTimer > 40) {
          this.comboCount = 0;
          this.comboTimer = 0;
          this.comboActive = false;
          this.slashHitbox = null;
          this._setState('guard');
        }
        moveEntity(this, level);
        break;

      case 'summon':
        if (this.stateTimer === 10) {
          // Spawn a dark knight minion
          const spawnX = this.x + (this.facingRight ? 40 : -40);
          this.minions.push(new DarkKnight(
            spawnX, this.y + (this.h - 22),
            spawnX - 60, spawnX + 60,
          ));
          this.summonTimer = 0;
        }
        if (this.stateTimer > 30) this._setState('guard');
        moveEntity(this, level);
        break;

      case 'dash':
        // Without shield: fast aggressive dashes
        this.vx = (this.facingRight ? 1 : -1) * this.dashSpeed;
        moveEntity(this, level);
        if (this.stateTimer > 20) {
          this.vx = 0;
          this._setState('combo');
        }
        break;

      case 'stunned':
        this.vx = 0;
        this.stunTimer--;
        moveEntity(this, level);
        if (this.stunTimer <= 0) {
          this._setState(this.hasShield ? 'guard' : 'dash');
        }
        break;
    }

    this._updateMinions(level, playerX, playerY);
    return true;
  }

  _updateMinions(level, playerX, playerY) {
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const stillAlive = this.minions[i].update(level, playerX, playerY);
      if (!stillAlive) this.minions.splice(i, 1);
    }
  }

  /**
   * Hit the shield with a fireball.
   * @returns {boolean} true if shield absorbed, false if hit body
   */
  hitShield(damage = 1) {
    if (!this.hasShield) return false;
    this.shieldHp -= damage;
    if (this.shieldHp <= 0) {
      this.hasShield = false;
      this._setState('stunned');
      this.stunTimer = 60;
      this.stunDuration = 60;
    }
    return true;
  }

  _setState(s) {
    this.state = s;
    this.stateTimer = 0;
  }

  getHitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  stomp(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) { this.alive = false; this.defeated = true; }
    return true;
  }

  /**
   * Hit by fireball — shield blocks frontal attacks when shield is up.
   * @param {number} damage
   * @param {number} fromX
   */
  hit(damage = 1, fromX) {
    if (this.hasShield && fromX !== undefined) {
      const frontal = (this.facingRight && fromX > this.x) ||
                      (!this.facingRight && fromX < this.x);
      if (frontal) {
        this.hitShield(1);
        return false;
      }
    }
    this.hp -= damage;
    if (this.hp <= 0) { this.alive = false; this.defeated = true; }
    return true;
  }

  draw(ctx, spriteRenderer, camera) {
    // Draw minions
    for (const m of this.minions) {
      m.draw(ctx, spriteRenderer, camera);
    }

    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    let alpha = 1;
    if (!this.alive) alpha = 1 - (this.deathTimer / BOSS_DEATH_FRAMES);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    const sprite = this.hasShield ? 'dk_captain_shield' : 'dk_captain';
    spriteRenderer.draw(ctx, sprite, this.x, this.y, this.w, this.h, this.facingRight);

    // Slash effect
    if (this.comboActive && this.slashHitbox) {
      spriteRenderer.draw(
        ctx, 'sword_slash',
        this.slashHitbox.x, this.slashHitbox.y,
        this.slashHitbox.w, this.slashHitbox.h,
        this.facingRight,
      );
    }

    ctx.globalAlpha = 1;
  }
}

// ── Shadow Dragon (Level 10 — Final Boss) ─────────────────

export class ShadowDragon {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 48;
    this.h = 44;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.facingRight = false;

    initBossBase(this, 15, 'Shadow Dragon');

    // Phase tracking
    this.phase = 1;

    // Attack state
    this.clawHitbox = null;
    this.tailHitbox = null;
    this.darkFireballs = [];
    this.darkBeamActive = false;
    this.darkBeamY = 0;
    this.darkBeamSweepDir = 1;

    // Phase 2 additions
    this.shadowClone = null;
    this.teleporting = false;
    this.teleportTimer = 0;
    this.arenaDark = false;
    this.arenaDarkAlpha = 0;

    // Phase 3 additions
    this.shadowMinions = [];
    this.minionSpawnTimer = 0;
    this.minionSpawnCooldown = 120;

    // Attack cycle
    this.attackIndex = 0;
    this.speedMultiplier = 1;
  }

  _getPhase() {
    if (this.hp > 10) return 1;
    if (this.hp > 5) return 2;
    return 3;
  }

  update(level, playerX, playerY) {
    if (!this.alive) {
      this.deathTimer++;
      // Dramatic 3-second explosion (90 frames at 30fps)
      this._updateProjectiles(level);
      return this.deathTimer < 90;
    }
    if (!this.active) return true;

    this.stateTimer++;
    this.phase = this._getPhase();
    this.speedMultiplier = this.phase === 3 ? 1.5 : 1;

    if (playerX !== undefined) this.facingRight = playerX > this.x;

    switch (this.state) {
      case 'idle':
        if (this.stateTimer > 20) this._nextAttack();
        break;

      case 'clawSwipe':
        if (this.stateTimer === 8) {
          const cx = this.facingRight ? this.x + this.w : this.x - 30;
          this.clawHitbox = { x: cx, y: this.y + 5, w: 30, h: this.h - 10 };
        }
        if (this.stateTimer === 18) {
          this.clawHitbox = null;
        }
        if (this.stateTimer > 25) this._setState('idle');
        break;

      case 'darkFireball':
        if (this.stateTimer === 10 && playerX !== undefined && playerY !== undefined) {
          // Fire 3 dark fireballs aimed at player with slight spread
          for (let i = -1; i <= 1; i++) {
            const dx = playerX - this.x;
            const dy = (playerY + i * 15) - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const speed = 3 * this.speedMultiplier;
            this.darkFireballs.push({
              x: this.x + this.w / 2,
              y: this.y + this.h / 2,
              vx: (dx / dist) * speed,
              vy: (dy / dist) * speed,
              timer: 0,
            });
          }
        }
        if (this.stateTimer > 25) this._setState('idle');
        break;

      case 'tailSweep':
        if (this.stateTimer >= 10 && this.stateTimer <= 22) {
          const tw = this.w + 40;
          this.tailHitbox = {
            x: this.x - 20,
            y: this.y + this.h - 8,
            w: tw,
            h: 8,
          };
        } else {
          this.tailHitbox = null;
        }
        if (this.stateTimer > 30) this._setState('idle');
        break;

      // Phase 2 attacks
      case 'shadowClone':
        if (this.stateTimer === 1 && !this.shadowClone) {
          // Create a mirror-image clone with half HP
          this.shadowClone = {
            x: playerX !== undefined ? playerX + 60 : this.x + 80,
            y: this.y,
            w: this.w,
            h: this.h,
            hp: Math.ceil(this.hp / 2),
            alive: true,
            facingRight: !this.facingRight,
          };
        }
        if (this.stateTimer > 20) this._setState('idle');
        break;

      case 'teleportDash':
        this.teleporting = true;
        if (this.stateTimer === 15) {
          // Reappear behind player
          if (playerX !== undefined) {
            this.x = playerX + (this.facingRight ? -this.w - 10 : this.w + 10);
            if (playerY !== undefined) this.y = playerY - this.h / 2;
          }
          this.teleporting = false;
          this.facingRight = !this.facingRight;
        }
        if (this.stateTimer > 25) this._setState('clawSwipe');
        break;

      case 'arenaDarken':
        this.arenaDark = true;
        this.arenaDarkAlpha = Math.min(this.arenaDarkAlpha + 0.02, 0.7);
        if (this.stateTimer > 90) {
          this.arenaDark = false;
          this.arenaDarkAlpha = 0;
          this._setState('idle');
        }
        break;

      // Phase 3 attacks
      case 'summonMinions':
        if (this.stateTimer === 10) {
          for (let i = 0; i < 2; i++) {
            const spawnX = this.x + (i === 0 ? -40 : this.w + 40);
            this.shadowMinions.push(
              new ShadowMinion(spawnX, this.y, playerX, playerY),
            );
          }
        }
        if (this.stateTimer > 20) this._setState('idle');
        break;

      case 'darkBeam':
        if (this.stateTimer === 1) {
          this.darkBeamActive = true;
          this.darkBeamY = (level.heightPx || 270) - 24;
        }
        // Sweep beam across arena floor
        if (this.darkBeamActive) {
          this.darkBeamY -= this.darkBeamSweepDir * 0.5;
          if (this.darkBeamY < 40 || this.darkBeamY > (level.heightPx || 270) - 24) {
            this.darkBeamSweepDir *= -1;
          }
        }
        if (this.stateTimer > 60) {
          this.darkBeamActive = false;
          this._setState('stunned');
          this.stunTimer = 45;
          this.stunDuration = 45;
        }
        break;

      case 'stunned':
        this.stunTimer--;
        this.vx = 0;
        if (this.stunTimer <= 0) this._setState('idle');
        break;
    }

    // Update shadow clone
    if (this.shadowClone && this.shadowClone.alive) {
      // Clone mirrors main dragon's attacks at offset position
      // Simplified: just drift toward player
      if (playerX !== undefined) {
        const cdx = playerX - this.shadowClone.x;
        this.shadowClone.x += (cdx > 0 ? 1 : -1) * this.speedMultiplier;
        this.shadowClone.facingRight = cdx > 0;
      }
    }

    // Phase 3 minion spawning
    if (this.phase === 3) {
      this.minionSpawnTimer++;
    }

    this._updateProjectiles(level);
    this._updateMinions(level, playerX, playerY);
    return true;
  }

  _nextAttack() {
    const phase1 = ['clawSwipe', 'darkFireball', 'tailSweep'];
    const phase2 = ['clawSwipe', 'darkFireball', 'tailSweep', 'shadowClone', 'teleportDash', 'arenaDarken'];
    const phase3 = ['clawSwipe', 'darkFireball', 'tailSweep', 'teleportDash', 'summonMinions', 'darkBeam'];

    let attacks;
    if (this.phase === 1) attacks = phase1;
    else if (this.phase === 2) attacks = phase2;
    else attacks = phase3;

    this.attackIndex = (this.attackIndex + 1) % attacks.length;
    this._setState(attacks[this.attackIndex]);
  }

  _updateProjectiles(level) {
    for (let i = this.darkFireballs.length - 1; i >= 0; i--) {
      const f = this.darkFireballs[i];
      f.x += f.vx;
      f.y += f.vy;
      f.timer++;
      if (f.timer > 80 || projectileHitsSolid(f, level)) {
        this.darkFireballs.splice(i, 1);
      }
    }
  }

  _updateMinions(level, playerX, playerY) {
    for (let i = this.shadowMinions.length - 1; i >= 0; i--) {
      const alive = this.shadowMinions[i].update(level, playerX, playerY);
      if (!alive) this.shadowMinions.splice(i, 1);
    }
  }

  getDarkBeamHitbox() {
    if (!this.darkBeamActive) return null;
    return {
      x: 0,
      y: this.darkBeamY - 8,
      w: (this.x > 240) ? this.x : 480, // beam goes from dragon across arena
      h: 16,
    };
  }

  _setState(s) {
    this.state = s;
    this.stateTimer = 0;
  }

  getHitbox() {
    if (this.teleporting) return null;
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  stomp(damage = 1) {
    if (this.state === 'stunned' || this.state === 'darkBeam') {
      this.hp -= damage;
      if (this.hp <= 0) { this.alive = false; this.defeated = true; }
      return true;
    }
    return false;
  }

  hit(damage = 1) {
    this.hp -= damage;
    if (this.hp <= 0) { this.alive = false; this.defeated = true; }
    return true;
  }

  /** Damage the shadow clone. */
  hitClone(damage = 1) {
    if (this.shadowClone && this.shadowClone.alive) {
      this.shadowClone.hp -= damage;
      if (this.shadowClone.hp <= 0) {
        this.shadowClone.alive = false;
      }
    }
  }

  draw(ctx, spriteRenderer, camera) {
    // Arena darkness overlay (phase 2)
    if (this.arenaDark) {
      ctx.save();
      // Reset to screen coordinates for the overlay
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(0, 0, 0, ${this.arenaDarkAlpha})`;
      ctx.fillRect(0, 0, 480, 270);
      ctx.restore();
    }

    // Dark fireballs
    for (const f of this.darkFireballs) {
      if (camera.isVisible(f.x, f.y, 8, 8)) {
        spriteRenderer.draw(ctx, 'dark_fireball', f.x, f.y, 8, 8, f.vx > 0);
      }
    }

    // Dark beam
    if (this.darkBeamActive) {
      const db = this.getDarkBeamHitbox();
      if (db) {
        spriteRenderer.draw(ctx, 'dark_beam', db.x, db.y, db.w, db.h, true);
      }
    }

    // Shadow minions
    for (const m of this.shadowMinions) {
      m.draw(ctx, spriteRenderer, camera);
    }

    // Shadow clone
    if (this.shadowClone && this.shadowClone.alive) {
      ctx.globalAlpha = 0.6;
      spriteRenderer.draw(
        ctx, 'shadow_dragon',
        this.shadowClone.x, this.shadowClone.y,
        this.shadowClone.w, this.shadowClone.h,
        this.shadowClone.facingRight,
      );
      ctx.globalAlpha = 1;
    }

    // Main dragon
    if (!camera.isVisible(this.x, this.y, this.w, this.h)) return;
    let alpha = 1;
    if (!this.alive) {
      // Dramatic death: flash between visible and bright
      const progress = this.deathTimer / 90;
      alpha = (this.deathTimer % 4 < 2) ? 1 : 0.3;
      if (progress > 0.8) alpha = 1 - ((progress - 0.8) / 0.2);
    } else if (this.teleporting) {
      alpha = 0.2;
    }
    ctx.globalAlpha = clamp(alpha, 0, 1);
    spriteRenderer.draw(ctx, 'shadow_dragon', this.x, this.y, this.w, this.h, this.facingRight);

    // Claw hitbox visual
    if (this.clawHitbox) {
      spriteRenderer.draw(
        ctx, 'claw_slash',
        this.clawHitbox.x, this.clawHitbox.y,
        this.clawHitbox.w, this.clawHitbox.h,
        this.facingRight,
      );
    }

    // Tail sweep visual
    if (this.tailHitbox) {
      spriteRenderer.draw(
        ctx, 'tail_sweep',
        this.tailHitbox.x, this.tailHitbox.y,
        this.tailHitbox.w, this.tailHitbox.h,
        this.facingRight,
      );
    }

    // Death screen flash
    if (!this.alive && this.deathTimer > 70) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const flashAlpha = ((this.deathTimer - 70) / 20);
      ctx.fillStyle = `rgba(255, 255, 255, ${clamp(flashAlpha, 0, 0.8)})`;
      ctx.fillRect(0, 0, 480, 270);
      ctx.restore();
    }

    ctx.globalAlpha = 1;
  }
}

// ────────────────────────────────────────────────────────────
// ██  FACTORY FUNCTION
// ────────────────────────────────────────────────────────────

/**
 * Create an array of enemy instances from level data.
 * @param {Array} enemyData - [{ type, x, y, patrolLeft, patrolRight, ... }]
 * @returns {Array} Instantiated enemy objects
 */
export function createEnemies(enemyData) {
  return enemyData.map(e => {
    switch (e.type) {
      case 'goblin':       return new Goblin(e.x, e.y, e.patrolLeft, e.patrolRight);
      case 'bat':          return new Bat(e.x, e.y, e.patrolLeft, e.patrolRight);
      case 'skeleton':     return new Skeleton(e.x, e.y, e.patrolLeft, e.patrolRight);
      case 'fireImp':      return new FireImp(e.x, e.y, e.patrolLeft, e.patrolRight);
      case 'iceWolf':      return new IceWolf(e.x, e.y, e.patrolLeft, e.patrolRight);
      case 'ghost':        return new Ghost(e.x, e.y, e.patrolLeft, e.patrolRight);
      case 'darkKnight':   return new DarkKnight(e.x, e.y, e.patrolLeft, e.patrolRight);
      case 'shadowMinion': return new ShadowMinion(e.x, e.y);
      default:             return null;
    }
  }).filter(Boolean);
}
