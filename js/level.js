/**
 * Dragon's Realm - Level / Tilemap Renderer
 * Tile rendering, animated tiles, parallax backgrounds
 */

import { TILE_SIZE } from './physics.js';

// ---- Tile sprite name map ----
export const TILE_SPRITE_MAP = {
  1: 'tileGrass', 2: 'tileDirt', 3: 'tileStone', 4: 'tileCrystal',
  5: 'tilePlatform', 6: 'tileLava', 7: 'tilePoison', 8: 'tileIce',
  9: 'tileCloud', 10: 'tileDarkStone', 11: 'tileBone', 12: 'tileWood',
  13: 'tileSnow', 14: 'tileSwampWater'
};

// ---- Background theme palettes ----
const BG_THEMES = {
  forest: {
    skyTop: '#87ceeb',
    skyBottom: '#c8e6c9',
    layers: [
      { color: '#5a9e6f', yBase: 0.55, height: 0.45, hills: true, amplitude: 30, freq: 0.004 },
      { color: '#3d7a4f', yBase: 0.65, height: 0.35, hills: true, amplitude: 22, freq: 0.007 },
    ],
    clouds: true,
    trees: true,
  },
  cave: {
    skyTop: '#0a0a2a',
    skyBottom: '#1a1a3a',
    layers: [
      { color: '#12123a', yBase: 0.0, height: 0.25, stalactites: true },
    ],
    crystalGlow: true,
  },
  mountain: {
    skyTop: '#4a3b8c',
    skyBottom: '#7b93db',
    layers: [
      { color: '#c0d6f0', yBase: 0.45, height: 0.55, peaks: true, amplitude: 50, freq: 0.003 },
      { color: '#9bb8d8', yBase: 0.55, height: 0.45, peaks: true, amplitude: 35, freq: 0.005 },
    ],
    clouds: true,
  },
  volcano: {
    skyTop: '#1a0a0a',
    skyBottom: '#4a1a0a',
    layers: [
      { color: '#3a1500', yBase: 0.6, height: 0.4, hills: true, amplitude: 25, freq: 0.005 },
    ],
    lavaGlow: true,
    ashParticles: true,
  },
  sky: {
    skyTop: '#4a90d9',
    skyBottom: '#87ceeb',
    layers: [
      { color: 'rgba(255,255,255,0.3)', yBase: 0.3, clouds: true },
      { color: 'rgba(255,255,255,0.5)', yBase: 0.5, clouds: true },
      { color: 'rgba(255,255,255,0.7)', yBase: 0.7, clouds: true },
    ],
    birds: true,
  },
  ice: {
    skyTop: '#d0e8f0',
    skyBottom: '#e8f4f8',
    layers: [
      { color: '#b8d8e8', yBase: 0.5, height: 0.5, peaks: true, amplitude: 40, freq: 0.004 },
    ],
    snowFalling: true,
  },
  swamp: {
    skyTop: '#2a3a2a',
    skyBottom: '#4a5a3a',
    layers: [
      { color: '#1a2a1a', yBase: 0.5, height: 0.5, deadTrees: true },
    ],
    mist: true,
  },
  graveyard: {
    skyTop: '#1a0a2a',
    skyBottom: '#2a1a3a',
    layers: [
      { color: '#15102a', yBase: 0.6, height: 0.4, columns: true },
    ],
    ghostWisps: true,
  },
  fortress: {
    skyTop: '#0a0a0a',
    skyBottom: '#1a1a1a',
    layers: [
      { color: '#111111', yBase: 0.0, height: 1.0, brickWalls: true },
    ],
    torchGlow: true,
  },
  shadow: {
    skyTop: '#050010',
    skyBottom: '#150020',
    layers: [
      { color: '#0a0015', yBase: 0.3, height: 0.7, debris: true },
    ],
    redGlow: true,
  },
};

// ---- Level Class ----

