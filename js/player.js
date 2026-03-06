/**
 * Dragon's Realm - Player (Dragon Character)
 * Three growth stages: Baby -> Young -> Adult
 * Each stage unlocks new abilities
 */

import { TILE_SIZE, moveEntity, isLava, isPoison, isIce, isSwampWater } from './physics.js';
import { Fireball } from './items.js';

// ---- Movement constants ----
const MOVE_SPEED = 2.5;
const DASH_SPEED = 4;
const JUMP_FORCE = -7;
const GLIDE_GRAVITY = 0.08;
const FLY_FORCE = -0.3;
const WALL_JUMP_FORCE_X = 3.5;
const WALL_JUMP_FORCE_Y = -6.5;
const GROUND_POUND_SPEED = 6;

// ---- Growth stage configs ----
const STAGE_CONFIG = {
  baby: {
    w: 18, h: 16,
    maxHealth: 3,
    fireRate: 20,
    fireDamage: 1,
    fireRange: 60,
    canFly: false,
    canBreakWeak: false,
    canBreakAll: false,
    canGroundPound: false,
    canDoubleJump: false,
    color: '#60d060',
    colorLight: '#90f090',
    colorDark: '#308030',
  },
  young: {
    w: 24, h: 20,
    maxHealth: 4,
    fireRate: 15,
    fireDamage: 2,
    fireRange: 120,
    canFly: true,
    canBreakWeak: true,
    canBreakAll: false,
    canGroundPound: false,
    canDoubleJump: false,
    color: '#40a0e0',
    colorLight: '#70c0ff',
    colorDark: '#206090',
  },
  adult: {
    w: 32, h: 28,
    maxHealth: 5,
    fireRate: 8,
    fireDamage: 3,
    fireRange: 0, // 0 = continuous stream
    canFly: true,
    canBreakWeak: true,
    canBreakAll: true,
    canGroundPound: true,
    canDoubleJump: false,
    color: '#e06030',
    colorLight: '#ff9060',
    colorDark: '#903020',
  },
};

// ---- Particle helper ----

class PlayerParticle {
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
    this.vy += 0.04;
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

// ---- Player class ----

export class Player {
  constructor(x, y) {
    // Position and dimensions (baby default)
    this.x = x;
    this.y = y;
    this.w = STAGE_CONFIG.baby.w;
    this.h = STAGE_CONFIG.baby.h;

    // Velocity
    this.vx = 0;
    this.vy = 0;
    this.facingRight = true;
    this.onGround = false;
    this.wallLeft = false;
    this.wallRight = false;

    // Health and lives
    this.health = 3;
    this.maxHealth = 3;
    this.lives = 3;

    // Score and collectibles
    this.score = 0;
    this.gems = 0;

    // Growth
    this.growthStage = 'baby';
    this.canFly = false;
    this.stamina = 100;
    this.maxStamina = 100;
    this.staminaRechargeRate = 0.5;
    this.isFlying = false;

    // Fire attack
    this.fireCooldown = 0;
    this.fireRate = 20;
    this.fireDamage = 1;
    this.fireRange = 60;
    this.fireballs = [];

    // Tile breaking
    this.canBreakWeak = false;
    this.canBreakAll = false;

    // Ground pound (adult)
    this.canGroundPound = false;
    this.isGroundPounding = false;

    // Invincibility and status
    this.invincibleTimer = 0;
    this.dead = false;
    this.hasSpeedBoost = false;
    this.speedBoostTimer = 0;
    this.hasShield = false;
    this.shieldTimer = 0;

    // One-way platform drop-through
    this.dropThrough = false;
    this.dropThroughTimer = 0;

    // Jump mechanics
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.canDoubleJump = false;
    this.hasUsedDoubleJump = false;

    // Glide (baby)
    this.glideActive = false;

    // Checkpoint
    this.checkpointX = x;
    this.checkpointY = y;

    // Animation
    this.animTimer = 0;
    this.animFrame = 0;
    this.state = 'idle';

    // Particles
    this.particles = [];

    // Environment tracking
    this.poisonTimer = 0;
    this.swampTimer = 0;

    // Wall slide tracking
    this.wallSlideTimer = 0;

    // Audio reference (set externally)
    this.audio = null;
  }

