import { Player } from './player.js';
import { Camera } from './camera.js';
import { Level } from './level.js';
import { HUD } from './hud.js';
import { SpriteRenderer } from './sprites.js';
import { Audio } from './audio.js';
import { ParticleSystem } from './particles.js';
import { createEnemies, CrystalGolem, SkySerpent, ForgeGuardian, IceWyrm, SwampHydra, BoneDragon, DarkKnightCaptain, ShadowDragon } from './enemies.js';
import { createItems, createCheckpoints, Fireball } from './items.js';
import { aabbOverlap, TILE_SIZE, isLava, isPoison } from './physics.js';

export const VIEW_WIDTH = 480;
export const VIEW_HEIGHT = 270;

const LEVEL_FILES = [
  'levels/level1.json',
  'levels/level2.json',
  'levels/level3.json',
  'levels/level4.json',
  'levels/level5.json',
  'levels/level6.json',
  'levels/level7.json',
  'levels/level8.json',
  'levels/level9.json',
  'levels/level10.json'
];

const LEVEL_NAMES = [
  'Crystal Caverns',
  'Sky Fortress',
  'Molten Forge',
  'Frozen Peak',
  'Poison Swamp',
  'Bone Graveyard',
  'Shadow Keep',
  'Storm Citadel',
  'Dragon\'s Spine',
  'The Dark Throne'
];

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    canvas.width = VIEW_WIDTH;
    canvas.height = VIEW_HEIGHT;
    this.ctx = canvas.getContext('2d');
    this.spriteRenderer = new SpriteRenderer();
    this.audio = new Audio();
    this.camera = new Camera(VIEW_WIDTH, VIEW_HEIGHT);
    this.hud = new HUD();
    this.particles = new ParticleSystem();

    this.state = 'title'; // title, levelIntro, playing, paused, gameOver, levelComplete, bossIntro, gameWin
    this.stateTimer = 0;
    this.currentLevel = 0;
    this.allLevelData = [];

    this.player = null;
    this.level = null;
    this.enemies = [];
    this.items = [];
    this.checkpoints = [];
    this.boss = null;
    this.bossActivated = false;
    this.bossDefeatTimer = 0;

    // Persistent player state across levels
    this.persistentGrowth = 'baby';
    this.persistentScore = 0;
    this.persistentGems = 0;
    this.persistentLives = 3;

    // Title screen animation
    this.titleEmbers = [];
    this.titleTime = 0;
    this.audioInitialized = false;

    // Score tally for level complete
    this.tallyPhase = 0;
    this.tallyTimer = 0;
    this.tallyScore = 0;
    this.tallyGems = 0;

    // Game win fireworks
    this.fireworkTimer = 0;
  }

  async init() {
    const bust = '?v=' + Date.now();
    const promises = LEVEL_FILES.map(f => fetch(f + bust).then(r => r.json()));
    this.allLevelData = await Promise.all(promises);
    this.state = 'title';
    this._initTitleEmbers();
  }

  _initTitleEmbers() {
    this.titleEmbers = [];
    for (let i = 0; i < 40; i++) {
      this.titleEmbers.push({
        x: Math.random() * VIEW_WIDTH,
        y: Math.random() * VIEW_HEIGHT,
        vy: -(0.3 + Math.random() * 0.8),
        vx: (Math.random() - 0.5) * 0.4,
        size: 1 + Math.random() * 2.5,
        alpha: 0.3 + Math.random() * 0.7,
        hue: 15 + Math.random() * 30 // orange-red range
      });
    }
  }

  startLevel() {
    const data = this.allLevelData[this.currentLevel];
    this.level = new Level(data);
    this.player = new Player(data.playerStart.x, data.playerStart.y);

    // Restore persistent state
    this.player.growthStage = this.persistentGrowth;
    this.player.score = this.persistentScore;
    this.player.gems = this.persistentGems;
    this.player.lives = this.persistentLives;
    this.player.setStage(this.persistentGrowth);

    this.enemies = createEnemies(data.enemies || []);
    this.items = createItems(data.items || []);
    this.checkpoints = createCheckpoints(data.checkpoints || []);
    this.boss = null;
    this.bossActivated = false;
    this.bossDefeatTimer = 0;
    this.particles.clear();

    if (data.bossArea) {
      this.boss = this._createBoss(data.bossArea);
    }

    this.state = 'levelIntro';
    this.stateTimer = 120;
  }

  _createBoss(bossArea) {
    const { type, bossX, bossY } = bossArea;
    switch (type) {
      case 'crystalGolem': return new CrystalGolem(bossX, bossY, bossArea);
      case 'skySerpent': return new SkySerpent(bossX, bossY, bossArea);
      case 'forgeGuardian': return new ForgeGuardian(bossX, bossY, bossArea);
      case 'iceWyrm': return new IceWyrm(bossX, bossY, bossArea);
      case 'swampHydra': return new SwampHydra(bossX, bossY, bossArea);
      case 'boneDragon': return new BoneDragon(bossX, bossY, bossArea);
      case 'darkKnightCaptain': return new DarkKnightCaptain(bossX, bossY, bossArea);
      case 'shadowDragon': return new ShadowDragon(bossX, bossY, bossArea);
      default: return null;
    }
  }

  _savePersistentState() {
    this.persistentGrowth = this.player.growthStage;
    this.persistentScore = this.player.score;
    this.persistentGems = this.player.gems;
    this.persistentLives = this.player.lives;
  }

  _resetPersistentState() {
    this.persistentGrowth = 'baby';
    this.persistentScore = 0;
    this.persistentGems = 0;
    this.persistentLives = 3;
    this.currentLevel = 0;
  }

  // ---------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------

  update(input) {
    this.stateTimer--;
    switch (this.state) {
      case 'title': this._updateTitle(input); break;
      case 'levelIntro': this._updateLevelIntro(input); break;
      case 'playing': this._updatePlaying(input); break;
      case 'paused': this._updatePaused(input); break;
      case 'gameOver': this._updateGameOver(input); break;
      case 'levelComplete': this._updateLevelComplete(input); break;
      case 'bossIntro': this._updateBossIntro(input); break;
      case 'gameWin': this._updateGameWin(input); break;
    }
  }

  _updateTitle(input) {
    this.titleTime++;

    // Animate ember particles
    for (const ember of this.titleEmbers) {
      ember.y += ember.vy;
      ember.x += ember.vx;
      ember.alpha -= 0.002;
      if (ember.y < -10 || ember.alpha <= 0) {
        ember.y = VIEW_HEIGHT + 5;
        ember.x = Math.random() * VIEW_WIDTH;
        ember.alpha = 0.3 + Math.random() * 0.7;
      }
    }

    if (input.enter || input.start) {
      if (!this.audioInitialized) {
        this.audio.init();
        this.audioInitialized = true;
      }
      this.audio.play('menuSelect');
      this.startLevel();
    }
  }

  _updateLevelIntro(input) {
    if (this.stateTimer <= 0) {
      this.state = 'playing';
      this.audio.playMusic(this.currentLevel);
    }
  }

  _updatePlaying(input) {
    // 1. Pause check
    if (input.pause || input.escape) {
      this.state = 'paused';
      this.audio.pauseMusic();
      return;
    }

    // 2. Update player
    this.player.update(input, this.level, this.audio, this.particles);

    // 3. Update enemies
    for (const enemy of this.enemies) {
      enemy.update(this.level, this.player.x, this.player.y);
    }
    this.enemies = this.enemies.filter(e => e.alive || e.deathTimer > 0);

    // 4. Update items — collect on overlap
    for (const item of this.items) {
      item.update();
      if (!item.collected && aabbOverlap(this.player, item)) {
        item.collected = true;
        this.player.score += 100;
        if (item.type === 'gem') {
          this.player.gems += 1;
          this.audio.play('gem');
        } else if (item.type === 'heart') {
          this.player.heal(1);
          this.audio.play('health');
        } else if (item.type === 'dragonGem' || item.type === 'dragonHeart') {
          this.player.growUp();
          this.audio.play('growUp');
        } else if (item.type === 'speed') {
          this.player.hasSpeedBoost = true;
          this.player.speedBoostTimer = 600;
          this.audio.play('collect');
        } else if (item.type === 'shield') {
          this.player.hasShield = true;
          this.player.shieldTimer = 600;
          this.audio.play('collect');
        } else {
          this.audio.play('collect');
        }
        this.hud.addScorePopup(item.x, item.y, 100);
        this.particles.burst(item.x + item.w / 2, item.y + item.h / 2, 8, '#ffcc00');
      }
    }
    this.items = this.items.filter(i => !i.collected);

    // 5. Update checkpoints
    for (const cp of this.checkpoints) {
      cp.update();
      if (!cp.activated && aabbOverlap(this.player, cp)) {
        cp.activated = true;
        this.player.setCheckpoint(cp.x, cp.y);
        this.audio.play('checkpoint');
        this.particles.burst(cp.x + cp.w / 2, cp.y, 12, '#00ff88');
      }
    }

    // 6. Update player fireballs
    if (this.player.fireballs) {
      for (const fb of this.player.fireballs) {
        fb.update(this.level);

        // Check fireball vs enemies
        for (const enemy of this.enemies) {
          if (enemy.alive && aabbOverlap(fb, enemy)) {
            enemy.hit(fb.damage || 1);
            fb.alive = false;
            this.particles.burst(fb.x, fb.y, 6, '#ff6600');
            this.audio.play('hit');
            if (!enemy.alive) {
              this.player.score += enemy.scoreValue || 200;
              this.hud.addScorePopup(enemy.x, enemy.y, enemy.scoreValue || 200);
            }
          }
        }

        // Check fireball vs boss
        if (this.boss && this.bossActivated && !this.boss.defeated && aabbOverlap(fb, this.boss)) {
          this.boss.hit(fb.damage || 1);
          fb.alive = false;
          this.particles.burst(fb.x, fb.y, 8, '#ff4400');
          this.audio.play('bossHit');
          if (this.boss.defeated) {
            this._onBossDefeated();
          }
        }
      }
      this.player.fireballs = this.player.fireballs.filter(fb => fb.alive);
    }

    // 7. Player-enemy collisions
    this._checkCollisions();

    // 8. Boss trigger check
    this._checkBossTrigger();

    // 9. Level complete trigger
    this._checkCompleteTrigger();

    // 10. Boss update
    if (this.boss && this.bossActivated && !this.boss.defeated) {
      this.boss.update(this.level, this.player.x, this.player.y);
      // Boss projectile collisions with player
      if (this.boss.projectiles) {
        for (const proj of this.boss.projectiles) {
          if (proj.active && aabbOverlap(this.player, proj)) {
            this.player.hit(proj.damage || 1);
            proj.active = false;
            this.audio.play('hit');
          }
        }
      }
    }

    // 11. Player death check (note: player.die() already decrements lives)
    if (this.player.dead) {
      this._savePersistentState();
      if (this.player.lives >= 0) {
        this.audio.play('death');
        this.particles.burst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 20, '#ff3333');
        this.state = 'gameOver';
        this.stateTimer = 90;
      } else {
        this.audio.play('gameOver');
        this.state = 'gameOver';
        this.stateTimer = 90;
        this.persistentLives = 0;
      }
      this.audio.stopMusic();
    }

    // 12. Update level animations
    this.level.update();

    // 13. Update particles
    this.particles.update();

    // 14. Camera follow
    this.camera.follow(this.player, this.level);

    // 15. Lava/poison tile damage
    this._checkHazardTiles();

    // 16. Update HUD
    this.hud.update();
  }

  _checkCollisions() {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (!aabbOverlap(this.player, enemy)) continue;

      const playerBottom = this.player.y + this.player.h;
      const enemyTop = enemy.y;
      const isStomp = this.player.vy > 0 && playerBottom - enemyTop < 10;

      if (isStomp) {
        // Stomp the enemy
        enemy.hit(1);
        this.player.vy = -5;
        this.player.score += enemy.scoreValue || 100;
        this.audio.play('stomp');
        this.hud.addScorePopup(enemy.x, enemy.y, enemy.scoreValue || 100);
        this.particles.burst(enemy.x + enemy.w / 2, enemy.y, 8, '#ffaa00');
        if (!enemy.alive) {
          this.particles.burst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 12, '#ff6600');
        }
      } else if (!this.player.invincible) {
        // Player takes damage
        this.player.hit(enemy.damage || 1);
        this.audio.play('hit');
        this.particles.burst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 6, '#ff0000');
      }
    }

    // Boss collision
    if (this.boss && this.bossActivated && !this.boss.defeated) {
      if (aabbOverlap(this.player, this.boss)) {
        const playerBottom = this.player.y + this.player.h;
        const bossTop = this.boss.y;
        const isStomp = this.player.vy > 0 && playerBottom - bossTop < 12 && this.boss.stunned;

        if (isStomp) {
          this.boss.stomp();
          this.player.vy = -6;
          this.audio.play('bossHit');
          this.particles.burst(this.boss.x + this.boss.w / 2, this.boss.y, 15, '#ffcc00');
          if (this.boss.defeated) {
            this._onBossDefeated();
          }
        } else if (!this.player.invincible) {
          this.player.hit(this.boss.damage || 2);
          this.audio.play('hit');
        }
      }
    }
  }

  _checkBossTrigger() {
    if (!this.boss || this.bossActivated) return;
    const data = this.allLevelData[this.currentLevel];
    if (data.bossArea && data.bossArea.triggerX && this.player.x > data.bossArea.triggerX) {
      this.bossActivated = true;
      this.state = 'bossIntro';
      this.stateTimer = 90;
      this.audio.playMusic(this.currentLevel, true); // boss variant
    }
  }

  _checkCompleteTrigger() {
    // Auto-complete after boss defeat timer expires
    if (this.bossDefeatTimer > 0) {
      this.bossDefeatTimer--;
      if (this.bossDefeatTimer <= 0) {
        this._triggerLevelComplete();
        return;
      }
    }
    const data = this.allLevelData[this.currentLevel];
    if (!data.completeX) return;
    // Only complete if boss is defeated (or no boss)
    if (this.boss && !this.boss.defeated) return;
    if (this.player.x > data.completeX) {
      this._triggerLevelComplete();
    }
  }

  _triggerLevelComplete() {
    this._savePersistentState();
    this.state = 'levelComplete';
    this.stateTimer = 0;
    this.tallyPhase = 0;
    this.tallyTimer = 0;
    this.tallyScore = 0;
    this.tallyGems = 0;
    this.audio.stopMusic();
    this.audio.play('levelComplete');
  }

  _onBossDefeated() {
    this.player.score += this.boss.scoreValue || 5000;
    this.hud.addScorePopup(this.boss.x, this.boss.y, this.boss.scoreValue || 5000);
    this.particles.burst(this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, 30, '#ffdd00');
    this.audio.play('bossDefeat');
    // Auto-complete the level after boss death animation (60 frames = 1 second)
    this.bossDefeatTimer = 60;
  }

  _checkHazardTiles() {
    if (this.player.invincible) return;
    const cx = Math.floor((this.player.x + this.player.w / 2) / TILE_SIZE);
    const cy = Math.floor((this.player.y + this.player.h) / TILE_SIZE);
    const tile = this.level.getTile(cx, cy);
    if (isLava(tile)) {
      this.player.hit(2);
      this.audio.play('lava');
      this.particles.burst(this.player.x + this.player.w / 2, this.player.y + this.player.h, 10, '#ff4400');
    } else if (isPoison(tile)) {
      this.player.hit(1);
      this.audio.play('poison');
      this.particles.burst(this.player.x + this.player.w / 2, this.player.y + this.player.h, 8, '#88ff00');
    }
  }

  _updatePaused(input) {
    if (input.pause || input.escape) {
      this.state = 'playing';
      this.audio.resumeMusic();
    }
  }

  _updateGameOver(input) {
    if (this.stateTimer > 0) return; // Wait for timer
    if (input.enter || input.start) {
      if (this.persistentLives > 0) {
        // Respawn at current level
        this.startLevel();
      } else {
        // Full reset
        this._resetPersistentState();
        this.state = 'title';
        this._initTitleEmbers();
      }
    }
  }

  _updateLevelComplete(input) {
    // Score tally animation
    this.tallyTimer++;
    if (this.tallyPhase === 0 && this.tallyTimer > 30) {
      this.tallyPhase = 1;
      this.tallyTimer = 0;
    }
    if (this.tallyPhase === 1) {
      // Count up score
      const targetScore = this.player.score;
      if (this.tallyScore < targetScore) {
        this.tallyScore += Math.ceil((targetScore - this.tallyScore) / 20);
        if (this.tallyScore > targetScore) this.tallyScore = targetScore;
      } else {
        this.tallyPhase = 2;
        this.tallyTimer = 0;
      }
    }
    if (this.tallyPhase === 2 && this.tallyTimer > 15) {
      // Count up gems
      const targetGems = this.player.gems;
      if (this.tallyGems < targetGems) {
        this.tallyGems += Math.max(1, Math.ceil((targetGems - this.tallyGems) / 15));
        if (this.tallyGems > targetGems) this.tallyGems = targetGems;
      } else {
        this.tallyPhase = 3;
        this.tallyTimer = 0;
      }
    }

    if (this.tallyPhase >= 3 && (input.enter || input.start)) {
      if (this.currentLevel < 9) {
        this.currentLevel++;
        this.startLevel();
      } else {
        this.state = 'gameWin';
        this.stateTimer = 0;
        this.fireworkTimer = 0;
        this.audio.play('victory');
      }
    }
  }

  _updateBossIntro(input) {
    if (this.stateTimer <= 0) {
      this.state = 'playing';
      if (this.boss) this.boss.active = true;
    }
  }

  _updateGameWin(input) {
    this.fireworkTimer++;

    // Spawn firework particles periodically
    if (this.fireworkTimer % 20 === 0) {
      const fx = 40 + Math.random() * (VIEW_WIDTH - 80);
      const fy = 30 + Math.random() * (VIEW_HEIGHT * 0.5);
      const colors = ['#ff4444', '#ffcc00', '#44ff44', '#4488ff', '#ff44ff', '#ffffff'];
      const color = colors[Math.floor(Math.random() * colors.length)];
      this.particles.burst(fx, fy, 20, color);
    }
    this.particles.update();

    if (input.enter || input.start) {
      this._resetPersistentState();
      this.state = 'title';
      this._initTitleEmbers();
    }
  }

  // ---------------------------------------------------------------
  // DRAW
  // ---------------------------------------------------------------

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    switch (this.state) {
      case 'title':
        this._drawTitle(ctx);
        break;
      case 'levelIntro':
        this._drawLevelIntro(ctx);
        break;
      case 'playing':
      case 'paused':
        this._drawGame(ctx);
        if (this.state === 'paused') this._drawPauseOverlay(ctx);
        break;
      case 'gameOver':
        this._drawGameOver(ctx);
        break;
      case 'levelComplete':
        this._drawLevelComplete(ctx);
        break;
      case 'bossIntro':
        this._drawGame(ctx);
        this._drawBossIntro(ctx);
        break;
      case 'gameWin':
        this._drawGameWin(ctx);
        break;
    }
  }

  _drawTitle(ctx) {
    // Dark gradient background
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    grad.addColorStop(0, '#0a0612');
    grad.addColorStop(0.5, '#1a0a2e');
    grad.addColorStop(1, '#2d1810');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Ember particles
    for (const ember of this.titleEmbers) {
      ctx.globalAlpha = ember.alpha;
      ctx.fillStyle = `hsl(${ember.hue}, 100%, 60%)`;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Dragon silhouette
    this._drawDragonSilhouette(ctx, VIEW_WIDTH / 2, VIEW_HEIGHT * 0.42);

    // Title text with glow
    const titleY = 70;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Outer glow
    ctx.font = 'bold 32px "Segoe UI", sans-serif';
    ctx.shadowColor = '#ff6600';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ff8833';
    ctx.fillText("DRAGON'S REALM", VIEW_WIDTH / 2, titleY);

    // Inner text
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#ffaa00';
    ctx.fillStyle = '#ffeecc';
    ctx.fillText("DRAGON'S REALM", VIEW_WIDTH / 2, titleY);
    ctx.shadowBlur = 0;

    // Subtitle
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillStyle = '#cc8855';
    ctx.fillText('A Fantasy Platformer', VIEW_WIDTH / 2, titleY + 26);

    // Blinking "Press ENTER to Start"
    const blink = Math.sin(this.titleTime * 0.06) > -0.3;
    if (blink) {
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.shadowColor = '#ff6600';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#ffcc88';
      ctx.fillText('Press ENTER to Start', VIEW_WIDTH / 2, VIEW_HEIGHT - 40);
      ctx.shadowBlur = 0;
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  _drawDragonSilhouette(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(30, 10, 5, 0.6)';

    // Body
    ctx.beginPath();
    ctx.ellipse(0, 10, 40, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.ellipse(35, -8, 16, 12, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Neck
    ctx.beginPath();
    ctx.moveTo(15, -5);
    ctx.quadraticCurveTo(25, -12, 22, -16);
    ctx.quadraticCurveTo(30, -18, 35, -8);
    ctx.quadraticCurveTo(25, 2, 15, 5);
    ctx.fill();

    // Wings
    ctx.beginPath();
    ctx.moveTo(-5, -5);
    ctx.quadraticCurveTo(-50, -55, -60, -30);
    ctx.quadraticCurveTo(-45, -15, -15, 5);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(5, -8);
    ctx.quadraticCurveTo(30, -55, 50, -35);
    ctx.quadraticCurveTo(35, -12, 10, 2);
    ctx.fill();

    // Tail
    ctx.beginPath();
    ctx.moveTo(-35, 15);
    ctx.quadraticCurveTo(-60, 25, -70, 10);
    ctx.quadraticCurveTo(-65, 20, -35, 20);
    ctx.fill();

    // Eye glow
    const glowAlpha = 0.5 + 0.3 * Math.sin(this.titleTime * 0.08);
    ctx.fillStyle = `rgba(255, 120, 0, ${glowAlpha})`;
    ctx.beginPath();
    ctx.arc(40, -10, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawLevelIntro(ctx) {
    // Dark background
    ctx.fillStyle = '#0a0612';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Fade calculation based on stateTimer (120 to 0)
    let alpha = 1;
    if (this.stateTimer > 100) {
      alpha = (120 - this.stateTimer) / 20; // fade in
    } else if (this.stateTimer < 20) {
      alpha = this.stateTimer / 20; // fade out
    }
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    const levelNum = this.currentLevel + 1;
    const data = this.allLevelData[this.currentLevel];
    const levelName = data.name || LEVEL_NAMES[this.currentLevel] || `Stage ${levelNum}`;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Level number
    ctx.font = 'bold 28px "Segoe UI", sans-serif';
    ctx.shadowColor = '#ff6600';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffcc88';
    ctx.fillText(`LEVEL ${levelNum}`, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 18);

    // Level name
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.shadowBlur = 6;
    ctx.shadowColor = '#aa6633';
    ctx.fillStyle = '#ddaa77';
    ctx.fillText(levelName, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 14);

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  _drawGame(ctx) {
    // 1. Background
    this.level.drawBackground(ctx, this.camera, VIEW_WIDTH, VIEW_HEIGHT);

    // 2. Apply camera transform
    this.camera.apply(ctx);

    // 3. Draw level tiles
    this.level.draw(ctx, this.camera, this.spriteRenderer);

    // 4. Draw items
    for (const item of this.items) {
      if (!item.collected || item.collectAnim > 0) {
        item.draw(ctx, this.spriteRenderer);
      }
    }

    // 5. Draw checkpoints
    for (const cp of this.checkpoints) {
      cp.draw(ctx, this.spriteRenderer);
    }

    // 6. Draw enemies
    for (const enemy of this.enemies) {
      enemy.draw(ctx, this.spriteRenderer, this.camera);
    }

    // 7. Draw boss
    if (this.boss && this.bossActivated) {
      this.boss.draw(ctx, this.spriteRenderer, this.camera);
      // Draw boss projectiles
      if (this.boss.projectiles) {
        for (const proj of this.boss.projectiles) {
          if (proj.active) proj.draw(ctx, this.spriteRenderer);
        }
      }
    }

    // 8. Draw player fireballs
    if (this.player.fireballs) {
      for (const fb of this.player.fireballs) {
        fb.draw(ctx, this.spriteRenderer);
      }
    }

    // 9. Draw player
    this.player.draw(ctx, this.spriteRenderer);

    // 10. Draw particles (world-space)
    this.particles.draw(ctx, this.camera);

    // 11. Draw HUD world-space popups
    this.hud.draw(ctx, this.camera);

    // 12. Restore camera transform
    this.camera.restore(ctx);

    // 13. Draw screen-space HUD overlay
    this.hud.drawOverlay(ctx, this.player, VIEW_WIDTH, VIEW_HEIGHT, this.level.name);

    // 14. Boss health bar
    if (this.boss && this.bossActivated && !this.boss.defeated) {
      this.hud.drawBossHealth(ctx, this.boss, VIEW_WIDTH);
    }
  }

  _drawPauseOverlay(ctx) {
    // Semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 28px "Segoe UI", sans-serif';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 10);

    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText('Press ESC to Resume', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 18);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  _drawGameOver(ctx) {
    // Dark background
    ctx.fillStyle = '#0a0205';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // "GAME OVER" in red glow
    ctx.font = 'bold 32px "Segoe UI", sans-serif';
    ctx.shadowColor = '#ff0000';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ff3333';
    ctx.fillText('GAME OVER', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 30);
    ctx.shadowBlur = 0;

    // Score display
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillStyle = '#cccccc';
    ctx.fillText(`Score: ${this.persistentScore}`, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 8);

    // Lives remaining
    if (this.persistentLives > 0) {
      ctx.fillStyle = '#88cc88';
      ctx.fillText(`Lives Remaining: ${this.persistentLives}`, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 28);
    } else {
      ctx.fillStyle = '#cc6666';
      ctx.fillText('No Lives Remaining', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 28);
    }

    // Press enter prompt (after timer)
    if (this.stateTimer <= 0) {
      const blink = Math.sin(Date.now() * 0.005) > -0.3;
      if (blink) {
        ctx.font = 'bold 12px "Segoe UI", sans-serif';
        ctx.shadowColor = '#ff4444';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#ff8888';
        if (this.persistentLives > 0) {
          ctx.fillText('Press ENTER to Try Again', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 56);
        } else {
          ctx.fillText('Press ENTER to Return to Title', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 56);
        }
        ctx.shadowBlur = 0;
      }
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  _drawLevelComplete(ctx) {
    // Dark overlay
    ctx.fillStyle = 'rgba(5, 5, 15, 0.85)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // "LEVEL COMPLETE"
    ctx.font = 'bold 26px "Segoe UI", sans-serif';
    ctx.shadowColor = '#44aaff';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#88ccff';
    ctx.fillText('LEVEL COMPLETE', VIEW_WIDTH / 2, 60);
    ctx.shadowBlur = 0;

    const baseY = 105;

    // Score tally
    if (this.tallyPhase >= 1) {
      ctx.font = '14px "Segoe UI", sans-serif';
      ctx.fillStyle = '#dddddd';
      ctx.fillText(`Score: ${this.tallyScore}`, VIEW_WIDTH / 2, baseY);
    }

    // Gems tally
    if (this.tallyPhase >= 2) {
      ctx.fillStyle = '#ffcc44';
      ctx.fillText(`Gems: ${this.tallyGems}`, VIEW_WIDTH / 2, baseY + 26);
    }

    // Level info
    if (this.tallyPhase >= 3) {
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillStyle = '#aaaaaa';
      if (this.currentLevel < 9) {
        ctx.fillText(`Next: Level ${this.currentLevel + 2}`, VIEW_WIDTH / 2, baseY + 56);
      } else {
        ctx.fillText('Final Level Complete!', VIEW_WIDTH / 2, baseY + 56);
      }

      // Press enter
      const blink = Math.sin(Date.now() * 0.005) > -0.3;
      if (blink) {
        ctx.font = 'bold 12px "Segoe UI", sans-serif';
        ctx.shadowColor = '#44aaff';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#88ccff';
        ctx.fillText('Press ENTER to Continue', VIEW_WIDTH / 2, VIEW_HEIGHT - 40);
        ctx.shadowBlur = 0;
      }
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  _drawBossIntro(ctx) {
    if (!this.boss) return;

    // Progress of intro (90 frames total)
    const progress = Math.max(0, (90 - this.stateTimer) / 90);

    // Dark overlay at bottom
    const overlayHeight = 50;
    const overlayY = VIEW_HEIGHT - overlayHeight;
    ctx.fillStyle = `rgba(0, 0, 0, ${0.7 * Math.min(1, progress * 3)})`;
    ctx.fillRect(0, overlayY, VIEW_WIDTH, overlayHeight);

    // Boss name slides in from the right
    const slideOffset = Math.max(0, (1 - progress * 2)) * VIEW_WIDTH * 0.5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 18px "Segoe UI", sans-serif';
    ctx.shadowColor = '#ff4400';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff8844';
    ctx.fillText(this.boss.name || 'BOSS', VIEW_WIDTH / 2 + slideOffset, overlayY + 18);

    // Health bar appears
    if (progress > 0.5) {
      const barAlpha = (progress - 0.5) * 2;
      const barWidth = VIEW_WIDTH * 0.6;
      const barHeight = 6;
      const barX = (VIEW_WIDTH - barWidth) / 2;
      const barY = overlayY + 34;

      ctx.globalAlpha = barAlpha;

      // Bar background
      ctx.fillStyle = '#331111';
      ctx.fillRect(barX, barY, barWidth, barHeight);

      // Bar fill
      ctx.fillStyle = '#cc3333';
      ctx.fillRect(barX, barY, barWidth, barHeight);

      // Bar border
      ctx.strokeStyle = '#ff6644';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barWidth, barHeight);

      ctx.globalAlpha = 1;
    }

    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  _drawGameWin(ctx) {
    // Dark gradient background
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    grad.addColorStop(0, '#0a0820');
    grad.addColorStop(0.5, '#1a1040');
    grad.addColorStop(1, '#2d1810');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Firework particles
    this.particles.drawScreenSpace(ctx);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // "CONGRATULATIONS!" in golden text
    ctx.font = 'bold 28px "Segoe UI", sans-serif';
    ctx.shadowColor = '#ffcc00';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffdd44';
    ctx.fillText('CONGRATULATIONS!', VIEW_WIDTH / 2, 55);

    // Secondary glow layer
    ctx.shadowBlur = 6;
    ctx.shadowColor = '#ffffff';
    ctx.fillStyle = '#fff8e0';
    ctx.fillText('CONGRATULATIONS!', VIEW_WIDTH / 2, 55);
    ctx.shadowBlur = 0;

    // Dragon silhouette (victory pose)
    this._drawDragonSilhouette(ctx, VIEW_WIDTH / 2, VIEW_HEIGHT * 0.44);

    // Final score
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffcc88';
    ctx.fillText(`Final Score: ${this.persistentScore}`, VIEW_WIDTH / 2, VIEW_HEIGHT * 0.68);

    // Gems collected
    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffdd55';
    ctx.fillText(`Gems Collected: ${this.persistentGems}`, VIEW_WIDTH / 2, VIEW_HEIGHT * 0.68 + 22);

    // Message
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillStyle = '#aa8866';
    ctx.fillText('You have conquered the Dark Throne!', VIEW_WIDTH / 2, VIEW_HEIGHT * 0.68 + 46);

    // Blinking prompt
    const blink = Math.sin(Date.now() * 0.005) > -0.3;
    if (blink) {
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.shadowColor = '#ffcc00';
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#ffdd88';
      ctx.fillText('Press ENTER to Return to Title', VIEW_WIDTH / 2, VIEW_HEIGHT - 28);
      ctx.shadowBlur = 0;
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}