export class Level {
  /**
   * @param {Object} data - Level JSON data
   * @param {number[][]} data.tiles - 2D tile array [row][col]
   * @param {number} data.width - Width in tiles
   * @param {number} data.height - Height in tiles
   * @param {string} data.bgType - Background theme key
   * @param {string} data.name - Level display name
   */
  constructor(data) {
    this.tiles = data.tiles || [];
    this.width = data.width || (this.tiles[0] ? this.tiles[0].length : 0);
    this.height = data.height || this.tiles.length;
    this.widthPx = this.width * TILE_SIZE;
    this.heightPx = this.height * TILE_SIZE;
    this.bgType = data.bgType || 'forest';
    this.bgColors = data.bgColors || null;
    this.name = data.name || 'Unnamed';

    // Animation timer for animated tiles (lava, poison, etc.)
    this.animTimer = 0;

    // Cloud state: { "col,row": { touched, timer, disappeared } }
    this.cloudState = {};
    if (data.cloudStates) {
      for (const cs of data.cloudStates) {
        this.cloudState[`${cs.col},${cs.row}`] = {
          touched: cs.touched || false,
          timer: cs.timer || 0,
          disappeared: cs.disappeared || false,
        };
      }
    }

    // Bone crumble state: { "col,row": { timer, crumbled } }
    this.boneState = {};

    // Break particles (from wood tiles, etc.)
    this.breakParticles = [];

    // Ambient background particles (ash, snow, wisps, etc.)
    this._bgParticles = [];
    this._initBgParticles();
  }

  // ---- Tile access ----

  getTile(col, row) {
    if (row < 0 || row >= this.height) return 0;
    if (col < 0 || col >= this.width) return 0;
    return this.tiles[row][col];
  }

  setTile(col, row, value) {
    if (row < 0 || row >= this.height) return;
    if (col < 0 || col >= this.width) return;
    this.tiles[row][col] = value;
  }

  // ---- Cloud tiles ----

  touchCloud(col, row) {
    const key = `${col},${row}`;
    if (!this.cloudState[key]) {
      this.cloudState[key] = { touched: true, timer: 0, disappeared: false };
    } else if (!this.cloudState[key].disappeared) {
      this.cloudState[key].touched = true;
    }
  }

  // ---- Bone tiles ----

  touchBone(col, row) {
    const key = `${col},${row}`;
    if (!this.boneState[key]) {
      this.boneState[key] = { timer: 0, crumbled: false };
    }
  }

  // ---- Break wood tile ----