  // ---- Main update ----

  update(input, level, audio, particleSystem) {
    if (this.dead) return;

    this.audio = audio || this.audio;
    this.animTimer++;

    // Update status timers
    if (this.invincibleTimer > 0) this.invincibleTimer--;
    if (this.speedBoostTimer > 0) {
      this.speedBoostTimer--;
      if (this.speedBoostTimer <= 0) this.hasSpeedBoost = false;
    }
    if (this.shieldTimer > 0) {
      this.shieldTimer--;
      if (this.shieldTimer <= 0) this.hasShield = false;
    }

    // Fire cooldown
    if (this.fireCooldown > 0) this.fireCooldown--;

    // Coyote time (grace period after leaving edge)
    if (this.onGround) {
      this.coyoteTimer = 6;
      this.hasUsedDoubleJump = false;
      this.glideActive = false;
      this.isFlying = false;
      this.isGroundPounding = false;

      // Stamina recharge
      if (this.canFly) {
        this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaRechargeRate);
      }
    } else {
      if (this.coyoteTimer > 0) this.coyoteTimer--;
    }

    // Jump buffer
    if (input.jump) {
      this.jumpBufferTimer = 6;
    } else {
      if (this.jumpBufferTimer > 0) this.jumpBufferTimer--;
    }

    // Movement
    if (this.isGroundPounding) {
      // During ground pound, no horizontal control
      this.vx *= 0.5;
      this.vy = GROUND_POUND_SPEED;
    } else if (this.isFlying) {
      this._updateFlight(input);
    } else {
      this._updateNormal(input);
    }

    // Fire
    this._handleFire(input);

    // Move through physics
    const env = moveEntity(this, level);

    // Ground pound impact check
    if (this.isGroundPounding && this.onGround) {
      this.isGroundPounding = false;
      // Screen shake and particles
      if (particleSystem && particleSystem.shake) {
        particleSystem.shake(4, 10);
      }
      this._spawnDust(8);
      // Break tiles below
      if (this.canBreakAll) {
        const col = Math.floor((this.x + this.w / 2) / TILE_SIZE);
        const row = Math.floor((this.y + this.h) / TILE_SIZE);
        if (level.getTile(col, row) === 12 || this.canBreakAll) {
          const below = level.getTile(col, row);
          if (below === 12 || (this.canBreakAll && below > 0 && below !== 5 && below !== 6 && below !== 7 && below !== 14)) {
            level.breakTile(col, row);
          }
        }
      }
    }

    // Environment hazards
    this._handleEnvironment(env, level);

    // Wall detection for wall jump
    this._detectWalls(level);

    // Update fireballs
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      this.fireballs[i].update(level);
      if (!this.fireballs[i].alive && this.fireballs[i].particles.length === 0) {
        this.fireballs.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update();
      if (!this.particles[i].alive) {
        this.particles.splice(i, 1);
      }
    }

    // Update animation state
    this._updateAnimation();

    // Speed boost trail
    if (this.hasSpeedBoost && this.onGround && Math.abs(this.vx) > 1) {
      this._spawnDust(1);
    }

    // Fall off bottom of level
    if (level && this.y > level.heightPx + 50) {
      this.die();
    }
  }

  // ---- Normal movement (ground/air) ----

  _updateNormal(input) {
    const moveSpeed = this.hasSpeedBoost ? DASH_SPEED : MOVE_SPEED;

    // Horizontal movement
    if (input.left) {
      this.vx = Math.max(this.vx - 0.6, -moveSpeed);
      this.facingRight = false;
    } else if (input.right) {
      this.vx = Math.min(this.vx + 0.6, moveSpeed);
      this.facingRight = true;
    } else {
      // Friction
      this.vx *= this.onGround ? 0.75 : 0.9;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }

    // Jump (with coyote time and jump buffering)
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = JUMP_FORCE;
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      this.onGround = false;
      this._spawnDust(4);
    }

    // Wall jump
    if (input.jump && !this.onGround && this.coyoteTimer <= 0) {
      if (this.wallLeft) {
        this.vx = WALL_JUMP_FORCE_X;
        this.vy = WALL_JUMP_FORCE_Y;
        this.facingRight = true;
        this.wallSlideTimer = 0;
        this._spawnDust(3);
      } else if (this.wallRight) {
        this.vx = -WALL_JUMP_FORCE_X;
        this.vy = WALL_JUMP_FORCE_Y;
        this.facingRight = false;
        this.wallSlideTimer = 0;
        this._spawnDust(3);
      }
    }

    // Baby glide: hold jump in air = reduced gravity (slow fall)
    if (this.growthStage === 'baby' && !this.onGround && this.coyoteTimer <= 0) {
      if (input.isDown && (input.isDown('Space') || input.isDown('ArrowUp') || input.isDown('KeyW'))) {
        if (this.vy > 0) {
          this.glideActive = true;
          this.vy = Math.min(this.vy, GLIDE_GRAVITY * 10); // cap fall speed during glide
        }
      } else {
        this.glideActive = false;
      }
    }

    // Young/adult: initiate flight by holding jump in air
    if (this.canFly && !this.onGround && this.coyoteTimer <= 0) {
      if (input.isDown && (input.isDown('Space') || input.isDown('ArrowUp') || input.isDown('KeyW'))) {
        if (this.stamina > 0) {
          this.isFlying = true;
        }
      }
    }

    // Ground pound (adult): press down in air
    if (this.canGroundPound && !this.onGround && input.down && !this.isGroundPounding) {
      if (this.vy > 0) { // only when falling
        this.isGroundPounding = true;
        this.vx = 0;
      }
    }

    // Drop through platforms: press down on ground
    if (this.onGround && input.down && input.jump) {
      this.dropThroughTimer = 8;
    }