  breakTile(col, row) {
    const tile = this.getTile(col, row);
    if (tile === 0) return;

    this.setTile(col, row, 0);

    // Spawn break particles
    const cx = col * TILE_SIZE + TILE_SIZE / 2;
    const cy = row * TILE_SIZE + TILE_SIZE / 2;
    const color = tile === 12 ? '#8B5E3C' : '#888';
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
      const speed = 1.5 + Math.random() * 2;
      this.breakParticles.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 2 + Math.random() * 3,
        life: 30 + Math.random() * 20,
        maxLife: 50,
        color,
      });
    }
  }

  // ---- Update ----

  update() {
    this.animTimer++;

    // Update cloud timers
    for (const key in this.cloudState) {
      const cs = this.cloudState[key];
      if (cs.touched && !cs.disappeared) {
        cs.timer++;
        if (cs.timer >= 45) {
          cs.disappeared = true;
          cs.timer = 0;
        }
      } else if (cs.disappeared) {
        cs.timer++;
        if (cs.timer >= 120) {
          // Respawn cloud
          cs.disappeared = false;
          cs.touched = false;
          cs.timer = 0;
        }
      }
    }

    // Update bone timers
    for (const key in this.boneState) {
      const bs = this.boneState[key];
      if (!bs.crumbled) {
        bs.timer++;
        if (bs.timer >= 60) {
          bs.crumbled = true;
          const [col, row] = key.split(',').map(Number);
          this.setTile(col, row, 0);
          // Spawn crumble particles
          const cx = col * TILE_SIZE + TILE_SIZE / 2;
          const cy = row * TILE_SIZE + TILE_SIZE / 2;
          for (let i = 0; i < 6; i++) {
            this.breakParticles.push({
              x: cx + (Math.random() - 0.5) * TILE_SIZE,
              y: cy,
              vx: (Math.random() - 0.5) * 1.5,
              vy: Math.random() * -1.5,
              size: 2 + Math.random() * 2,
              life: 25 + Math.random() * 15,
              maxLife: 40,
              color: '#c8b8a0',
            });
          }
        }
      }
    }

    // Update break particles
    for (let i = this.breakParticles.length - 1; i >= 0; i--) {
      const p = this.breakParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.life--;
      if (p.life <= 0) {
        this.breakParticles.splice(i, 1);
      }
    }

    // Update ambient bg particles
    this._updateBgParticles();
  }

  // ---- Draw tiles ----

  draw(ctx, camera, spriteRenderer) {
    // Calculate visible tile range
    const startCol = Math.max(0, Math.floor(camera.x / TILE_SIZE) - 1);
    const endCol = Math.min(this.width - 1, Math.floor((camera.x + camera.viewWidth) / TILE_SIZE) + 1);
    const startRow = Math.max(0, Math.floor(camera.y / TILE_SIZE) - 1);
    const endRow = Math.min(this.height - 1, Math.floor((camera.y + camera.viewHeight) / TILE_SIZE) + 1);

    const time = this.animTimer;

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const tile = this.tiles[row][col];
        if (tile === 0) continue;

        const x = col * TILE_SIZE;
        const y = row * TILE_SIZE;

        // Cloud: check visibility state
        if (tile === 9) {
          const key = `${col},${row}`;
          const cs = this.cloudState[key];
          if (cs && cs.disappeared) continue;
          // Fade effect when about to disappear
          if (cs && cs.touched) {
            const fade = 1 - (cs.timer / 45);
            ctx.globalAlpha = fade;
          }
        }

        // Bone: shake when about to crumble
        let boneOffsetX = 0;
        if (tile === 11) {
          const key = `${col},${row}`;
          const bs = this.boneState[key];
          if (bs && !bs.crumbled && bs.timer > 30) {
            boneOffsetX = Math.sin(bs.timer * 1.5) * 2;
          }
        }

        // Try sprite renderer first, fall back to procedural
        const spriteName = TILE_SPRITE_MAP[tile];
        if (spriteRenderer && spriteRenderer.hasSprite(spriteName)) {
          spriteRenderer.draw(ctx, spriteName, x + boneOffsetX, y, TILE_SIZE, TILE_SIZE);
        } else {
          this._drawProceduralTile(ctx, tile, x + boneOffsetX, y, time);
        }

        ctx.globalAlpha = 1;
      }
    }

    // Lava glow overlay on tiles above lava
    this._drawLavaGlow(ctx, startCol, endCol, startRow, endRow, time);

    // Poison particles rising from poison tiles
    this._drawPoisonParticles(ctx, startCol, endCol, startRow, endRow, time);

    // Break/crumble particles
    for (const p of this.breakParticles) {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  // ---- Procedural tile drawing (when no sprite is available) ----

  _drawProceduralTile(ctx, tile, x, y, time) {
    const s = TILE_SIZE;

    switch (tile) {
      case 1: // Grass
        ctx.fillStyle = '#5a9e40';
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = '#6cb84a';
        ctx.fillRect(x, y, s, 4);
        // Grass blades
        ctx.fillStyle = '#7dd856';
        for (let i = 2; i < s; i += 5) {
          ctx.fillRect(x + i, y - 2, 2, 4);
        }
        break;

      case 2: // Dirt
        ctx.fillStyle = '#8B6B3E';
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = '#7a5c32';
        ctx.fillRect(x + 3, y + 5, 4, 3);
        ctx.fillRect(x + 14, y + 12, 3, 3);
        break;

      case 3: // Stone
        ctx.fillStyle = '#707070';
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = '#808080';
        ctx.fillRect(x + 1, y + 1, s / 2 - 1, s / 2 - 1);
        ctx.fillRect(x + s / 2, y + s / 2, s / 2 - 1, s / 2 - 1);
        ctx.fillStyle = '#606060';
        ctx.fillRect(x, y + s / 2, s, 1);
        ctx.fillRect(x + s / 2, y, 1, s);
        break;

      case 4: // Crystal
        ctx.fillStyle = '#3a2060';
        ctx.fillRect(x, y, s, s);
        // Crystal shimmer
        const crystalAlpha = 0.4 + 0.3 * Math.sin(time * 0.08 + x * 0.2);
        ctx.globalAlpha = crystalAlpha;
        ctx.fillStyle = '#a060ff';
        ctx.beginPath();
        ctx.moveTo(x + s / 2, y + 2);
        ctx.lineTo(x + s - 3, y + s / 2);
        ctx.lineTo(x + s / 2, y + s - 2);
        ctx.lineTo(x + 3, y + s / 2);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        break;

      case 5: // Platform
        ctx.fillStyle = '#8B7355';
        ctx.fillRect(x, y, s, 8);
        ctx.fillStyle = '#a0865c';
        ctx.fillRect(x, y, s, 3);
        // Support dots
        ctx.fillStyle = '#6b5540';
        ctx.fillRect(x + 2, y + 4, 2, 3);
        ctx.fillRect(x + s - 4, y + 4, 2, 3);
        break;

      case 6: // Lava
        ctx.fillStyle = '#e03000';
        ctx.fillRect(x, y, s, s);
        // Animated surface
        const lavaOff = Math.sin(time * 0.1 + x * 0.3) * 3;
        ctx.fillStyle = '#ff6a00';
        ctx.fillRect(x, y, s, 6 + lavaOff);
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(x, y, s, 3 + lavaOff * 0.5);
        break;

      case 7: // Poison
        ctx.fillStyle = '#204020';
        ctx.fillRect(x, y, s, s);
        const poisonOff = Math.sin(time * 0.08 + x * 0.25) * 2;
        ctx.fillStyle = '#40a040';
        ctx.fillRect(x, y, s, 5 + poisonOff);
        ctx.fillStyle = '#60e060';
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x, y, s, 2 + poisonOff * 0.5);
        ctx.globalAlpha = 1;
        break;

      case 8: // Ice
        ctx.fillStyle = '#a0d8f0';
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = '#c8ecff';
        ctx.fillRect(x + 2, y + 2, 6, 4);
        ctx.fillRect(x + 12, y + 10, 8, 5);
        // Shine
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 1, y + 1, 3, 2);
        ctx.globalAlpha = 1;
        break;

      case 9: // Cloud
        ctx.fillStyle = '#e8e8f0';
        ctx.beginPath();
        ctx.arc(x + s / 2, y + s / 2, s / 2 - 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f4f4ff';
        ctx.beginPath();
        ctx.arc(x + s / 2, y + s / 2 - 2, s / 2 - 4, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 10: // Dark stone
        ctx.fillStyle = '#3a3a4a';
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = '#2a2a3a';
        ctx.fillRect(x + 2, y + 3, s - 4, 2);
        ctx.fillRect(x + 4, y + 12, s - 6, 2);
        break;

      case 11: // Bone
        ctx.fillStyle = '#d8d0c0';
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = '#c8b8a0';
        ctx.fillRect(x + 1, y + s / 2, s - 2, 2);
        // Skull-like markings
        ctx.fillStyle = '#b8a890';
        ctx.fillRect(x + 6, y + 4, 4, 3);
        ctx.fillRect(x + 14, y + 14, 3, 3);
        break;

      case 12: // Wood
        ctx.fillStyle = '#8B5E3C';
        ctx.fillRect(x, y, s, s);
        // Wood grain
        ctx.fillStyle = '#7a4f2c';
        for (let i = 3; i < s; i += 6) {
          ctx.fillRect(x, y + i, s, 1);
        }
        ctx.fillStyle = '#9a7050';
        ctx.fillRect(x + 4, y + 2, 2, s - 4);
        break;

      case 13: // Snow
        ctx.fillStyle = '#e8eef5';
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, s, 5);
        // Sparkle
        ctx.fillStyle = '#d0d8e8';
        ctx.fillRect(x + 8, y + 10, 2, 2);
        ctx.fillRect(x + 16, y + 16, 2, 2);
        break;

      case 14: // Swamp water
        ctx.fillStyle = '#2a4a2a';
        ctx.fillRect(x, y, s, s);
        const swampOff = Math.sin(time * 0.06 + x * 0.2) * 2;
        ctx.fillStyle = '#3a6a3a';
        ctx.fillRect(x, y, s, 4 + swampOff);
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#5a8a4a';
        ctx.fillRect(x, y, s, 2 + swampOff * 0.5);
        ctx.globalAlpha = 1;
        break;

      default:
        ctx.fillStyle = '#ff00ff';
        ctx.fillRect(x, y, s, s);
    }
  }

  // ---- Lava glow on adjacent empty tiles above ----

  _drawLavaGlow(ctx, startCol, endCol, startRow, endRow, time) {
    ctx.save();
    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        if (this.tiles[row][col] !== 6) continue; // Not lava

        // Check tile above
        const aboveRow = row - 1;
        if (aboveRow < 0) continue;
        const aboveTile = this.getTile(col, aboveRow);
        if (aboveTile !== 0) continue; // Not empty above

        const x = col * TILE_SIZE;
        const y = aboveRow * TILE_SIZE;
        const pulse = 0.15 + 0.08 * Math.sin(time * 0.08 + col * 0.5);

        const grad = ctx.createLinearGradient(x, y + TILE_SIZE, x, y);
        grad.addColorStop(0, `rgba(255, 100, 0, ${pulse})`);
        grad.addColorStop(1, 'rgba(255, 100, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      }
    }
    ctx.restore();
  }

  // ---- Poison rising particles ----

  _drawPoisonParticles(ctx, startCol, endCol, startRow, endRow, time) {
    ctx.save();
    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        if (this.tiles[row][col] !== 7) continue; // Not poison

        const x = col * TILE_SIZE;
        const y = row * TILE_SIZE;

        // 2 particles per poison tile, cycling positions
        for (let p = 0; p < 2; p++) {
          const seed = col * 31 + row * 17 + p * 7;
          const cx = x + ((seed * 13) % TILE_SIZE);
          const progress = ((time * 0.02 + seed * 0.1) % 1);
          const py = y - progress * TILE_SIZE * 1.5;
          const alpha = 0.5 * (1 - progress);
          const size = 1.5 + (1 - progress) * 1.5;

          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#60ff60';
          ctx.beginPath();
          ctx.arc(cx, py, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // ---- Background rendering ----

  drawBackground(ctx, camera, viewWidth, viewHeight) {
    const theme = BG_THEMES[this.bgType] || BG_THEMES.forest;

    // Sky gradient
    const skyTop = (this.bgColors && this.bgColors.top) || theme.skyTop;
    const skyBot = (this.bgColors && this.bgColors.bottom) || theme.skyBottom;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, viewHeight);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(1, skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    // Themed elements
    if (theme.clouds) this._drawBgClouds(ctx, camera, viewWidth, viewHeight);
    if (theme.trees) this._drawBgTrees(ctx, camera, viewWidth, viewHeight);
    if (theme.crystalGlow) this._drawCrystalGlow(ctx, viewWidth, viewHeight);
    if (theme.lavaGlow) this._drawBgLavaGlow(ctx, viewWidth, viewHeight);
    if (theme.birds) this._drawBirds(ctx, camera, viewWidth, viewHeight);
    if (theme.mist) this._drawMist(ctx, camera, viewWidth, viewHeight);
    if (theme.ghostWisps) this._drawGhostWisps(ctx, viewWidth, viewHeight);
    if (theme.torchGlow) this._drawTorchGlow(ctx, viewWidth, viewHeight);
    if (theme.redGlow) this._drawRedGlow(ctx, viewWidth, viewHeight);

    // Parallax landscape layers
    if (theme.layers) {
      const totalLayers = theme.layers.length + 2; // extra buffer layers for depth
      theme.layers.forEach((layer, i) => {
        const offset = camera.getParallaxOffset(i, totalLayers);
        this._drawBgLayer(ctx, layer, offset, viewWidth, viewHeight);
      });
    }

    // Ambient particles (drawn over layers)
    if (theme.ashParticles || theme.snowFalling) {
      this._drawBgParticles(ctx, viewWidth, viewHeight);
    }
  }

  // ---- Background layer shapes ----

  _drawBgLayer(ctx, layer, offset, vw, vh) {
    ctx.save();
    ctx.translate(offset.x, offset.y);

    if (layer.hills) {
      this._drawHillLayer(ctx, layer, vw, vh);
    } else if (layer.peaks) {
      this._drawPeakLayer(ctx, layer, vw, vh);
    } else if (layer.stalactites) {
      this._drawStalactiteLayer(ctx, layer, vw, vh);
    } else if (layer.deadTrees) {
      this._drawDeadTreeLayer(ctx, layer, vw, vh);
    } else if (layer.columns) {
      this._drawColumnLayer(ctx, layer, vw, vh);
    } else if (layer.brickWalls) {
      this._drawBrickLayer(ctx, layer, vw, vh);
    } else if (layer.debris) {
      this._drawDebrisLayer(ctx, layer, vw, vh);
    } else if (layer.clouds) {
      this._drawCloudLayer(ctx, layer, vw, vh);
    }

    ctx.restore();
  }

  _drawHillLayer(ctx, layer, vw, vh) {
    const yBase = vh * layer.yBase;
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(-20, vh);
    for (let x = -20; x <= vw + 20; x += 4) {
      const h = Math.sin(x * layer.freq) * layer.amplitude
              + Math.sin(x * layer.freq * 1.7 + 1.3) * (layer.amplitude * 0.4);
      ctx.lineTo(x, yBase - h);
    }
    ctx.lineTo(vw + 20, vh);
    ctx.closePath();
    ctx.fill();
  }

  _drawPeakLayer(ctx, layer, vw, vh) {
    const yBase = vh * layer.yBase;
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(-20, vh);
    for (let x = -20; x <= vw + 20; x += 3) {
      const h = Math.abs(Math.sin(x * layer.freq)) * layer.amplitude
              + Math.sin(x * layer.freq * 2.3 + 0.7) * (layer.amplitude * 0.3);
      ctx.lineTo(x, yBase - h);
    }
    ctx.lineTo(vw + 20, vh);
    ctx.closePath();
    ctx.fill();

    // Snow caps on peaks
    if (layer.color.includes('c0d6') || layer.color.includes('b8d8')) {
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(-20, vh);
      for (let x = -20; x <= vw + 20; x += 3) {
        const h = Math.abs(Math.sin(x * layer.freq)) * layer.amplitude
                + Math.sin(x * layer.freq * 2.3 + 0.7) * (layer.amplitude * 0.3);
        ctx.lineTo(x, yBase - h);
      }
      for (let x = vw + 20; x >= -20; x -= 3) {
        const h = Math.abs(Math.sin(x * layer.freq)) * layer.amplitude
                + Math.sin(x * layer.freq * 2.3 + 0.7) * (layer.amplitude * 0.3);
        ctx.lineTo(x, yBase - h + 8);
      }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  _drawStalactiteLayer(ctx, layer, vw, vh) {
    ctx.fillStyle = layer.color;
    for (let x = 10; x < vw; x += 35 + Math.sin(x) * 10) {
      const h = 20 + Math.abs(Math.sin(x * 0.13)) * 40;
      ctx.beginPath();
      ctx.moveTo(x - 6, 0);
      ctx.lineTo(x, h);
      ctx.lineTo(x + 6, 0);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawDeadTreeLayer(ctx, layer, vw, vh) {
    const yBase = vh * layer.yBase;
    // Ground
    ctx.fillStyle = layer.color;
    ctx.fillRect(0, yBase, vw, vh - yBase);
    // Dead tree silhouettes
    ctx.fillStyle = '#0a1a0a';
    for (let x = 20; x < vw; x += 60 + Math.sin(x * 0.05) * 20) {
      const h = 30 + Math.abs(Math.sin(x * 0.07)) * 25;
      // Trunk
      ctx.fillRect(x - 2, yBase - h, 4, h);
      // Branches
      ctx.beginPath();
      ctx.moveTo(x, yBase - h);
      ctx.lineTo(x - 12, yBase - h - 8);
      ctx.lineTo(x - 10, yBase - h);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, yBase - h + 8);
      ctx.lineTo(x + 14, yBase - h);
      ctx.lineTo(x + 10, yBase - h + 8);
      ctx.fill();
    }
  }

  _drawColumnLayer(ctx, layer, vw, vh) {
    const yBase = vh * layer.yBase;
    ctx.fillStyle = layer.color;
    ctx.fillRect(0, yBase, vw, vh - yBase);
    // Broken columns
    ctx.fillStyle = '#201530';
    for (let x = 30; x < vw; x += 70 + Math.sin(x * 0.03) * 20) {
      const h = 20 + Math.abs(Math.sin(x * 0.11)) * 30;
      ctx.fillRect(x - 5, yBase - h, 10, h);
      // Broken top
      ctx.beginPath();
      ctx.moveTo(x - 7, yBase - h);
      ctx.lineTo(x - 3, yBase - h - 5);
      ctx.lineTo(x + 4, yBase - h - 3);
      ctx.lineTo(x + 7, yBase - h);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawBrickLayer(ctx, layer, vw, vh) {
    ctx.fillStyle = layer.color;
    ctx.fillRect(0, 0, vw, vh);
    // Subtle brick pattern
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 0.5;
    ctx.globalAlpha = 0.3;
    for (let row = 0; row < vh; row += 12) {
      const off = (Math.floor(row / 12) % 2) * 15;
      for (let x = off - 30; x < vw + 30; x += 30) {
        ctx.strokeRect(x, row, 30, 12);
      }
    }
    ctx.globalAlpha = 1;
  }

  _drawDebrisLayer(ctx, layer, vw, vh) {
    const yBase = vh * layer.yBase;
    ctx.fillStyle = layer.color;
    ctx.fillRect(0, yBase, vw, vh - yBase);
    // Floating debris
    ctx.fillStyle = '#1a0030';
    const time = this.animTimer;
    for (let i = 0; i < 8; i++) {
      const fx = (i * 67 + time * 0.15) % (vw + 40) - 20;
      const fy = yBase - 20 + Math.sin(time * 0.03 + i * 2) * 15;
      const size = 3 + (i % 4) * 2;
      ctx.fillRect(fx, fy, size, size);
    }
  }

  _drawCloudLayer(ctx, layer, vw, vh) {
    const yBase = vh * layer.yBase;
    ctx.fillStyle = layer.color;
    for (let x = 15; x < vw; x += 80 + Math.sin(x * 0.02) * 30) {
      const w = 40 + Math.abs(Math.sin(x * 0.05)) * 30;
      this._drawCloudShape(ctx, x, yBase, w, w * 0.35);
    }
  }

  // ---- Background detail renderers ----

  _drawBgClouds(ctx, camera, vw, vh) {
    const offset = camera.getParallaxOffset(0, 5);
    ctx.save();
    ctx.translate(offset.x * 0.5, 0);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';

    for (let i = 0; i < 5; i++) {
      const cx = ((i * 110 + 30) + this.animTimer * 0.08) % (vw + 100) - 50;
      const cy = 20 + i * 18 + Math.sin(i * 2.3) * 10;
      this._drawCloudShape(ctx, cx, cy, 50 + i * 8, 16 + i * 3);
    }
    ctx.restore();
  }

  _drawCloudShape(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - w * 0.25, y + h * 0.15, w * 0.3, h * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + w * 0.25, y + h * 0.1, w * 0.35, h * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawBgTrees(ctx, camera, vw, vh) {
    const offset = camera.getParallaxOffset(1, 5);
    ctx.save();
    ctx.translate(offset.x * 0.7, 0);
    ctx.fillStyle = '#2a6830';

    for (let i = 0; i < 8; i++) {
      const tx = i * 70 + 15 + Math.sin(i * 3.7) * 20;
      const ty = vh * 0.55 + Math.sin(i * 2.1) * 8;
      const h = 25 + (i % 3) * 10;
      // Trunk
      ctx.fillStyle = '#4a3020';
      ctx.fillRect(tx - 2, ty - h, 4, h + 5);
      // Canopy
      ctx.fillStyle = '#2a6830';
      ctx.beginPath();
      ctx.arc(tx, ty - h, 12 + (i % 3) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawCrystalGlow(ctx, vw, vh) {
    const time = this.animTimer;
    for (let i = 0; i < 6; i++) {
      const gx = (i * 83 + 20) % vw;
      const gy = 30 + (i * 47) % (vh - 60);
      const pulse = 0.15 + 0.1 * Math.sin(time * 0.05 + i * 1.5);
      const radius = 20 + i * 5;

      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, radius);
      grad.addColorStop(0, `rgba(120, 60, 255, ${pulse})`);
      grad.addColorStop(1, 'rgba(120, 60, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(gx - radius, gy - radius, radius * 2, radius * 2);
    }
  }

  _drawBgLavaGlow(ctx, vw, vh) {
    const time = this.animTimer;
    const pulse = 0.1 + 0.06 * Math.sin(time * 0.04);
    const grad = ctx.createLinearGradient(0, vh, 0, vh * 0.5);
    grad.addColorStop(0, `rgba(255, 80, 0, ${pulse})`);
    grad.addColorStop(1, 'rgba(255, 80, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, vh * 0.5, vw, vh * 0.5);
  }

  _drawBirds(ctx, camera, vw, vh) {
    const time = this.animTimer;
    ctx.strokeStyle = '#3a3a5a';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 130 + time * 0.3) % (vw + 80)) - 40;
      const by = 30 + i * 25 + Math.sin(time * 0.06 + i) * 8;
      const wing = Math.sin(time * 0.15 + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 6, by + wing);
      ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 2, by - 3, bx + 6, by + wing);
      ctx.stroke();
    }
  }

  _drawMist(ctx, camera, vw, vh) {
    const time = this.animTimer;
    const offset = camera.getParallaxOffset(0, 3);
    ctx.save();
    ctx.translate(offset.x * 0.3, 0);
    for (let i = 0; i < 4; i++) {
      const mx = ((i * 140 + time * 0.12) % (vw + 120)) - 60;
      const my = vh * 0.65 + i * 20 + Math.sin(time * 0.02 + i) * 5;
      const alpha = 0.08 + 0.04 * Math.sin(time * 0.03 + i * 2);
      ctx.fillStyle = `rgba(200, 220, 200, ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(mx, my, 60, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawGhostWisps(ctx, vw, vh) {
    const time = this.animTimer;
    for (let i = 0; i < 5; i++) {
      const wx = (i * 100 + 30 + Math.sin(time * 0.015 + i * 3) * 30) % vw;
      const wy = vh * 0.4 + Math.sin(time * 0.025 + i * 1.7) * 40;
      const alpha = 0.08 + 0.06 * Math.sin(time * 0.04 + i * 2.5);
      const grad = ctx.createRadialGradient(wx, wy, 0, wx, wy, 15);
      grad.addColorStop(0, `rgba(180, 150, 255, ${alpha})`);
      grad.addColorStop(1, 'rgba(180, 150, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(wx - 15, wy - 15, 30, 30);
    }
  }

  _drawTorchGlow(ctx, vw, vh) {
    const time = this.animTimer;
    for (let i = 0; i < 3; i++) {
      const tx = (i + 1) * vw / 4;
      const ty = vh * 0.3;
      const flicker = 0.12 + 0.06 * Math.sin(time * 0.12 + i * 4);
      const radius = 40 + Math.sin(time * 0.15 + i * 3) * 5;
      const grad = ctx.createRadialGradient(tx, ty, 0, tx, ty, radius);
      grad.addColorStop(0, `rgba(255, 180, 60, ${flicker})`);
      grad.addColorStop(1, 'rgba(255, 180, 60, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(tx - radius, ty - radius, radius * 2, radius * 2);
    }
  }

  _drawRedGlow(ctx, vw, vh) {
    const time = this.animTimer;
    const pulse = 0.06 + 0.04 * Math.sin(time * 0.03);
    const grad = ctx.createRadialGradient(vw / 2, vh * 0.8, 0, vw / 2, vh * 0.8, vw * 0.6);
    grad.addColorStop(0, `rgba(200, 0, 0, ${pulse})`);
    grad.addColorStop(1, 'rgba(200, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vw, vh);
  }

  // ---- Ambient background particles ----

  _initBgParticles() {
    const theme = BG_THEMES[this.bgType];
    if (!theme) return;

    const count = theme.ashParticles ? 30 : theme.snowFalling ? 40 : 0;
    for (let i = 0; i < count; i++) {
      this._bgParticles.push(this._spawnBgParticle(true));
    }
  }

  _spawnBgParticle(randomY = false) {
    const theme = BG_THEMES[this.bgType];
    const isAsh = theme && theme.ashParticles;
    return {
      x: Math.random() * 520,
      y: randomY ? Math.random() * 300 : -5,
      vx: (Math.random() - 0.5) * (isAsh ? 0.5 : 0.2),
      vy: 0.3 + Math.random() * (isAsh ? 0.4 : 0.6),
      size: 1 + Math.random() * (isAsh ? 2 : 2.5),
      alpha: 0.3 + Math.random() * 0.4,
    };
  }

  _updateBgParticles() {
    for (const p of this._bgParticles) {
      p.x += p.vx;
      p.y += p.vy;
      p.x += Math.sin(p.y * 0.02) * 0.3;

      if (p.y > 290 || p.x < -10 || p.x > 500) {
        Object.assign(p, this._spawnBgParticle(false));
      }
    }
  }

  _drawBgParticles(ctx, vw, vh) {
    const theme = BG_THEMES[this.bgType];
    const isAsh = theme && theme.ashParticles;
    const color = isAsh ? '#a0a0a0' : '#ffffff';

    for (const p of this._bgParticles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