    // Wall sliding (slow fall when touching wall)
    if (!this.onGround && (this.wallLeft || this.wallRight) && this.vy > 0) {
      this.vy = Math.min(this.vy, 1.5);
      this.wallSlideTimer++;
    } else {
      this.wallSlideTimer = 0;
    }
  }

  // ---- Flying movement (young/adult) ----

  _updateFlight(input) {
    const moveSpeed = this.hasSpeedBoost ? DASH_SPEED : MOVE_SPEED;

    // Horizontal
    if (input.left) {
      this.vx = Math.max(this.vx - 0.5, -moveSpeed);
      this.facingRight = false;
    } else if (input.right) {
      this.vx = Math.min(this.vx + 0.5, moveSpeed);
      this.facingRight = true;
    } else {
      this.vx *= 0.92;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }

    // Upward force while holding jump
    if (input.isDown && (input.isDown('Space') || input.isDown('ArrowUp') || input.isDown('KeyW'))) {
      this.vy += FLY_FORCE;
      this.stamina -= 1;

      // Spawn flight trail
      this._spawnFireTrail();

      if (this.stamina <= 0) {
        this.stamina = 0;
        this.isFlying = false;
      }
    } else {
      // Released jump = stop flying
      this.isFlying = false;
    }

    // Cap upward speed
    if (this.vy < -4) this.vy = -4;
  }

  // ---- Fire attack ----

  _handleFire(input) {
    const isFireHeld = input.isDown && (input.isDown('KeyX') || input.isDown('ShiftLeft'));
    const isFireJustPressed = input.fire;

    // Adult continuous fire: hold fire button
    if (this.growthStage === 'adult' && isFireHeld) {
      if (this.fireCooldown <= 0) {
        this._shootFireball();
        this.fireCooldown = this.fireRate;
      }
    }
    // Baby/young: single shot on press
    else if (isFireJustPressed && this.fireCooldown <= 0) {
      this._shootFireball();
      this.fireCooldown = this.fireRate;
    }
  }

  _shootFireball() {
    const dir = this.facingRight ? 1 : -1;
    // Spawn at dragon's mouth (front, slightly up)
    const fx = this.facingRight ? this.x + this.w : this.x;
    const fy = this.y + this.h * 0.3;
    const speed = this.growthStage === 'baby' ? 3.5 : 4;

    const fb = new Fireball(fx, fy, dir, this.fireDamage, speed, 'player');
    fb.maxLife = this.fireRange > 0 ? this.fireRange : 180;
    this.fireballs.push(fb);

    this.state = 'fireBreath';
  }

  // ---- Growth ----

  _handleGrowth() {
    // Called externally if needed
  }

  /**
   * Evolve dragon to new stage.
   * @param {'young'|'adult'} stage
   */
  grow(stage) {
    if (stage !== 'young' && stage !== 'adult') return;
    if (stage === 'young' && this.growthStage !== 'baby') return;
    if (stage === 'adult' && this.growthStage !== 'young') return;

    const config = STAGE_CONFIG[stage];
    if (!config) return;

    // Adjust position to keep feet at same place
    const oldBottom = this.y + this.h;
    this.w = config.w;
    this.h = config.h;
    this.y = oldBottom - this.h;

    this.growthStage = stage;
    this.maxHealth = config.maxHealth;
    this.health = config.maxHealth; // Full heal on evolution
    this.fireRate = config.fireRate;
    this.fireDamage = config.fireDamage;
    this.fireRange = config.fireRange;
    this.canFly = config.canFly;
    this.canBreakWeak = config.canBreakWeak;
    this.canBreakAll = config.canBreakAll;
    this.canGroundPound = config.canGroundPound;

    // Evolution particle burst
    for (let i = 0; i < 25; i++) {
      const angle = (Math.PI * 2 * i) / 25;
      const speed = 1.5 + Math.random() * 2;
      this.particles.push(new PlayerParticle(
        this.x + this.w / 2,
        this.y + this.h / 2,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 1,
        config.colorLight,
        40, 2 + Math.random() * 2
      ));
    }
  }


  /** Whether the player is currently invincible */
  get invincible() {
    return this.invincibleTimer > 0;
  }

  /** Heal the dragon by the given amount */
  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + (amount || 1));
  }

  /** Evolve to the next growth stage (baby→young, young→adult) */
  growUp() {
    if (this.growthStage === 'baby') this.grow('young');
    else if (this.growthStage === 'young') this.grow('adult');
  }

  /** Force-set a growth stage (for restoring persistent state) */
  setStage(stage) {
    if (stage === 'baby') {
      // Baby is the default constructor state, just ensure config
      this.growthStage = 'baby';
      const config = STAGE_CONFIG.baby;
      this.w = config.w;
      this.h = config.h;
      this.maxHealth = config.maxHealth;
      this.health = config.maxHealth;
      this.fireRate = config.fireRate;
      this.fireDamage = config.fireDamage;
      this.fireRange = config.fireRange;
      this.canFly = config.canFly;
      this.canBreakWeak = config.canBreakWeak;
      this.canBreakAll = config.canBreakAll;
      this.canGroundPound = config.canGroundPound;
    } else if (stage === 'young' || stage === 'adult') {
      // For young/adult, skip sequential check and force-set
      const config = STAGE_CONFIG[stage];
      if (!config) return;
      const oldBottom = this.y + this.h;
      this.w = config.w;
      this.h = config.h;
      this.y = oldBottom - this.h;
      this.growthStage = stage;
      this.maxHealth = config.maxHealth;
      this.health = config.maxHealth;
      this.fireRate = config.fireRate;
      this.fireDamage = config.fireDamage;
      this.fireRange = config.fireRange;
      this.canFly = config.canFly;
      this.canBreakWeak = config.canBreakWeak;
      this.canBreakAll = config.canBreakAll;
      this.canGroundPound = config.canGroundPound;
    }
  }

  // ---- Animation ----

  _updateAnimation() {
    if (this.isGroundPounding) {
      this.state = 'groundPound';
    } else if (this.isFlying) {
      this.state = 'fly';
    } else if (this.glideActive) {
      this.state = 'glide';
    } else if (!this.onGround) {
      this.state = this.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(this.vx) > 0.3) {
      this.state = 'run';
    } else {
      this.state = 'idle';
    }

    // Animate frame
    if (this.animTimer % 6 === 0) {
      this.animFrame = (this.animFrame + 1) % 4;
    }
  }

  // ---- Particle spawning ----

  _spawnDust(count) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new PlayerParticle(
        this.x + this.w / 2 + (Math.random() - 0.5) * this.w,
        this.y + this.h,
        (Math.random() - 0.5) * 1.5,
        -0.5 - Math.random() * 0.8,
        '#b8a890',
        15 + Math.random() * 10,
        1.5 + Math.random() * 1.5
      ));
    }
  }

  _spawnFireTrail() {
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h;
    for (let i = 0; i < 2; i++) {
      this.particles.push(new PlayerParticle(
        cx + (Math.random() - 0.5) * this.w * 0.6,
        cy + Math.random() * 4,
        (Math.random() - 0.5) * 0.5,
        0.5 + Math.random() * 0.8,
        Math.random() > 0.5 ? '#ff6600' : '#ffaa00',
        12 + Math.random() * 8,
        1.5 + Math.random() * 1.5
      ));
    }
  }

  // ---- Environment hazards ----

  _handleEnvironment(env, level) {
    if (!env) return;

    // Lava = instant death
    if (env.inLava) {
      this.die();
      return;
    }

    // Poison = 1 HP every 60 frames
    if (env.inPoison) {
      this.poisonTimer++;
      if (this.poisonTimer >= 60) {
        this.poisonTimer = 0;
        this.hit();
      }
    } else {
      this.poisonTimer = 0;
    }

    // Swamp = slow + damage every 90 frames
    if (env.inSwamp) {
      this.swampTimer++;
      if (this.swampTimer >= 90) {
        this.swampTimer = 0;
        this.hit();
      }
    } else {
      this.swampTimer = 0;
    }

    // Cloud touch detection
    if (level && level.cloudState) {
      const feetCol = Math.floor((this.x + this.w / 2) / TILE_SIZE);
      const feetRow = Math.floor((this.y + this.h) / TILE_SIZE);
      const key = `${feetCol},${feetRow}`;
      if (level.cloudState[key] && level.cloudState[key].touched) {
        level.touchCloud(feetCol, feetRow);
      }
    }

    // Bone touch detection
    if (level) {
      const feetCol = Math.floor((this.x + this.w / 2) / TILE_SIZE);
      const feetRow = Math.floor((this.y + this.h) / TILE_SIZE);
      if (level.getTile(feetCol, feetRow) === 11) {
        level.touchBone(feetCol, feetRow);
      }
    }

    // Break tiles on contact (walking into wood, etc.)
    if (this.canBreakWeak || this.canBreakAll) {
      this._checkTileBreaking(level);
    }
  }

  _checkTileBreaking(level) {
    if (!level) return;

    // Check tiles player is overlapping with horizontally
    const col = this.facingRight
      ? Math.floor((this.x + this.w) / TILE_SIZE)
      : Math.floor((this.x - 1) / TILE_SIZE);
    const topRow = Math.floor(this.y / TILE_SIZE);
    const botRow = Math.floor((this.y + this.h - 1) / TILE_SIZE);

    for (let row = topRow; row <= botRow; row++) {
      const tile = level.getTile(col, row);
      if (tile === 12 && this.canBreakWeak) {
        // Wood is breakable by young+
        level.breakTile(col, row);
      } else if (tile > 0 && tile !== 5 && tile !== 6 && tile !== 7 && tile !== 9 && tile !== 14 && this.canBreakAll) {
        // Adult can break almost anything (except special tiles)
        if (tile !== 1 && tile !== 2 && tile !== 3) {
          // Don't break main structural tiles automatically
          // Only break on ground pound
        }
      }
    }
  }

  // ---- Wall detection ----

  _detectWalls(level) {
    if (!level) {
      this.wallLeft = false;
      this.wallRight = false;
      return;
    }

    this.wallLeft = false;
    this.wallRight = false;

    if (this.onGround) return; // Only wall slide/jump in air

    const topRow = Math.floor(this.y / TILE_SIZE);
    const botRow = Math.floor((this.y + this.h - 1) / TILE_SIZE);

    // Check left
    const leftCol = Math.floor((this.x - 1) / TILE_SIZE);
    for (let row = topRow; row <= botRow; row++) {
      const tile = level.getTile(leftCol, row);
      if (tile > 0 && tile !== 5 && tile !== 6 && tile !== 7 && tile !== 9 && tile !== 14) {
        this.wallLeft = true;
        break;
      }
    }

    // Check right
    const rightCol = Math.floor((this.x + this.w) / TILE_SIZE);
    for (let row = topRow; row <= botRow; row++) {
      const tile = level.getTile(rightCol, row);
      if (tile > 0 && tile !== 5 && tile !== 6 && tile !== 7 && tile !== 9 && tile !== 14) {
        this.wallRight = true;
        break;
      }
    }
  }

  // ---- Damage and death ----

  hit() {
    if (this.invincibleTimer > 0 || this.dead) return;

    if (this.hasShield) {
      this.hasShield = false;
      this.shieldTimer = 0;
      this.invincibleTimer = 30;
      // Shield break particles
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        this.particles.push(new PlayerParticle(
          this.x + this.w / 2,
          this.y + this.h / 2,
          Math.cos(angle) * 2,
          Math.sin(angle) * 2,
          '#22d3ee', 25, 2
        ));
      }
      return;
    }

    this.health--;
    this.invincibleTimer = 60;

    // Knockback
    this.vy = -3;

    // Damage particles
    for (let i = 0; i < 6; i++) {
      this.particles.push(new PlayerParticle(
        this.x + this.w / 2 + (Math.random() - 0.5) * this.w,
        this.y + this.h / 2 + (Math.random() - 0.5) * this.h,
        (Math.random() - 0.5) * 2,
        -1 - Math.random() * 1.5,
        '#ff4040', 20, 2
      ));
    }

    if (this.health <= 0) {
      this.die();
    }
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.lives--;

    // Death particles
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20;
      const speed = 1 + Math.random() * 2.5;
      const config = STAGE_CONFIG[this.growthStage];
      this.particles.push(new PlayerParticle(
        this.x + this.w / 2,
        this.y + this.h / 2,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 1,
        config.color, 40, 2 + Math.random() * 2
      ));
    }
  }

  respawn() {
    this.x = this.checkpointX;
    this.y = this.checkpointY;
    this.vx = 0;
    this.vy = 0;
    this.dead = false;

    // Restore health to max but keep growth stage (permanent)
    const config = STAGE_CONFIG[this.growthStage];
    this.health = config.maxHealth;
    this.maxHealth = config.maxHealth;

    this.invincibleTimer = 90;
    this.isFlying = false;
    this.isGroundPounding = false;
    this.glideActive = false;
    this.stamina = this.maxStamina;
    this.hasSpeedBoost = false;
    this.speedBoostTimer = 0;
    this.hasShield = false;
    this.shieldTimer = 0;
    this.poisonTimer = 0;
    this.swampTimer = 0;
    this.fireballs = [];
  }

  setCheckpoint(x, y) {
    this.checkpointX = x;
    this.checkpointY = y;
  }

  // ---- Draw ----

  draw(ctx, spriteRenderer) {
    // Draw particles (behind player)
    for (const p of this.particles) {
      p.draw(ctx);
    }

    // Draw fireballs
    for (const fb of this.fireballs) {
      fb.draw(ctx, spriteRenderer);
    }

    if (this.dead) return;

    // Invincibility flash
    if (this.invincibleTimer > 0 && Math.floor(this.invincibleTimer / 3) % 2 === 0) {
      return;
    }

    const config = STAGE_CONFIG[this.growthStage];
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;

    ctx.save();

    // Flip if facing left
    if (!this.facingRight) {
      ctx.translate(cx, 0);
      ctx.scale(-1, 1);
      ctx.translate(-cx, 0);
    }

    // Shield visual
    if (this.hasShield) {
      ctx.globalAlpha = 0.2 + 0.1 * Math.sin(this.animTimer * 0.1);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, this.w / 2 + 4, this.h / 2 + 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Speed boost visual
    if (this.hasSpeedBoost) {
      ctx.globalAlpha = 0.15;
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.ellipse(cx - 4, cy, this.w / 2 + 2, this.h / 2 + 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Draw dragon body procedurally
    this._drawDragon(ctx, config);

    ctx.restore();
  }

  _drawDragon(ctx, config) {
    const x = this.x;
    const y = this.y;
    const w = this.w;
    const h = this.h;

    // Animation offsets
    const bobY = this.state === 'idle' ? Math.sin(this.animTimer * 0.08) * 1 : 0;
    const runBob = this.state === 'run' ? Math.sin(this.animTimer * 0.3) * 1.5 : 0;
    const wingAngle = this.isFlying ? Math.sin(this.animTimer * 0.2) * 0.4 : 0;
    const glideWing = this.glideActive ? 0.3 : 0;

    // Body
    ctx.fillStyle = config.color;
    ctx.beginPath();
    ctx.ellipse(
      x + w / 2, y + h / 2 + bobY + runBob,
      w * 0.42, h * 0.38,
      0, 0, Math.PI * 2
    );
    ctx.fill();

    // Belly lighter
    ctx.fillStyle = config.colorLight;
    ctx.beginPath();
    ctx.ellipse(
      x + w * 0.45, y + h * 0.6 + bobY + runBob,
      w * 0.25, h * 0.22,
      0, 0, Math.PI * 2
    );
    ctx.fill();

    // Head
    ctx.fillStyle = config.color;
    const headX = x + w * 0.72;
    const headY = y + h * 0.25 + bobY + runBob;
    const headR = w * 0.22;
    ctx.beginPath();
    ctx.arc(headX, headY, headR, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(headX + headR * 0.3, headY - headR * 0.15, headR * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath();
    ctx.arc(headX + headR * 0.4, headY - headR * 0.15, headR * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Horns (small for baby, larger for adult)
    ctx.fillStyle = config.colorDark;
    const hornSize = this.growthStage === 'baby' ? 3 : this.growthStage === 'young' ? 5 : 7;
    ctx.beginPath();
    ctx.moveTo(headX - headR * 0.3, headY - headR);
    ctx.lineTo(headX - headR * 0.1, headY - headR - hornSize);
    ctx.lineTo(headX + headR * 0.1, headY - headR);
    ctx.closePath();
    ctx.fill();
    if (this.growthStage !== 'baby') {
      ctx.beginPath();
      ctx.moveTo(headX + headR * 0.1, headY - headR);
      ctx.lineTo(headX + headR * 0.35, headY - headR - hornSize * 0.8);
      ctx.lineTo(headX + headR * 0.5, headY - headR);
      ctx.closePath();
      ctx.fill();
    }

    // Snout / mouth
    ctx.fillStyle = config.colorDark;
    ctx.beginPath();
    ctx.ellipse(headX + headR * 0.7, headY + headR * 0.15, headR * 0.3, headR * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Nostril
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(headX + headR * 0.85, headY + headR * 0.1, 1, 0, Math.PI * 2);
    ctx.fill();

    // Fire breath visual when shooting
    if (this.state === 'fireBreath' && this.fireCooldown > this.fireRate - 5) {
      ctx.fillStyle = 'rgba(255, 150, 0, 0.5)';
      ctx.beginPath();
      ctx.arc(headX + headR + 3, headY + headR * 0.15, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wings
    const wingBaseX = x + w * 0.4;
    const wingBaseY = y + h * 0.3 + bobY + runBob;
    ctx.fillStyle = config.colorDark;

    if (this.isFlying || this.glideActive) {
      // Wings extended
      const wingSpan = w * 0.6;
      const wingH = h * 0.3;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(wingBaseX, wingBaseY);
      ctx.lineTo(wingBaseX - wingSpan * 0.3, wingBaseY - wingH - wingAngle * 10 - glideWing * 8);
      ctx.lineTo(wingBaseX - wingSpan * 0.1, wingBaseY - wingH * 0.3);
      ctx.lineTo(wingBaseX + wingSpan * 0.1, wingBaseY - wingH * 0.8 - wingAngle * 8 - glideWing * 6);
      ctx.lineTo(wingBaseX + wingSpan * 0.2, wingBaseY);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      // Wings folded
      const foldW = w * 0.15;
      const foldH = h * 0.25;
      ctx.beginPath();
      ctx.moveTo(wingBaseX, wingBaseY);
      ctx.lineTo(wingBaseX - foldW, wingBaseY - foldH);
      ctx.lineTo(wingBaseX + foldW * 0.5, wingBaseY - foldH * 0.3);
      ctx.closePath();
      ctx.fill();
    }

    // Tail
    ctx.strokeStyle = config.color;
    ctx.lineWidth = this.growthStage === 'baby' ? 2 : this.growthStage === 'young' ? 3 : 4;
    ctx.lineCap = 'round';
    const tailX = x + w * 0.1;
    const tailY = y + h * 0.5 + bobY + runBob;
    const tailWave = Math.sin(this.animTimer * 0.1) * 3;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.quadraticCurveTo(
      tailX - w * 0.2, tailY + tailWave,
      tailX - w * 0.3, tailY + h * 0.1 + tailWave
    );
    ctx.stroke();
    // Tail tip
    ctx.fillStyle = config.colorDark;
    ctx.beginPath();
    ctx.moveTo(tailX - w * 0.3 - 3, tailY + h * 0.1 + tailWave - 2);
    ctx.lineTo(tailX - w * 0.3, tailY + h * 0.1 + tailWave + 3);
    ctx.lineTo(tailX - w * 0.3 + 3, tailY + h * 0.1 + tailWave - 2);
    ctx.closePath();
    ctx.fill();

    // Legs (simple for platformer)
    ctx.fillStyle = config.colorDark;
    const legY = y + h - 4 + runBob;
    const legOff1 = this.state === 'run' ? Math.sin(this.animTimer * 0.3) * 3 : 0;
    const legOff2 = this.state === 'run' ? Math.sin(this.animTimer * 0.3 + Math.PI) * 3 : 0;

    // Front legs
    ctx.fillRect(x + w * 0.55, legY + legOff1, 3, 4);
    ctx.fillRect(x + w * 0.65, legY + legOff2, 3, 4);
    // Back legs
    ctx.fillRect(x + w * 0.2, legY + legOff2, 3, 4);
    ctx.fillRect(x + w * 0.3, legY + legOff1, 3, 4);

    // Ground pound effect
    if (this.isGroundPounding) {
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#ff6600';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h + 2, w * 0.4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Wall slide indicator
    if (this.wallSlideTimer > 0 && !this.onGround) {
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 2; i++) {
        const sy = y + h * 0.3 + i * 8;
        ctx.fillRect(x + w + 1, sy + (this.animTimer % 10), 2, 3);
      }
      ctx.globalAlpha = 1;
    }
  }
}
