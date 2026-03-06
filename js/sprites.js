// sprites.js - Dragon's Realm SpriteRenderer
// Modern vector-style procedural art using Canvas 2D gradients, shadows, and bezier curves

export class SpriteRenderer {
  constructor() {
    this.tileCache = {};
    this.spriteCache = {};
    this.sprites = {};
    this.TILE = 24;

    this._registerTiles();
    this._registerSprites();
  }

  // ── Normalize snake_case to camelCase ─────────────────────────────────────
  _normalizeName(name) {
    if (!name) return name;
    // Convert snake_case to camelCase (e.g. crystal_golem → crystalGolem)
    return name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
  }

  // ── Check if a sprite/tile definition exists ─────────────────────────────
  hasSprite(name) {
    if (!name) return false;
    if (name.startsWith('tile')) return !!this.tiles[name];
    const norm = this._normalizeName(name);
    return !!this.sprites[norm];
  }

  // ── Main draw method ──────────────────────────────────────────────────────
  // Accepts both: draw(ctx, name, x, y, frame, flipX, scale)
  //           and: draw(ctx, name, x, y, w, h, facingRight)
  draw(ctx, name, x, y, a1 = 0, a2 = false, a3 = 1) {
    let frame, flipX, scale;
    if (typeof a1 === 'number' && a1 > 4) {
      // Caller passed (w, h, facingRight) — normalize
      frame = 0;
      flipX = (typeof a3 === 'boolean') ? !a3 : false;
      scale = 1;
    } else {
      frame = typeof a1 === 'number' ? a1 : 0;
      flipX = !!a2;
      scale = (typeof a3 === 'number' && a3 > 0) ? a3 : 1;
    }

    // Normalize snake_case sprite names to camelCase
    const norm = this._normalizeName(name);
    const key = `${norm}_${frame}_${flipX ? 1 : 0}_${scale}`;

    // Check if it's a tile
    if (name.startsWith('tile')) {
      if (!this.tileCache[key]) {
        this.tileCache[key] = this._renderTile(name, scale);
      }
      const cached = this.tileCache[key];
      if (cached) ctx.drawImage(cached, x, y);
      return;
    }

    // Procedural sprite
    if (!this.spriteCache[key]) {
      this.spriteCache[key] = this._renderProcedural(norm, frame, flipX, scale);
    }
    const cached = this.spriteCache[key];
    if (cached) ctx.drawImage(cached, x, y);
  }

  // ── Render a tile to offscreen canvas and cache ───────────────────────────
  _renderTile(name, scale) {
    const def = this.tiles[name];
    if (!def) return null;
    const s = Math.round(this.TILE * scale);
    const off = document.createElement('canvas');
    off.width = s;
    off.height = s;
    const c = off.getContext('2d');
    if (scale !== 1) c.scale(scale, scale);
    def(c, this.TILE);
    return off;
  }

  // ── Render procedural sprite to offscreen canvas and cache ────────────────
  _renderProcedural(name, frame, flipX, scale) {
    const def = this.sprites[name];
    if (!def) return null;
    const w = Math.round(def.width * scale);
    const h = Math.round(def.height * scale);
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const c = off.getContext('2d');
    if (flipX) {
      c.translate(w, 0);
      c.scale(-scale, scale);
    } else if (scale !== 1) {
      c.scale(scale, scale);
    }
    def.draw(c, frame);
    return off;
  }

  // ── Tile registration ─────────────────────────────────────────────────────
  _registerTiles() {
    this.tiles = {};

    // Helper: random seeded by position for deterministic texture
    const pseudoRand = (i) => Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;

    // ── tileGrass ────────────────────────────────────────────────────────
    this.tiles.tileGrass = (c, T) => {
      // Brown dirt bottom
      const dg = c.createLinearGradient(0, T * 0.5, 0, T);
      dg.addColorStop(0, '#92400e');
      dg.addColorStop(1, '#78350f');
      c.fillStyle = dg;
      c.fillRect(0, T * 0.5, T, T * 0.5);

      // Green gradient top
      const gg = c.createLinearGradient(0, 0, 0, T * 0.6);
      gg.addColorStop(0, '#4ade80');
      gg.addColorStop(1, '#166534');
      c.fillStyle = gg;
      c.fillRect(0, 0, T, T * 0.55);

      // Grass blade shapes on top
      c.strokeStyle = '#4ade80';
      c.lineWidth = 1.2;
      for (let i = 0; i < 7; i++) {
        const bx = 2 + i * 3.2;
        const bh = 3 + pseudoRand(i) * 4;
        c.beginPath();
        c.moveTo(bx, T * 0.45);
        c.quadraticCurveTo(bx + (pseudoRand(i + 5) - 0.5) * 4, T * 0.45 - bh, bx + (pseudoRand(i + 10) - 0.5) * 2, T * 0.45 - bh - 1);
        c.stroke();
      }
    };

    // ── tileDirt ─────────────────────────────────────────────────────────
    this.tiles.tileDirt = (c, T) => {
      const g = c.createLinearGradient(0, 0, 0, T);
      g.addColorStop(0, '#92400e');
      g.addColorStop(1, '#78350f');
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);

      // Subtle noise circles for texture
      for (let i = 0; i < 8; i++) {
        const nx = pseudoRand(i * 3) * T;
        const ny = pseudoRand(i * 3 + 1) * T;
        const nr = 1 + pseudoRand(i * 3 + 2) * 2;
        c.fillStyle = `rgba(120,53,15,${0.3 + pseudoRand(i) * 0.3})`;
        c.beginPath();
        c.arc(nx, ny, nr, 0, Math.PI * 2);
        c.fill();
      }
    };

    // ── tileStone ────────────────────────────────────────────────────────
    this.tiles.tileStone = (c, T) => {
      const g = c.createLinearGradient(0, 0, 0, T);
      g.addColorStop(0, '#6b7280');
      g.addColorStop(1, '#374151');
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);

      // 3D bevel - lighter top-left
      c.fillStyle = 'rgba(255,255,255,0.12)';
      c.fillRect(0, 0, T, 2);
      c.fillRect(0, 0, 2, T);

      // Darker bottom-right
      c.fillStyle = 'rgba(0,0,0,0.2)';
      c.fillRect(0, T - 2, T, 2);
      c.fillRect(T - 2, 0, 2, T);

      // Crack lines
      c.strokeStyle = 'rgba(0,0,0,0.2)';
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(T * 0.3, 0);
      c.lineTo(T * 0.35, T * 0.4);
      c.lineTo(T * 0.5, T * 0.5);
      c.stroke();
      c.beginPath();
      c.moveTo(T * 0.7, T * 0.6);
      c.lineTo(T * 0.8, T);
      c.stroke();
    };

    // ── tileCrystal ──────────────────────────────────────────────────────
    this.tiles.tileCrystal = (c, T) => {
      c.globalAlpha = 0.7;
      const g = c.createLinearGradient(0, 0, T, T);
      g.addColorStop(0, '#93c5fd');
      g.addColorStop(0.5, '#60a5fa');
      g.addColorStop(1, '#3b82f6');
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);

      // White highlight spot
      c.globalAlpha = 0.5;
      const rg = c.createRadialGradient(T * 0.3, T * 0.3, 0, T * 0.3, T * 0.3, T * 0.4);
      rg.addColorStop(0, 'rgba(255,255,255,0.8)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = rg;
      c.fillRect(0, 0, T, T);

      // Subtle glow
      c.shadowColor = '#60a5fa';
      c.shadowBlur = 6;
      c.globalAlpha = 0.3;
      c.fillStyle = '#93c5fd';
      c.fillRect(2, 2, T - 4, T - 4);
      c.shadowBlur = 0;
      c.globalAlpha = 1;
    };

    // ── tilePlatform ─────────────────────────────────────────────────────
    this.tiles.tilePlatform = (c, T) => {
      // Wooden plank body
      const g = c.createLinearGradient(0, 0, 0, T);
      g.addColorStop(0, '#b45309');
      g.addColorStop(0.5, '#a16207');
      g.addColorStop(1, '#92400e');
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);

      // Wood grain lines
      c.strokeStyle = 'rgba(120,53,15,0.4)';
      c.lineWidth = 0.6;
      for (let i = 0; i < 5; i++) {
        const ly = 3 + i * 4.5;
        c.beginPath();
        c.moveTo(0, ly);
        c.bezierCurveTo(T * 0.3, ly + 1, T * 0.7, ly - 1, T, ly + 0.5);
        c.stroke();
      }

      // Shadow underneath
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.fillRect(0, T - 3, T, 3);
    };

    // ── tileLava (animated, 2 frames) ────────────────────────────────────
    this.tiles.tileLava = (c, T, frame = 0) => {
      const g = c.createLinearGradient(0, 0, 0, T);
      g.addColorStop(0, '#ef4444');
      g.addColorStop(0.5, '#f97316');
      g.addColorStop(1, '#ef4444');
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);

      // Animated bright spots
      const offX = frame * 6;
      for (let i = 0; i < 4; i++) {
        const sx = ((5 + i * 7 + offX) % T);
        const sy = 4 + pseudoRand(i + frame * 10) * (T - 8);
        const sr = 1.5 + pseudoRand(i + 3) * 2;
        const rg = c.createRadialGradient(sx, sy, 0, sx, sy, sr);
        rg.addColorStop(0, 'rgba(255,255,100,0.9)');
        rg.addColorStop(1, 'rgba(255,165,0,0)');
        c.fillStyle = rg;
        c.beginPath();
        c.arc(sx, sy, sr, 0, Math.PI * 2);
        c.fill();
      }
    };

    // ── tilePoison (animated, 2 frames) ──────────────────────────────────
    this.tiles.tilePoison = (c, T, frame = 0) => {
      c.fillStyle = '#166534';
      c.fillRect(0, 0, T, T);

      // Bright green bubbles at different positions per frame
      const bubbles = frame === 0
        ? [[5, 8, 2.5], [14, 14, 1.8], [20, 6, 2], [9, 19, 1.5]]
        : [[7, 12, 2], [16, 7, 2.2], [12, 18, 1.6], [21, 15, 1.8]];
      bubbles.forEach(([bx, by, br]) => {
        const rg = c.createRadialGradient(bx, by - 0.5, 0, bx, by, br);
        rg.addColorStop(0, 'rgba(74,222,128,0.8)');
        rg.addColorStop(1, 'rgba(74,222,128,0.1)');
        c.fillStyle = rg;
        c.beginPath();
        c.arc(bx, by, br, 0, Math.PI * 2);
        c.fill();
        // Highlight
        c.fillStyle = 'rgba(255,255,255,0.3)';
        c.beginPath();
        c.arc(bx - br * 0.3, by - br * 0.3, br * 0.3, 0, Math.PI * 2);
        c.fill();
      });
    };

    // ── tileIce ──────────────────────────────────────────────────────────
    this.tiles.tileIce = (c, T) => {
      const g = c.createLinearGradient(0, 0, T, T);
      g.addColorStop(0, '#dbeafe');
      g.addColorStop(1, '#bfdbfe');
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);

      // White diagonal shine streak
      c.save();
      c.globalAlpha = 0.5;
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(T * 0.1, 0);
      c.lineTo(T * 0.3, 0);
      c.lineTo(T, T * 0.7);
      c.lineTo(T, T * 0.9);
      c.closePath();
      c.fill();
      c.restore();

      // Slight reflective edge
      c.fillStyle = 'rgba(255,255,255,0.3)';
      c.fillRect(0, 0, T, 1.5);
    };

    // ── tileCloud ────────────────────────────────────────────────────────
    this.tiles.tileCloud = (c, T) => {
      c.globalAlpha = 0.8;
      c.fillStyle = '#f3f4f6';
      // Puffy shape using arcs
      c.beginPath();
      c.arc(T * 0.35, T * 0.55, T * 0.3, 0, Math.PI * 2);
      c.arc(T * 0.6, T * 0.45, T * 0.35, 0, Math.PI * 2);
      c.arc(T * 0.5, T * 0.65, T * 0.25, 0, Math.PI * 2);
      c.arc(T * 0.2, T * 0.6, T * 0.2, 0, Math.PI * 2);
      c.arc(T * 0.8, T * 0.55, T * 0.2, 0, Math.PI * 2);
      c.fill();

      // Highlight
      c.globalAlpha = 0.3;
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(T * 0.45, T * 0.4, T * 0.2, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;
    };

    // ── tileDarkStone ────────────────────────────────────────────────────
    this.tiles.tileDarkStone = (c, T) => {
      const g = c.createLinearGradient(0, 0, 0, T);
      g.addColorStop(0, '#1f2937');
      g.addColorStop(1, '#111827');
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);

      // Mortar lines between bricks
      c.strokeStyle = 'rgba(55,65,81,0.6)';
      c.lineWidth = 1;
      // Horizontal lines
      c.beginPath();
      c.moveTo(0, T * 0.5);
      c.lineTo(T, T * 0.5);
      c.stroke();
      // Vertical - offset per row for brick pattern
      c.beginPath();
      c.moveTo(T * 0.5, 0);
      c.lineTo(T * 0.5, T * 0.5);
      c.stroke();
      c.beginPath();
      c.moveTo(T * 0.25, T * 0.5);
      c.lineTo(T * 0.25, T);
      c.stroke();
      c.beginPath();
      c.moveTo(T * 0.75, T * 0.5);
      c.lineTo(T * 0.75, T);
      c.stroke();
    };

    // ── tileBone ─────────────────────────────────────────────────────────
    this.tiles.tileBone = (c, T) => {
      c.fillStyle = '#d4d4c8';
      c.fillRect(0, 0, T, T);

      // Bone shapes
      c.fillStyle = '#e5e5d0';
      // Horizontal bone
      c.beginPath();
      c.ellipse(T * 0.5, T * 0.35, T * 0.35, 2.5, 0, 0, Math.PI * 2);
      c.fill();
      // Knobs
      c.beginPath();
      c.arc(T * 0.15, T * 0.35, 3, 0, Math.PI * 2);
      c.arc(T * 0.85, T * 0.35, 3, 0, Math.PI * 2);
      c.fill();

      // Second bone diagonal
      c.beginPath();
      c.save();
      c.translate(T * 0.5, T * 0.7);
      c.rotate(-0.4);
      c.ellipse(0, 0, T * 0.25, 2, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();

      // Slight shadow
      c.fillStyle = 'rgba(0,0,0,0.08)';
      c.fillRect(0, 0, T, T);
    };

    // ── tileWood ─────────────────────────────────────────────────────────
    this.tiles.tileWood = (c, T) => {
      const g = c.createLinearGradient(0, 0, 0, T);
      g.addColorStop(0, '#a16207');
      g.addColorStop(1, '#92400e');
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);

      // Horizontal grain lines
      c.strokeStyle = 'rgba(78,40,8,0.3)';
      c.lineWidth = 0.8;
      for (let i = 0; i < 8; i++) {
        const ly = 1.5 + i * 3;
        c.beginPath();
        c.moveTo(0, ly);
        c.bezierCurveTo(T * 0.25, ly + pseudoRand(i) * 2 - 1, T * 0.75, ly - pseudoRand(i + 5) * 2 + 1, T, ly + pseudoRand(i + 2) - 0.5);
        c.stroke();
      }
    };

    // ── tileSnow ─────────────────────────────────────────────────────────
    this.tiles.tileSnow = (c, T) => {
      c.fillStyle = '#f0f0ff';
      c.fillRect(0, 0, T, T);

      // Subtle blue shadow bottom
      const g = c.createLinearGradient(0, T * 0.7, 0, T);
      g.addColorStop(0, 'rgba(191,219,254,0)');
      g.addColorStop(1, 'rgba(191,219,254,0.3)');
      c.fillStyle = g;
      c.fillRect(0, T * 0.7, T, T * 0.3);

      // Sparkle dots
      c.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 5; i++) {
        const sx = pseudoRand(i * 7) * T;
        const sy = pseudoRand(i * 7 + 1) * T;
        c.beginPath();
        c.arc(sx, sy, 0.8, 0, Math.PI * 2);
        c.fill();
      }

      // Blue-tinted highlight
      c.fillStyle = 'rgba(219,234,254,0.15)';
      c.fillRect(0, 0, T, T * 0.3);
    };

    // ── tileSwampWater ───────────────────────────────────────────────────
    this.tiles.tileSwampWater = (c, T) => {
      c.fillStyle = '#052e16';
      c.fillRect(0, 0, T, T);

      // Surface shimmer
      c.strokeStyle = 'rgba(74,222,128,0.15)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, T * 0.2);
      c.bezierCurveTo(T * 0.3, T * 0.15, T * 0.7, T * 0.25, T, T * 0.2);
      c.stroke();
      c.beginPath();
      c.moveTo(0, T * 0.5);
      c.bezierCurveTo(T * 0.4, T * 0.55, T * 0.6, T * 0.45, T, T * 0.5);
      c.stroke();

      // Slight murky gradient overlay
      const g = c.createLinearGradient(0, 0, 0, T);
      g.addColorStop(0, 'rgba(22,101,52,0.15)');
      g.addColorStop(1, 'rgba(0,0,0,0.1)');
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);
    };

    // Override tileLava and tilePoison to handle frames via separate cache keys
    const origLava = this.tiles.tileLava;
    this.tiles.tileLava = origLava;

    const origPoison = this.tiles.tilePoison;
    this.tiles.tilePoison = origPoison;
  }

  // Override draw for animated tiles to include frame in cache key
  drawTile(ctx, name, x, y, frame = 0, scale = 1) {
    const animated = (name === 'tileLava' || name === 'tilePoison');
    const f = animated ? (frame % 2) : 0;
    const key = `${name}_f${f}_${scale}`;

    if (!this.tileCache[key]) {
      const s = Math.round(this.TILE * scale);
      const off = document.createElement('canvas');
      off.width = s;
      off.height = s;
      const c = off.getContext('2d');
      if (scale !== 1) c.scale(scale, scale);
      if (animated) {
        this.tiles[name](c, this.TILE, f);
      } else {
        this.tiles[name](c, this.TILE);
      }
      this.tileCache[key] = off;
    }
    ctx.drawImage(this.tileCache[key], x, y);
  }

  // ── Sprite registration ───────────────────────────────────────────────────
  _registerSprites() {
    this._registerDragonSprites();
    this._registerEnemySprites();
    this._registerBossSprites();
    this._registerItemSprites();
  }

  // ── Dragon sprites (3 growth stages) ──────────────────────────────────────
  _registerDragonSprites() {
    const self = this;

    // ── dragonBaby (18x16) ──────────────────────────────────────────────
    this.sprites.dragonBaby = {
      width: 18, height: 16, frames: 4,
      draw(c, frame) {
        // frame 0=idle, 1-2=run, 3=jump/glide
        const bodyColor = '#f59e0b';
        const bellyColor = '#fbbf24';

        // Body - round shape
        const bg = c.createRadialGradient(9, 9, 1, 9, 9, 8);
        bg.addColorStop(0, bellyColor);
        bg.addColorStop(1, bodyColor);
        c.fillStyle = bg;
        c.beginPath();
        c.ellipse(9, 9, 7, 6.5, 0, 0, Math.PI * 2);
        c.fill();

        // Belly
        c.fillStyle = bellyColor;
        c.beginPath();
        c.ellipse(9, 10.5, 4, 3.5, 0, 0, Math.PI * 2);
        c.fill();

        // Head
        c.fillStyle = bodyColor;
        c.beginPath();
        c.arc(9, 4.5, 5, 0, Math.PI * 2);
        c.fill();

        // Eyes
        c.fillStyle = '#1a1a2e';
        c.beginPath();
        c.arc(7, 3.8, 1.2, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(11, 3.8, 1.2, 0, Math.PI * 2);
        c.fill();
        // Eye highlights
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(7.5, 3.3, 0.5, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(11.5, 3.3, 0.5, 0, Math.PI * 2);
        c.fill();

        // Tiny nostrils
        c.fillStyle = '#b45309';
        c.beginPath();
        c.arc(8, 5.8, 0.5, 0, Math.PI * 2);
        c.arc(10, 5.8, 0.5, 0, Math.PI * 2);
        c.fill();

        // Tiny wing nubs (spread on jump frame)
        c.fillStyle = '#d97706';
        if (frame === 3) {
          // Wings spread
          c.beginPath();
          c.moveTo(3, 7);
          c.quadraticCurveTo(0, 3, 1, 6);
          c.quadraticCurveTo(2, 9, 5, 9);
          c.closePath();
          c.fill();
          c.beginPath();
          c.moveTo(15, 7);
          c.quadraticCurveTo(18, 3, 17, 6);
          c.quadraticCurveTo(16, 9, 13, 9);
          c.closePath();
          c.fill();
        } else {
          // Small nubs
          c.beginPath();
          c.ellipse(4, 7, 2, 1.5, -0.3, 0, Math.PI * 2);
          c.fill();
          c.beginPath();
          c.ellipse(14, 7, 2, 1.5, 0.3, 0, Math.PI * 2);
          c.fill();
        }

        // Stubby tail
        c.fillStyle = bodyColor;
        c.beginPath();
        c.moveTo(14, 12);
        c.quadraticCurveTo(17, 11, 16, 13);
        c.quadraticCurveTo(15, 14, 14, 13);
        c.fill();

        // Legs
        c.fillStyle = '#d97706';
        const legOffset = (frame === 1) ? 1 : (frame === 2) ? -1 : 0;
        // Left leg
        c.beginPath();
        c.ellipse(6.5, 14.5 + legOffset * 0.5, 1.8, 1.5, 0, 0, Math.PI * 2);
        c.fill();
        // Right leg
        c.beginPath();
        c.ellipse(11.5, 14.5 - legOffset * 0.5, 1.8, 1.5, 0, 0, Math.PI * 2);
        c.fill();
      }
    };

    // ── dragonYoung (24x20) ─────────────────────────────────────────────
    this.sprites.dragonYoung = {
      width: 24, height: 20, frames: 6,
      draw(c, frame) {
        // frame 0=idle, 1-2=run, 3=jump, 4-5=fly (wing flap)
        const bodyG = c.createLinearGradient(6, 2, 18, 18);
        bodyG.addColorStop(0, '#fbbf24');
        bodyG.addColorStop(1, '#f59e0b');

        // Body
        c.fillStyle = bodyG;
        c.beginPath();
        c.ellipse(12, 11, 8, 7, 0, 0, Math.PI * 2);
        c.fill();

        // Belly
        c.fillStyle = '#fcd34d';
        c.beginPath();
        c.ellipse(12, 12.5, 5, 4.5, 0, 0, Math.PI * 2);
        c.fill();

        // Head
        const headG = c.createRadialGradient(12, 4, 1, 12, 5, 6);
        headG.addColorStop(0, '#fbbf24');
        headG.addColorStop(1, '#f59e0b');
        c.fillStyle = headG;
        c.beginPath();
        c.arc(12, 5, 5.5, 0, Math.PI * 2);
        c.fill();

        // Horns starting to show
        c.fillStyle = '#92400e';
        c.beginPath();
        c.moveTo(9, 1);
        c.lineTo(8, -1.5);
        c.lineTo(10, 1.5);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(15, 1);
        c.lineTo(16, -1.5);
        c.lineTo(14, 1.5);
        c.closePath();
        c.fill();

        // Eyes
        c.fillStyle = '#1a1a2e';
        c.beginPath();
        c.ellipse(9.5, 4.5, 1.4, 1.6, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(14.5, 4.5, 1.4, 1.6, 0, 0, Math.PI * 2);
        c.fill();
        // Highlights
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(10, 3.8, 0.6, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(15, 3.8, 0.6, 0, Math.PI * 2);
        c.fill();

        // Snout
        c.fillStyle = '#e09a08';
        c.beginPath();
        c.ellipse(12, 7.5, 2.5, 1.5, 0, 0, Math.PI * 2);
        c.fill();
        // Nostrils
        c.fillStyle = '#b45309';
        c.beginPath();
        c.arc(11, 7.5, 0.5, 0, Math.PI * 2);
        c.arc(13, 7.5, 0.5, 0, Math.PI * 2);
        c.fill();

        // Wings with membrane
        c.fillStyle = '#d97706';
        const wingUp = (frame === 4) ? -4 : (frame === 5) ? 2 : (frame === 3) ? -3 : 0;
        // Left wing
        c.beginPath();
        c.moveTo(5, 8);
        c.quadraticCurveTo(0, 4 + wingUp, -1, 7 + wingUp);
        c.quadraticCurveTo(0, 11, 5, 11);
        c.closePath();
        c.fill();
        // Wing membrane
        c.fillStyle = 'rgba(251,191,36,0.4)';
        c.beginPath();
        c.moveTo(5, 8);
        c.quadraticCurveTo(1, 5 + wingUp, 0, 8 + wingUp);
        c.quadraticCurveTo(1, 11, 5, 11);
        c.closePath();
        c.fill();
        // Right wing
        c.fillStyle = '#d97706';
        c.beginPath();
        c.moveTo(19, 8);
        c.quadraticCurveTo(24, 4 + wingUp, 25, 7 + wingUp);
        c.quadraticCurveTo(24, 11, 19, 11);
        c.closePath();
        c.fill();
        c.fillStyle = 'rgba(251,191,36,0.4)';
        c.beginPath();
        c.moveTo(19, 8);
        c.quadraticCurveTo(23, 5 + wingUp, 24, 8 + wingUp);
        c.quadraticCurveTo(23, 11, 19, 11);
        c.closePath();
        c.fill();

        // Tail with more shape
        c.fillStyle = '#f59e0b';
        c.beginPath();
        c.moveTo(18, 14);
        c.quadraticCurveTo(22, 12, 23, 14);
        c.quadraticCurveTo(23, 16, 20, 15);
        c.quadraticCurveTo(19, 15, 18, 15);
        c.fill();

        // Legs
        c.fillStyle = '#d97706';
        const legOff = (frame === 1) ? 1 : (frame === 2) ? -1 : 0;
        c.beginPath();
        c.ellipse(8, 18 + legOff * 0.5, 2.2, 2, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(16, 18 - legOff * 0.5, 2.2, 2, 0, 0, Math.PI * 2);
        c.fill();
      }
    };

    // ── dragonAdult (32x28) ─────────────────────────────────────────────
    this.sprites.dragonAdult = {
      width: 32, height: 28, frames: 8,
      draw(c, frame) {
        // frame 0=idle, 1-2=run, 3=jump, 4-5=fly, 6=glide, 7=fireBreath
        const bodyG = c.createLinearGradient(8, 4, 24, 24);
        bodyG.addColorStop(0, '#fbbf24');
        bodyG.addColorStop(0.5, '#f59e0b');
        bodyG.addColorStop(1, '#d97706');

        // Body
        c.fillStyle = bodyG;
        c.beginPath();
        c.ellipse(16, 15, 10, 9, 0, 0, Math.PI * 2);
        c.fill();

        // Belly with chest scales
        c.fillStyle = '#fcd34d';
        c.beginPath();
        c.ellipse(16, 17, 6, 6, 0, 0, Math.PI * 2);
        c.fill();
        // Scale lines on chest
        c.strokeStyle = 'rgba(217,119,6,0.3)';
        c.lineWidth = 0.5;
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.arc(16, 14 + i * 2, 4 - i * 0.5, 0.3, Math.PI - 0.3);
          c.stroke();
        }

        // Head
        const headG = c.createRadialGradient(16, 5, 1, 16, 6, 7);
        headG.addColorStop(0, '#fbbf24');
        headG.addColorStop(1, '#f59e0b');
        c.fillStyle = headG;
        c.beginPath();
        c.ellipse(16, 6, 6.5, 5.5, 0, 0, Math.PI * 2);
        c.fill();

        // Prominent horns
        c.fillStyle = '#78350f';
        c.beginPath();
        c.moveTo(11, 2);
        c.lineTo(9, -3);
        c.lineTo(10, -2);
        c.lineTo(13, 2.5);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(21, 2);
        c.lineTo(23, -3);
        c.lineTo(22, -2);
        c.lineTo(19, 2.5);
        c.closePath();
        c.fill();

        // Eyes - more intense
        c.fillStyle = '#1a1a2e';
        c.beginPath();
        c.ellipse(13, 5, 1.6, 2, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(19, 5, 1.6, 2, 0, 0, Math.PI * 2);
        c.fill();
        // Eye glow
        c.fillStyle = '#fef08a';
        c.beginPath();
        c.arc(13.5, 4.5, 0.7, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(19.5, 4.5, 0.7, 0, Math.PI * 2);
        c.fill();

        // Snout
        c.fillStyle = '#e09a08';
        c.beginPath();
        c.ellipse(16, 9, 3, 2, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#b45309';
        c.beginPath();
        c.arc(14.5, 9, 0.6, 0, Math.PI * 2);
        c.arc(17.5, 9, 0.6, 0, Math.PI * 2);
        c.fill();

        // Fire breath (frame 7)
        if (frame === 7) {
          c.save();
          c.shadowColor = '#f97316';
          c.shadowBlur = 8;
          const fg = c.createRadialGradient(25, 8, 1, 25, 8, 8);
          fg.addColorStop(0, 'rgba(255,255,100,0.9)');
          fg.addColorStop(0.4, 'rgba(249,115,22,0.7)');
          fg.addColorStop(1, 'rgba(239,68,68,0)');
          c.fillStyle = fg;
          c.beginPath();
          c.moveTo(20, 8);
          c.quadraticCurveTo(28, 5, 32, 7);
          c.quadraticCurveTo(28, 11, 20, 10);
          c.closePath();
          c.fill();
          c.restore();
        }

        // Large wings with gradient membrane
        const wingUp = (frame === 4) ? -6 : (frame === 5) ? 4 : (frame === 3 || frame === 6) ? -4 : 0;
        // Wing bones
        c.fillStyle = '#d97706';
        c.lineWidth = 1.5;
        c.strokeStyle = '#b45309';
        // Left wing
        c.beginPath();
        c.moveTo(7, 10);
        c.quadraticCurveTo(-2, 2 + wingUp, -3, 8 + wingUp);
        c.quadraticCurveTo(-1, 14, 7, 14);
        c.closePath();
        c.fill();
        c.stroke();
        // Left wing membrane
        const wmG = c.createLinearGradient(0, 6 + wingUp, 7, 14);
        wmG.addColorStop(0, 'rgba(251,191,36,0.5)');
        wmG.addColorStop(1, 'rgba(217,119,6,0.2)');
        c.fillStyle = wmG;
        c.beginPath();
        c.moveTo(7, 10);
        c.quadraticCurveTo(0, 4 + wingUp, -2, 9 + wingUp);
        c.quadraticCurveTo(0, 14, 7, 14);
        c.closePath();
        c.fill();
        // Right wing
        c.fillStyle = '#d97706';
        c.beginPath();
        c.moveTo(25, 10);
        c.quadraticCurveTo(34, 2 + wingUp, 35, 8 + wingUp);
        c.quadraticCurveTo(33, 14, 25, 14);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = wmG;
        c.beginPath();
        c.moveTo(25, 10);
        c.quadraticCurveTo(32, 4 + wingUp, 34, 9 + wingUp);
        c.quadraticCurveTo(32, 14, 25, 14);
        c.closePath();
        c.fill();

        // Long tail with spade tip
        c.fillStyle = '#f59e0b';
        c.beginPath();
        c.moveTo(24, 18);
        c.quadraticCurveTo(30, 16, 32, 18);
        c.quadraticCurveTo(32, 21, 29, 20);
        c.quadraticCurveTo(26, 19, 24, 20);
        c.closePath();
        c.fill();
        // Spade tip
        c.fillStyle = '#d97706';
        c.beginPath();
        c.moveTo(31, 18);
        c.lineTo(33, 17);
        c.lineTo(33, 20);
        c.closePath();
        c.fill();

        // Legs
        c.fillStyle = '#d97706';
        const legOff = (frame === 1) ? 1.5 : (frame === 2) ? -1.5 : 0;
        // Front legs
        c.beginPath();
        c.roundRect(10, 22 + legOff * 0.5, 4, 5, 1.5);
        c.fill();
        c.beginPath();
        c.roundRect(18, 22 - legOff * 0.5, 4, 5, 1.5);
        c.fill();
        // Claws
        c.fillStyle = '#78350f';
        c.beginPath();
        c.ellipse(12, 27 + legOff * 0.5, 2.5, 1, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(20, 27 - legOff * 0.5, 2.5, 1, 0, 0, Math.PI * 2);
        c.fill();
      }
    };
  }

  // ── Enemy sprites ─────────────────────────────────────────────────────────
  _registerEnemySprites() {

    // ── goblin (16x18) ──────────────────────────────────────────────────
    this.sprites.goblin = {
      width: 16, height: 18, frames: 2,
      draw(c, frame) {
        // Body - green
        const bg = c.createLinearGradient(4, 4, 12, 16);
        bg.addColorStop(0, '#4ade80');
        bg.addColorStop(1, '#166534');
        c.fillStyle = bg;
        c.beginPath();
        c.ellipse(8, 11, 5, 5.5, 0, 0, Math.PI * 2);
        c.fill();

        // Cloth armor
        c.fillStyle = '#7c6240';
        c.beginPath();
        c.moveTo(4, 9);
        c.lineTo(12, 9);
        c.lineTo(13, 13);
        c.lineTo(3, 13);
        c.closePath();
        c.fill();
        // Belt
        c.fillStyle = '#5c4030';
        c.fillRect(4, 12, 8, 1.5);

        // Head
        c.fillStyle = '#4ade80';
        c.beginPath();
        c.arc(8, 5, 4, 0, Math.PI * 2);
        c.fill();

        // Pointy ears
        c.fillStyle = '#22c55e';
        c.beginPath();
        c.moveTo(3, 4);
        c.lineTo(0, 2);
        c.lineTo(3, 6);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(13, 4);
        c.lineTo(16, 2);
        c.lineTo(13, 6);
        c.closePath();
        c.fill();

        // Eyes - beady
        c.fillStyle = '#b91c1c';
        c.beginPath();
        c.arc(6.5, 4.5, 1, 0, Math.PI * 2);
        c.arc(9.5, 4.5, 1, 0, Math.PI * 2);
        c.fill();

        // Mouth
        c.strokeStyle = '#166534';
        c.lineWidth = 0.7;
        c.beginPath();
        c.arc(8, 6.5, 1.5, 0.2, Math.PI - 0.2);
        c.stroke();

        // Legs - alternate per frame
        c.fillStyle = '#166534';
        const lo = frame === 0 ? 1 : -1;
        c.beginPath();
        c.ellipse(6, 16.5 + lo * 0.5, 2, 2, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(10, 16.5 - lo * 0.5, 2, 2, 0, 0, Math.PI * 2);
        c.fill();
      }
    };

    // ── bat (18x14) ─────────────────────────────────────────────────────
    this.sprites.bat = {
      width: 18, height: 14, frames: 2,
      draw(c, frame) {
        const wingAngle = frame === 0 ? -0.4 : 0.3;

        // Body
        c.fillStyle = '#581c87';
        c.beginPath();
        c.ellipse(9, 8, 3, 3.5, 0, 0, Math.PI * 2);
        c.fill();

        // Wings
        c.fillStyle = '#7c3aed';
        // Left wing
        c.save();
        c.translate(6, 7);
        c.rotate(wingAngle);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-5, -4, -8, -1);
        c.quadraticCurveTo(-6, 2, -3, 1);
        c.quadraticCurveTo(-1, 3, 0, 1);
        c.closePath();
        c.fill();
        c.restore();
        // Right wing
        c.save();
        c.translate(12, 7);
        c.rotate(-wingAngle);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(5, -4, 8, -1);
        c.quadraticCurveTo(6, 2, 3, 1);
        c.quadraticCurveTo(1, 3, 0, 1);
        c.closePath();
        c.fill();
        c.restore();

        // Ears
        c.fillStyle = '#581c87';
        c.beginPath();
        c.moveTo(7, 5);
        c.lineTo(6, 2);
        c.lineTo(8.5, 5);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(11, 5);
        c.lineTo(12, 2);
        c.lineTo(9.5, 5);
        c.closePath();
        c.fill();

        // Red glowing eyes
        c.save();
        c.shadowColor = '#ef4444';
        c.shadowBlur = 4;
        c.fillStyle = '#ef4444';
        c.beginPath();
        c.arc(7.5, 7, 0.8, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(10.5, 7, 0.8, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    };

    // ── skeleton (16x20) ────────────────────────────────────────────────
    this.sprites.skeleton = {
      width: 16, height: 20, frames: 2,
      draw(c, frame) {
        const offLeg = frame === 0 ? 1 : -1;

        // Skull
        c.fillStyle = '#e5e5d0';
        c.beginPath();
        c.arc(8, 4.5, 4, 0, Math.PI * 2);
        c.fill();
        // Jaw
        c.beginPath();
        c.arc(8, 7, 2.5, 0, Math.PI);
        c.fill();

        // Glowing cyan eye sockets
        c.save();
        c.shadowColor = '#22d3ee';
        c.shadowBlur = 5;
        c.fillStyle = '#22d3ee';
        c.beginPath();
        c.arc(6.5, 4, 1.2, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(9.5, 4, 1.2, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Nose hole
        c.fillStyle = '#9ca3af';
        c.beginPath();
        c.moveTo(8, 5.5);
        c.lineTo(7.2, 6.5);
        c.lineTo(8.8, 6.5);
        c.closePath();
        c.fill();

        // Teeth
        c.fillStyle = '#d4d4c8';
        for (let i = 0; i < 4; i++) {
          c.fillRect(6.2 + i * 1.1, 7, 0.8, 1.2);
        }

        // Ribcage / spine
        c.strokeStyle = '#e5e5d0';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(8, 8.5);
        c.lineTo(8, 14);
        c.stroke();
        // Ribs
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.moveTo(5, 9.5 + i * 1.8);
          c.quadraticCurveTo(8, 10.5 + i * 1.8, 11, 9.5 + i * 1.8);
          c.stroke();
        }

        // Arms
        c.beginPath();
        c.moveTo(5, 9);
        c.lineTo(2, 12);
        c.lineTo(3, 13);
        c.stroke();
        c.beginPath();
        c.moveTo(11, 9);
        c.lineTo(14, 12);
        c.lineTo(13, 13);
        c.stroke();

        // Pelvis
        c.beginPath();
        c.moveTo(5.5, 14);
        c.quadraticCurveTo(8, 15.5, 10.5, 14);
        c.stroke();

        // Legs
        c.beginPath();
        c.moveTo(6, 14.5);
        c.lineTo(5.5 + offLeg * 0.5, 18);
        c.lineTo(4 + offLeg * 0.5, 19.5);
        c.stroke();
        c.beginPath();
        c.moveTo(10, 14.5);
        c.lineTo(10.5 - offLeg * 0.5, 18);
        c.lineTo(12 - offLeg * 0.5, 19.5);
        c.stroke();
      }
    };

    // ── fireImp (14x14) ─────────────────────────────────────────────────
    this.sprites.fireImp = {
      width: 14, height: 14, frames: 2,
      draw(c, frame) {
        const hover = frame === 0 ? 0 : -1;

        // Flame aura
        c.save();
        c.shadowColor = '#f97316';
        c.shadowBlur = 8;

        // Body
        const bg = c.createRadialGradient(7, 7 + hover, 1, 7, 7 + hover, 6);
        bg.addColorStop(0, '#fbbf24');
        bg.addColorStop(0.6, '#ef4444');
        bg.addColorStop(1, 'rgba(239,68,68,0)');
        c.fillStyle = bg;
        c.beginPath();
        c.ellipse(7, 7 + hover, 5, 5, 0, 0, Math.PI * 2);
        c.fill();

        // Inner body
        c.fillStyle = '#ef4444';
        c.beginPath();
        c.ellipse(7, 7 + hover, 3.5, 3.5, 0, 0, Math.PI * 2);
        c.fill();

        // Face
        c.fillStyle = '#fbbf24';
        c.beginPath();
        c.ellipse(7, 6 + hover, 2.5, 2, 0, 0, Math.PI * 2);
        c.fill();

        // Eyes
        c.fillStyle = '#1a1a2e';
        c.beginPath();
        c.arc(5.8, 5.8 + hover, 0.7, 0, Math.PI * 2);
        c.arc(8.2, 5.8 + hover, 0.7, 0, Math.PI * 2);
        c.fill();

        // Mouth
        c.fillStyle = '#7c2d12';
        c.beginPath();
        c.arc(7, 7.5 + hover, 1, 0.2, Math.PI - 0.2);
        c.fill();

        // Flame wisps on top
        c.fillStyle = '#fbbf24';
        c.beginPath();
        c.moveTo(5, 3 + hover);
        c.quadraticCurveTo(4, 0 + hover, 6, 2 + hover);
        c.fill();
        c.beginPath();
        c.moveTo(7, 2.5 + hover);
        c.quadraticCurveTo(7, -1 + hover, 8, 2 + hover);
        c.fill();
        c.beginPath();
        c.moveTo(9, 3 + hover);
        c.quadraticCurveTo(10, 0 + hover, 8.5, 2.5 + hover);
        c.fill();

        c.restore();
      }
    };

    // ── iceWolf (22x16) ─────────────────────────────────────────────────
    this.sprites.iceWolf = {
      width: 22, height: 16, frames: 2,
      draw(c, frame) {
        const run = frame === 0 ? 1 : -1;

        // Body
        const bg = c.createLinearGradient(4, 4, 18, 14);
        bg.addColorStop(0, '#dbeafe');
        bg.addColorStop(1, '#93c5fd');
        c.fillStyle = bg;
        c.beginPath();
        c.ellipse(11, 9, 8, 5, 0, 0, Math.PI * 2);
        c.fill();

        // Head
        c.fillStyle = '#bfdbfe';
        c.beginPath();
        c.ellipse(18, 6, 4, 3.5, 0.2, 0, Math.PI * 2);
        c.fill();

        // Ears
        c.fillStyle = '#93c5fd';
        c.beginPath();
        c.moveTo(16, 4);
        c.lineTo(15.5, 1);
        c.lineTo(17, 3.5);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(19, 3.5);
        c.lineTo(19.5, 0.5);
        c.lineTo(20, 3);
        c.closePath();
        c.fill();

        // Snout
        c.fillStyle = '#e0f2fe';
        c.beginPath();
        c.ellipse(21, 6.5, 2, 1.5, 0, 0, Math.PI * 2);
        c.fill();
        // Nose
        c.fillStyle = '#1e3a5f';
        c.beginPath();
        c.arc(22, 6, 0.7, 0, Math.PI * 2);
        c.fill();

        // Eyes - icy blue
        c.save();
        c.shadowColor = '#60a5fa';
        c.shadowBlur = 3;
        c.fillStyle = '#60a5fa';
        c.beginPath();
        c.arc(18.5, 5.5, 0.9, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Tail
        c.fillStyle = '#93c5fd';
        c.beginPath();
        c.moveTo(3, 8);
        c.quadraticCurveTo(0, 5, 1, 7);
        c.quadraticCurveTo(1, 10, 3, 10);
        c.closePath();
        c.fill();

        // Legs
        c.fillStyle = '#bfdbfe';
        // Front legs
        c.fillRect(14, 12 + run * 0.5, 2, 3.5);
        c.fillRect(16.5, 12 - run * 0.5, 2, 3.5);
        // Back legs
        c.fillRect(5, 12 - run * 0.5, 2, 3.5);
        c.fillRect(7.5, 12 + run * 0.5, 2, 3.5);

        // Frost particles
        c.fillStyle = 'rgba(191,219,254,0.6)';
        for (let i = 0; i < 4; i++) {
          const px = 3 + Math.abs(Math.sin(i * 2.1 + frame)) * 16;
          const py = 2 + Math.abs(Math.sin(i * 3.3 + frame * 2)) * 8;
          c.beginPath();
          c.arc(px, py, 0.6, 0, Math.PI * 2);
          c.fill();
        }
      }
    };

    // ── ghost (16x18) ───────────────────────────────────────────────────
    this.sprites.ghost = {
      width: 16, height: 18, frames: 2,
      draw(c, frame) {
        const wobble = frame === 0 ? 0 : 1;

        c.save();
        c.globalAlpha = 0.6;
        c.shadowColor = '#e2e8f0';
        c.shadowBlur = 6;

        // Wispy body
        const bg = c.createRadialGradient(8, 8, 1, 8, 9, 9);
        bg.addColorStop(0, 'rgba(255,255,255,0.9)');
        bg.addColorStop(1, 'rgba(226,232,240,0.2)');
        c.fillStyle = bg;
        c.beginPath();
        c.moveTo(3, 8);
        c.quadraticCurveTo(2, 2, 8, 1);
        c.quadraticCurveTo(14, 2, 13, 8);
        // Wispy bottom
        c.quadraticCurveTo(13, 14, 12 + wobble, 16);
        c.quadraticCurveTo(10, 14, 9 + wobble, 17);
        c.quadraticCurveTo(7, 14, 6 - wobble, 16);
        c.quadraticCurveTo(4, 14, 3, 8);
        c.closePath();
        c.fill();

        // Eyes - dark hollow
        c.globalAlpha = 0.9;
        c.fillStyle = '#1e293b';
        c.beginPath();
        c.ellipse(6, 7, 1.5, 2, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(10, 7, 1.5, 2, 0, 0, Math.PI * 2);
        c.fill();

        // Mouth
        c.beginPath();
        c.ellipse(8, 10, 1.5, 1, 0, 0, Math.PI * 2);
        c.fill();

        c.restore();
      }
    };

    // ── darkKnight (18x22) ──────────────────────────────────────────────
    this.sprites.darkKnight = {
      width: 18, height: 22, frames: 2,
      draw(c, frame) {
        const walk = frame === 0 ? 1 : -1;

        // Body armor - dark silhouette
        const ag = c.createLinearGradient(3, 4, 15, 20);
        ag.addColorStop(0, '#1f2937');
        ag.addColorStop(1, '#111827');
        c.fillStyle = ag;
        c.beginPath();
        c.ellipse(9, 12, 6, 7, 0, 0, Math.PI * 2);
        c.fill();

        // Helmet
        c.fillStyle = '#1f2937';
        c.beginPath();
        c.arc(9, 5, 5, 0, Math.PI * 2);
        c.fill();
        // Visor slit
        c.save();
        c.shadowColor = '#a855f7';
        c.shadowBlur = 4;
        c.fillStyle = '#a855f7';
        c.fillRect(5, 4.5, 8, 1.5);
        c.restore();

        // Helmet crest
        c.fillStyle = '#374151';
        c.beginPath();
        c.moveTo(9, 0);
        c.lineTo(7, 3);
        c.lineTo(11, 3);
        c.closePath();
        c.fill();

        // Shoulder pauldrons
        c.fillStyle = '#374151';
        c.beginPath();
        c.ellipse(3.5, 9, 3, 2, -0.2, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(14.5, 9, 3, 2, 0.2, 0, Math.PI * 2);
        c.fill();

        // Purple glow accents
        c.save();
        c.shadowColor = '#a855f7';
        c.shadowBlur = 3;
        c.strokeStyle = '#a855f7';
        c.lineWidth = 0.8;
        // Chest glow line
        c.beginPath();
        c.moveTo(7, 9);
        c.lineTo(9, 11);
        c.lineTo(11, 9);
        c.stroke();
        c.restore();

        // Legs
        c.fillStyle = '#1f2937';
        c.fillRect(6, 17 + walk * 0.5, 3, 4.5);
        c.fillRect(10, 17 - walk * 0.5, 3, 4.5);

        // Boots
        c.fillStyle = '#374151';
        c.fillRect(5.5, 20 + walk * 0.5, 4, 2);
        c.fillRect(9.5, 20 - walk * 0.5, 4, 2);
      }
    };

    // ── shadowMinion (14x16) ────────────────────────────────────────────
    this.sprites.shadowMinion = {
      width: 14, height: 16, frames: 2,
      draw(c, frame) {
        const drift = frame === 0 ? 0 : 1;

        c.save();
        c.globalAlpha = 0.75;

        // Dark wispy amorphous shape
        const sg = c.createRadialGradient(7, 8, 1, 7, 8, 7);
        sg.addColorStop(0, '#4c1d95');
        sg.addColorStop(0.6, '#1e1b4b');
        sg.addColorStop(1, 'rgba(30,27,75,0)');
        c.fillStyle = sg;
        c.beginPath();
        c.moveTo(3, 6);
        c.quadraticCurveTo(2 - drift, 2, 7, 1);
        c.quadraticCurveTo(12 + drift, 2, 11, 6);
        c.quadraticCurveTo(13, 10, 11 + drift, 14);
        c.quadraticCurveTo(8, 16, 5 - drift, 14);
        c.quadraticCurveTo(1, 10, 3, 6);
        c.closePath();
        c.fill();

        // Inner darker core
        c.fillStyle = 'rgba(15,10,50,0.5)';
        c.beginPath();
        c.ellipse(7, 8, 3.5, 4, 0, 0, Math.PI * 2);
        c.fill();

        // Eyes - glowing
        c.globalAlpha = 1;
        c.shadowColor = '#c084fc';
        c.shadowBlur = 4;
        c.fillStyle = '#c084fc';
        c.beginPath();
        c.arc(5.5, 7, 0.8, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(8.5, 7, 0.8, 0, Math.PI * 2);
        c.fill();

        c.restore();
      }
    };
  }

  // ── Boss sprites ──────────────────────────────────────────────────────────
  _registerBossSprites() {

    // ── crystalGolem (36x40) ────────────────────────────────────────────
    this.sprites.crystalGolem = {
      width: 36, height: 40, frames: 2,
      draw(c, frame) {
        const step = frame === 0 ? 0 : 1;

        // Large crystalline body
        const bg = c.createLinearGradient(8, 4, 28, 36);
        bg.addColorStop(0, '#818cf8');
        bg.addColorStop(0.5, '#6366f1');
        bg.addColorStop(1, '#4338ca');
        c.fillStyle = bg;

        // Torso - angular crystal shapes
        c.beginPath();
        c.moveTo(10, 12);
        c.lineTo(18, 4);
        c.lineTo(26, 12);
        c.lineTo(28, 24);
        c.lineTo(18, 28);
        c.lineTo(8, 24);
        c.closePath();
        c.fill();

        // Shoulder crystals
        c.fillStyle = '#a5b4fc';
        c.beginPath();
        c.moveTo(6, 14);
        c.lineTo(3, 10);
        c.lineTo(10, 12);
        c.lineTo(8, 16);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(30, 14);
        c.lineTo(33, 10);
        c.lineTo(26, 12);
        c.lineTo(28, 16);
        c.closePath();
        c.fill();

        // Glowing core
        c.save();
        c.shadowColor = '#c4b5fd';
        c.shadowBlur = 10;
        const cg = c.createRadialGradient(18, 18, 1, 18, 18, 5);
        cg.addColorStop(0, 'rgba(255,255,255,0.9)');
        cg.addColorStop(0.5, 'rgba(196,181,253,0.5)');
        cg.addColorStop(1, 'rgba(196,181,253,0)');
        c.fillStyle = cg;
        c.beginPath();
        c.arc(18, 18, 5, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Head - angular
        c.fillStyle = '#818cf8';
        c.beginPath();
        c.moveTo(14, 6);
        c.lineTo(18, 0);
        c.lineTo(22, 6);
        c.lineTo(20, 10);
        c.lineTo(16, 10);
        c.closePath();
        c.fill();

        // Eyes
        c.save();
        c.shadowColor = '#e0e7ff';
        c.shadowBlur = 4;
        c.fillStyle = '#e0e7ff';
        c.beginPath();
        c.arc(16, 6, 1, 0, Math.PI * 2);
        c.arc(20, 6, 1, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Arms - crystal pillars
        c.fillStyle = '#6366f1';
        // Left arm
        c.beginPath();
        c.moveTo(6, 14);
        c.lineTo(2, 22);
        c.lineTo(5, 24);
        c.lineTo(9, 18);
        c.closePath();
        c.fill();
        // Right arm
        c.beginPath();
        c.moveTo(30, 14);
        c.lineTo(34, 22);
        c.lineTo(31, 24);
        c.lineTo(27, 18);
        c.closePath();
        c.fill();

        // Legs
        c.fillStyle = '#4338ca';
        c.beginPath();
        c.moveTo(12, 26);
        c.lineTo(10, 36 + step);
        c.lineTo(14, 38 + step);
        c.lineTo(16, 28);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(24, 26);
        c.lineTo(26, 36 - step);
        c.lineTo(22, 38 - step);
        c.lineTo(20, 28);
        c.closePath();
        c.fill();

        // Crystal facet highlights
        c.strokeStyle = 'rgba(255,255,255,0.2)';
        c.lineWidth = 0.5;
        c.beginPath();
        c.moveTo(18, 4);
        c.lineTo(18, 28);
        c.stroke();
        c.beginPath();
        c.moveTo(10, 12);
        c.lineTo(26, 12);
        c.stroke();
      }
    };

    // ── skySerpent head (20x16) + body segment (16x16) ──────────────────
    this.sprites.skySerpentHead = {
      width: 20, height: 16, frames: 2,
      draw(c, frame) {
        const jawOpen = frame === 0 ? 0 : 2;

        // Head
        const hg = c.createLinearGradient(2, 2, 18, 14);
        hg.addColorStop(0, '#22c55e');
        hg.addColorStop(1, '#15803d');
        c.fillStyle = hg;
        c.beginPath();
        c.ellipse(10, 7, 9, 6, 0, 0, Math.PI * 2);
        c.fill();

        // Snout
        c.fillStyle = '#16a34a';
        c.beginPath();
        c.ellipse(17, 7 - jawOpen * 0.3, 4, 2.5, 0, -Math.PI * 0.5, Math.PI * 0.5);
        c.fill();

        // Jaw
        c.fillStyle = '#15803d';
        c.beginPath();
        c.ellipse(17, 8 + jawOpen * 0.3, 3.5, 2 + jawOpen * 0.3, 0, 0, Math.PI * 0.5);
        c.fill();

        // Electric blue accents
        c.save();
        c.shadowColor = '#38bdf8';
        c.shadowBlur = 5;
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(4, 4);
        c.lineTo(7, 3);
        c.lineTo(10, 4);
        c.stroke();
        c.restore();

        // Eyes
        c.save();
        c.shadowColor = '#38bdf8';
        c.shadowBlur = 4;
        c.fillStyle = '#38bdf8';
        c.beginPath();
        c.ellipse(8, 5, 1.5, 2, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#0f172a';
        c.beginPath();
        c.ellipse(8.5, 5, 0.7, 1.5, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Crest/horn
        c.fillStyle = '#166534';
        c.beginPath();
        c.moveTo(5, 2);
        c.lineTo(3, -2);
        c.lineTo(7, 1);
        c.closePath();
        c.fill();
      }
    };

    this.sprites.skySerpentBody = {
      width: 16, height: 16, frames: 2,
      draw(c, frame) {
        const sway = frame === 0 ? 0 : 1;
        const bg = c.createLinearGradient(2, 0, 14, 16);
        bg.addColorStop(0, '#22c55e');
        bg.addColorStop(1, '#15803d');
        c.fillStyle = bg;
        c.beginPath();
        c.ellipse(8 + sway, 8, 6, 7, 0, 0, Math.PI * 2);
        c.fill();

        // Belly stripe
        c.fillStyle = '#bbf7d0';
        c.beginPath();
        c.ellipse(8 + sway, 9, 3, 5, 0, 0, Math.PI * 2);
        c.fill();

        // Electric stripe
        c.save();
        c.shadowColor = '#38bdf8';
        c.shadowBlur = 2;
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(4 + sway, 4);
        c.lineTo(8 + sway, 3);
        c.lineTo(12 + sway, 4);
        c.stroke();
        c.restore();
      }
    };

    // ── forgeGuardian (40x44) ───────────────────────────────────────────
    this.sprites.forgeGuardian = {
      width: 40, height: 44, frames: 2,
      draw(c, frame) {
        const step = frame === 0 ? 0 : 1;

        // Massive mechanical body
        const bg = c.createLinearGradient(8, 4, 32, 40);
        bg.addColorStop(0, '#6b7280');
        bg.addColorStop(0.5, '#4b5563');
        bg.addColorStop(1, '#374151');
        c.fillStyle = bg;

        // Torso - blocky mechanical
        c.beginPath();
        c.roundRect(10, 10, 20, 22, 3);
        c.fill();

        // Chest plate
        c.fillStyle = '#4b5563';
        c.beginPath();
        c.roundRect(13, 12, 14, 10, 2);
        c.fill();

        // Orange glow from joints
        c.save();
        c.shadowColor = '#f97316';
        c.shadowBlur = 8;
        // Chest core
        const cg = c.createRadialGradient(20, 17, 1, 20, 17, 4);
        cg.addColorStop(0, '#fbbf24');
        cg.addColorStop(0.5, '#f97316');
        cg.addColorStop(1, 'rgba(249,115,22,0.1)');
        c.fillStyle = cg;
        c.beginPath();
        c.arc(20, 17, 4, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Head - mechanical helmet
        c.fillStyle = '#6b7280';
        c.beginPath();
        c.roundRect(14, 2, 12, 10, 2);
        c.fill();
        // Visor
        c.save();
        c.shadowColor = '#f97316';
        c.shadowBlur = 4;
        c.fillStyle = '#f97316';
        c.fillRect(16, 5, 8, 3);
        c.restore();

        // Arms - mechanical
        c.fillStyle = '#4b5563';
        // Left arm
        c.beginPath();
        c.roundRect(2, 12 + step, 9, 6, 2);
        c.fill();
        c.fillRect(3, 18 + step, 7, 10);
        // Joint glow left
        c.save();
        c.shadowColor = '#f97316';
        c.shadowBlur = 4;
        c.fillStyle = '#f97316';
        c.beginPath();
        c.arc(6, 18 + step, 2, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Right arm
        c.fillStyle = '#4b5563';
        c.beginPath();
        c.roundRect(29, 12 - step, 9, 6, 2);
        c.fill();
        c.fillRect(30, 18 - step, 7, 10);
        // Joint glow right
        c.save();
        c.shadowColor = '#f97316';
        c.shadowBlur = 4;
        c.fillStyle = '#f97316';
        c.beginPath();
        c.arc(34, 18 - step, 2, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Legs
        c.fillStyle = '#374151';
        c.fillRect(12, 32 + step, 7, 10);
        c.fillRect(21, 32 - step, 7, 10);
        // Knee glow
        c.save();
        c.shadowColor = '#f97316';
        c.shadowBlur = 3;
        c.fillStyle = '#f97316';
        c.beginPath();
        c.arc(15.5, 37 + step, 1.5, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(24.5, 37 - step, 1.5, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Feet
        c.fillStyle = '#4b5563';
        c.beginPath();
        c.roundRect(10, 41 + step, 10, 3, 1);
        c.fill();
        c.beginPath();
        c.roundRect(20, 41 - step, 10, 3, 1);
        c.fill();
      }
    };

    // ── iceWyrm head (24x20) + body (18x18) ────────────────────────────
    this.sprites.iceWyrmHead = {
      width: 24, height: 20, frames: 2,
      draw(c, frame) {
        const jaw = frame === 0 ? 0 : 2;

        // Head
        const hg = c.createLinearGradient(2, 2, 22, 18);
        hg.addColorStop(0, '#bfdbfe');
        hg.addColorStop(1, '#60a5fa');
        c.fillStyle = hg;
        c.beginPath();
        c.ellipse(12, 10, 10, 8, 0, 0, Math.PI * 2);
        c.fill();

        // Ice horns
        c.fillStyle = '#dbeafe';
        c.beginPath();
        c.moveTo(7, 3);
        c.lineTo(4, -3);
        c.lineTo(9, 4);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(17, 3);
        c.lineTo(20, -3);
        c.lineTo(15, 4);
        c.closePath();
        c.fill();

        // Eyes
        c.save();
        c.shadowColor = '#93c5fd';
        c.shadowBlur = 5;
        c.fillStyle = '#e0f2fe';
        c.beginPath();
        c.ellipse(8, 8, 2, 2.5, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#1e40af';
        c.beginPath();
        c.ellipse(8.5, 8, 1, 2, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#e0f2fe';
        c.beginPath();
        c.ellipse(16, 8, 2, 2.5, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#1e40af';
        c.beginPath();
        c.ellipse(16.5, 8, 1, 2, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Jaw
        c.fillStyle = '#93c5fd';
        c.beginPath();
        c.ellipse(12, 14 + jaw, 6, 3, 0, 0, Math.PI);
        c.fill();

        // Frost particles
        c.fillStyle = 'rgba(219,234,254,0.7)';
        for (let i = 0; i < 5; i++) {
          const fx = 4 + Math.abs(Math.sin(i * 1.7 + frame)) * 16;
          const fy = 1 + Math.abs(Math.cos(i * 2.3 + frame * 2)) * 6;
          c.beginPath();
          c.arc(fx, fy, 0.8, 0, Math.PI * 2);
          c.fill();
        }
      }
    };

    this.sprites.iceWyrmBody = {
      width: 18, height: 18, frames: 2,
      draw(c, frame) {
        const sway = frame === 0 ? 0 : 1;
        const bg = c.createLinearGradient(2, 0, 16, 18);
        bg.addColorStop(0, '#bfdbfe');
        bg.addColorStop(1, '#60a5fa');
        c.fillStyle = bg;
        c.beginPath();
        c.ellipse(9 + sway, 9, 7, 8, 0, 0, Math.PI * 2);
        c.fill();

        // Belly
        c.fillStyle = '#dbeafe';
        c.beginPath();
        c.ellipse(9 + sway, 10, 4, 6, 0, 0, Math.PI * 2);
        c.fill();

        // Ice ridge
        c.fillStyle = '#93c5fd';
        c.beginPath();
        c.moveTo(7 + sway, 2);
        c.lineTo(9 + sway, 0);
        c.lineTo(11 + sway, 2);
        c.closePath();
        c.fill();
      }
    };

    // ── swampHydra (40x36) ──────────────────────────────────────────────
    this.sprites.swampHydra = {
      width: 40, height: 36, frames: 2,
      draw(c, frame) {
        const sway = frame === 0 ? 0 : 1;

        // Body
        const bg = c.createRadialGradient(20, 24, 3, 20, 24, 14);
        bg.addColorStop(0, '#166534');
        bg.addColorStop(1, '#052e16');
        c.fillStyle = bg;
        c.beginPath();
        c.ellipse(20, 24, 14, 10, 0, 0, Math.PI * 2);
        c.fill();

        // Necks and heads (3 heads)
        const heads = [
          { nx: 12, ny: 8, hx: 8 - sway, hy: 3 },
          { nx: 20, ny: 6, hx: 20, hy: 1 + sway },
          { nx: 28, ny: 8, hx: 32 + sway, hy: 3 }
        ];
        heads.forEach(h => {
          // Neck
          c.fillStyle = '#15803d';
          c.beginPath();
          c.moveTo(h.nx - 2, 16);
          c.quadraticCurveTo(h.nx - 1, h.ny + 2, h.hx - 2, h.hy + 3);
          c.lineTo(h.hx + 2, h.hy + 3);
          c.quadraticCurveTo(h.nx + 1, h.ny + 2, h.nx + 2, 16);
          c.closePath();
          c.fill();

          // Head
          c.fillStyle = '#166534';
          c.beginPath();
          c.ellipse(h.hx, h.hy + 2, 4, 3, 0, 0, Math.PI * 2);
          c.fill();

          // Eyes
          c.fillStyle = '#fbbf24';
          c.beginPath();
          c.arc(h.hx - 1.5, h.hy + 1, 0.8, 0, Math.PI * 2);
          c.arc(h.hx + 1.5, h.hy + 1, 0.8, 0, Math.PI * 2);
          c.fill();

          // Mouth
          c.fillStyle = '#7c2d12';
          c.beginPath();
          c.ellipse(h.hx, h.hy + 4, 2.5, 1, 0, 0, Math.PI);
          c.fill();
        });

        // Poison drip particles
        c.fillStyle = 'rgba(74,222,128,0.6)';
        for (let i = 0; i < 4; i++) {
          const dx = 10 + Math.abs(Math.sin(i * 2.5 + frame)) * 20;
          const dy = 8 + Math.abs(Math.sin(i * 1.8 + frame * 3)) * 8;
          c.beginPath();
          c.arc(dx, dy, 1, 0, Math.PI * 2);
          c.fill();
        }

        // Legs (stubby)
        c.fillStyle = '#052e16';
        c.beginPath();
        c.ellipse(12, 33 + sway, 3, 3, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(28, 33 - sway, 3, 3, 0, 0, Math.PI * 2);
        c.fill();
      }
    };

    // ── boneDragon (44x40) ──────────────────────────────────────────────
    this.sprites.boneDragon = {
      width: 44, height: 40, frames: 2,
      draw(c, frame) {
        const wingFlap = frame === 0 ? 0 : -3;

        c.save();
        c.shadowColor = '#60a5fa';
        c.shadowBlur = 6;

        // Skeletal body
        c.strokeStyle = '#e5e5d0';
        c.fillStyle = '#d4d4c8';
        c.lineWidth = 1.5;

        // Spine
        c.beginPath();
        c.moveTo(10, 22);
        c.bezierCurveTo(15, 18, 28, 18, 34, 22);
        c.stroke();

        // Ribcage
        for (let i = 0; i < 5; i++) {
          const rx = 14 + i * 4;
          c.beginPath();
          c.arc(rx, 20, 4, 0.3, Math.PI - 0.3);
          c.stroke();
        }

        // Skull
        c.fillStyle = '#e5e5d0';
        c.beginPath();
        c.ellipse(36, 18, 6, 5, 0.2, 0, Math.PI * 2);
        c.fill();
        // Jaw
        c.beginPath();
        c.ellipse(39, 21, 4, 2.5, 0.2, -0.2, Math.PI + 0.2);
        c.fill();
        // Eye sockets
        c.fillStyle = '#60a5fa';
        c.beginPath();
        c.arc(34, 16.5, 1.8, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(38, 16.5, 1.8, 0, Math.PI * 2);
        c.fill();
        // Horns
        c.fillStyle = '#d4d4c8';
        c.beginPath();
        c.moveTo(33, 14);
        c.lineTo(30, 9);
        c.lineTo(34, 14);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(39, 14);
        c.lineTo(42, 9);
        c.lineTo(38, 14);
        c.closePath();
        c.fill();

        // Wing bones
        c.strokeStyle = '#d4d4c8';
        c.lineWidth = 1.5;
        // Left wing
        c.beginPath();
        c.moveTo(16, 18);
        c.lineTo(8, 8 + wingFlap);
        c.lineTo(2, 12 + wingFlap);
        c.stroke();
        c.beginPath();
        c.moveTo(8, 8 + wingFlap);
        c.lineTo(4, 6 + wingFlap);
        c.stroke();
        // Wing membrane (ghostly)
        c.fillStyle = 'rgba(96,165,250,0.15)';
        c.beginPath();
        c.moveTo(16, 18);
        c.lineTo(8, 8 + wingFlap);
        c.lineTo(2, 12 + wingFlap);
        c.lineTo(4, 6 + wingFlap);
        c.lineTo(14, 16);
        c.closePath();
        c.fill();

        // Right wing
        c.strokeStyle = '#d4d4c8';
        c.beginPath();
        c.moveTo(28, 18);
        c.lineTo(24, 8 + wingFlap);
        c.lineTo(18, 10 + wingFlap);
        c.stroke();
        c.fillStyle = 'rgba(96,165,250,0.15)';
        c.beginPath();
        c.moveTo(28, 18);
        c.lineTo(24, 8 + wingFlap);
        c.lineTo(18, 10 + wingFlap);
        c.closePath();
        c.fill();

        // Tail bones
        c.strokeStyle = '#d4d4c8';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(10, 22);
        c.bezierCurveTo(6, 24, 3, 28, 1, 32);
        c.stroke();
        // Tail tip
        c.fillStyle = '#d4d4c8';
        c.beginPath();
        c.moveTo(1, 32);
        c.lineTo(-1, 30);
        c.lineTo(0, 34);
        c.closePath();
        c.fill();

        // Leg bones
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(15, 24);
        c.lineTo(13, 32);
        c.lineTo(11, 36);
        c.lineTo(15, 36);
        c.stroke();
        c.beginPath();
        c.moveTo(29, 24);
        c.lineTo(31, 32);
        c.lineTo(29, 36);
        c.lineTo(33, 36);
        c.stroke();

        c.restore();
      }
    };

    // ── darkKnightCaptain (24x28) ───────────────────────────────────────
    this.sprites.darkKnightCaptain = {
      width: 24, height: 28, frames: 2,
      draw(c, frame) {
        const walk = frame === 0 ? 0 : 1;

        // Ornate dark armor body
        const ag = c.createLinearGradient(4, 6, 20, 24);
        ag.addColorStop(0, '#1f2937');
        ag.addColorStop(1, '#0f172a');
        c.fillStyle = ag;
        c.beginPath();
        c.roundRect(6, 8, 12, 14, 2);
        c.fill();

        // Chest ornament
        c.save();
        c.shadowColor = '#a855f7';
        c.shadowBlur = 5;
        c.strokeStyle = '#a855f7';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(9, 10);
        c.lineTo(12, 14);
        c.lineTo(15, 10);
        c.stroke();
        c.beginPath();
        c.arc(12, 12, 2, 0, Math.PI * 2);
        c.stroke();
        c.restore();

        // Helmet with ornate crest
        c.fillStyle = '#1f2937';
        c.beginPath();
        c.arc(12, 6, 5.5, 0, Math.PI * 2);
        c.fill();
        // Crest - larger
        c.fillStyle = '#374151';
        c.beginPath();
        c.moveTo(12, -2);
        c.lineTo(9, 4);
        c.lineTo(15, 4);
        c.closePath();
        c.fill();
        // Visor
        c.save();
        c.shadowColor = '#a855f7';
        c.shadowBlur = 5;
        c.fillStyle = '#a855f7';
        c.fillRect(8, 5, 8, 2);
        c.restore();

        // Shoulder pauldrons - larger/ornate
        c.fillStyle = '#374151';
        c.beginPath();
        c.ellipse(4, 10, 4, 3, -0.3, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(20, 10, 4, 3, 0.3, 0, Math.PI * 2);
        c.fill();
        // Spike on pauldrons
        c.fillStyle = '#1f2937';
        c.beginPath();
        c.moveTo(3, 8);
        c.lineTo(1, 6);
        c.lineTo(4, 9);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(21, 8);
        c.lineTo(23, 6);
        c.lineTo(20, 9);
        c.closePath();
        c.fill();

        // Purple energy shield (left arm)
        c.save();
        c.globalAlpha = 0.4;
        c.shadowColor = '#a855f7';
        c.shadowBlur = 8;
        c.fillStyle = '#a855f7';
        c.beginPath();
        c.ellipse(2, 16, 4, 5, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Sword (right hand)
        c.fillStyle = '#9ca3af';
        c.fillRect(21, 10 - walk, 1.5, 14);
        // Sword hilt
        c.fillStyle = '#78350f';
        c.fillRect(19, 14, 5, 1.5);

        // Legs
        c.fillStyle = '#1f2937';
        c.fillRect(8, 22 + walk, 3.5, 5.5);
        c.fillRect(12.5, 22 - walk, 3.5, 5.5);

        // Boots
        c.fillStyle = '#374151';
        c.beginPath();
        c.roundRect(7, 26 + walk, 5, 2, 1);
        c.fill();
        c.beginPath();
        c.roundRect(12, 26 - walk, 5, 2, 1);
        c.fill();
      }
    };

    // ── shadowDragon (48x44) ────────────────────────────────────────────
    this.sprites.shadowDragon = {
      width: 48, height: 44, frames: 2,
      draw(c, frame) {
        const wingFlap = frame === 0 ? 0 : -5;

        c.save();

        // Shadow aura
        c.shadowColor = '#7c3aed';
        c.shadowBlur = 12;

        // Body
        const bg = c.createRadialGradient(24, 24, 3, 24, 24, 16);
        bg.addColorStop(0, '#2e1065');
        bg.addColorStop(0.7, '#1e1b4b');
        bg.addColorStop(1, '#0c0a1d');
        c.fillStyle = bg;
        c.beginPath();
        c.ellipse(24, 24, 14, 11, 0, 0, Math.PI * 2);
        c.fill();

        // Belly
        c.fillStyle = '#1e1b4b';
        c.beginPath();
        c.ellipse(24, 26, 8, 7, 0, 0, Math.PI * 2);
        c.fill();

        // Head
        const headG = c.createRadialGradient(24, 10, 2, 24, 11, 8);
        headG.addColorStop(0, '#2e1065');
        headG.addColorStop(1, '#1e1b4b');
        c.fillStyle = headG;
        c.beginPath();
        c.ellipse(24, 11, 8, 7, 0, 0, Math.PI * 2);
        c.fill();

        // Horns - dark twisted
        c.fillStyle = '#0f172a';
        c.beginPath();
        c.moveTo(18, 6);
        c.bezierCurveTo(16, 2, 13, 0, 12, -2);
        c.lineTo(14, 1);
        c.bezierCurveTo(16, 3, 19, 6, 20, 7);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(30, 6);
        c.bezierCurveTo(32, 2, 35, 0, 36, -2);
        c.lineTo(34, 1);
        c.bezierCurveTo(32, 3, 29, 6, 28, 7);
        c.closePath();
        c.fill();

        // Red glowing eyes
        c.save();
        c.shadowColor = '#ef4444';
        c.shadowBlur = 8;
        c.fillStyle = '#ef4444';
        c.beginPath();
        c.ellipse(20, 10, 1.8, 2.2, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(28, 10, 1.8, 2.2, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Massive wings
        c.fillStyle = '#1e1b4b';
        // Left wing
        c.beginPath();
        c.moveTo(12, 18);
        c.quadraticCurveTo(-2, 6 + wingFlap, -4, 14 + wingFlap);
        c.quadraticCurveTo(-3, 22, 4, 20 + wingFlap * 0.5);
        c.quadraticCurveTo(2, 26, 12, 24);
        c.closePath();
        c.fill();
        // Wing membrane
        c.fillStyle = 'rgba(124,58,237,0.15)';
        c.beginPath();
        c.moveTo(12, 18);
        c.quadraticCurveTo(0, 10 + wingFlap, -2, 16 + wingFlap);
        c.quadraticCurveTo(0, 24, 12, 24);
        c.closePath();
        c.fill();

        // Right wing
        c.fillStyle = '#1e1b4b';
        c.beginPath();
        c.moveTo(36, 18);
        c.quadraticCurveTo(50, 6 + wingFlap, 52, 14 + wingFlap);
        c.quadraticCurveTo(51, 22, 44, 20 + wingFlap * 0.5);
        c.quadraticCurveTo(46, 26, 36, 24);
        c.closePath();
        c.fill();
        c.fillStyle = 'rgba(124,58,237,0.15)';
        c.beginPath();
        c.moveTo(36, 18);
        c.quadraticCurveTo(48, 10 + wingFlap, 50, 16 + wingFlap);
        c.quadraticCurveTo(48, 24, 36, 24);
        c.closePath();
        c.fill();

        // Tail with shadow wisps
        c.fillStyle = '#1e1b4b';
        c.beginPath();
        c.moveTo(14, 30);
        c.bezierCurveTo(8, 32, 4, 36, 0, 40);
        c.lineTo(2, 38);
        c.bezierCurveTo(6, 34, 10, 30, 16, 30);
        c.closePath();
        c.fill();

        // Shadow wisps
        c.globalAlpha = 0.3;
        c.fillStyle = '#7c3aed';
        for (let i = 0; i < 6; i++) {
          const wx = 8 + Math.sin(i * 1.5 + frame * 2) * 16 + 12;
          const wy = 30 + Math.cos(i * 2.1 + frame) * 6;
          c.beginPath();
          c.ellipse(wx, wy, 2, 1, Math.sin(i) * 0.5, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 1;

        // Legs
        c.fillStyle = '#1e1b4b';
        // Front legs
        c.beginPath();
        c.roundRect(18, 32, 4, 8, 1);
        c.fill();
        c.beginPath();
        c.roundRect(26, 32, 4, 8, 1);
        c.fill();
        // Claws
        c.fillStyle = '#0f172a';
        c.beginPath();
        c.moveTo(17, 39);
        c.lineTo(15, 41);
        c.lineTo(18, 40);
        c.lineTo(20, 41);
        c.lineTo(23, 40);
        c.fill();
        c.beginPath();
        c.moveTo(25, 39);
        c.lineTo(24, 41);
        c.lineTo(27, 40);
        c.lineTo(29, 41);
        c.lineTo(31, 40);
        c.fill();

        c.restore();
      }
    };
  }

  // ── Item sprites ──────────────────────────────────────────────────────────
  _registerItemSprites() {

    // ── gem (10x10) ─────────────────────────────────────────────────────
    this.sprites.gem = {
      width: 10, height: 10, frames: 1,
      draw(c, frame) {
        c.save();
        c.shadowColor = '#fbbf24';
        c.shadowBlur = 4;

        // Diamond shape
        const g = c.createLinearGradient(2, 2, 8, 8);
        g.addColorStop(0, '#fcd34d');
        g.addColorStop(0.5, '#f59e0b');
        g.addColorStop(1, '#d97706');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(5, 1);
        c.lineTo(9, 5);
        c.lineTo(5, 9);
        c.lineTo(1, 5);
        c.closePath();
        c.fill();

        // Facet line
        c.strokeStyle = 'rgba(255,255,255,0.4)';
        c.lineWidth = 0.5;
        c.beginPath();
        c.moveTo(5, 1);
        c.lineTo(5, 9);
        c.stroke();
        c.beginPath();
        c.moveTo(1, 5);
        c.lineTo(9, 5);
        c.stroke();

        // Sparkle highlight
        c.fillStyle = 'rgba(255,255,255,0.7)';
        c.beginPath();
        c.arc(4, 3.5, 1, 0, Math.PI * 2);
        c.fill();

        c.restore();
      }
    };

    // ── heart (12x12) ───────────────────────────────────────────────────
    this.sprites.heart = {
      width: 12, height: 12, frames: 1,
      draw(c, frame) {
        c.save();
        c.shadowColor = '#ef4444';
        c.shadowBlur = 4;

        const hg = c.createRadialGradient(6, 5, 1, 6, 6, 6);
        hg.addColorStop(0, '#fca5a5');
        hg.addColorStop(0.5, '#ef4444');
        hg.addColorStop(1, '#b91c1c');
        c.fillStyle = hg;

        // Heart shape
        c.beginPath();
        c.moveTo(6, 10);
        c.bezierCurveTo(1, 7, -1, 3, 3, 1.5);
        c.bezierCurveTo(5, 0.5, 6, 2.5, 6, 3.5);
        c.bezierCurveTo(6, 2.5, 7, 0.5, 9, 1.5);
        c.bezierCurveTo(13, 3, 11, 7, 6, 10);
        c.closePath();
        c.fill();

        // Highlight
        c.fillStyle = 'rgba(255,255,255,0.4)';
        c.beginPath();
        c.arc(4, 3.5, 1.5, 0, Math.PI * 2);
        c.fill();

        c.restore();
      }
    };

    // ── dragonGem (14x14) animated 4 frames, color shifting ─────────────
    this.sprites.dragonGem = {
      width: 14, height: 14, frames: 4,
      draw(c, frame) {
        const colors = [
          ['#a855f7', '#7c3aed', '#6d28d9'],
          ['#60a5fa', '#3b82f6', '#2563eb'],
          ['#f472b6', '#ec4899', '#db2777'],
          ['#34d399', '#10b981', '#059669']
        ];
        const [light, mid, dark] = colors[frame % 4];

        c.save();
        c.shadowColor = mid;
        c.shadowBlur = 8;

        // Crystal shape
        const g = c.createLinearGradient(3, 1, 11, 13);
        g.addColorStop(0, light);
        g.addColorStop(0.5, mid);
        g.addColorStop(1, dark);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(7, 0);
        c.lineTo(12, 4);
        c.lineTo(10, 12);
        c.lineTo(4, 12);
        c.lineTo(2, 4);
        c.closePath();
        c.fill();

        // Facets
        c.strokeStyle = 'rgba(255,255,255,0.3)';
        c.lineWidth = 0.5;
        c.beginPath();
        c.moveTo(7, 0);
        c.lineTo(7, 12);
        c.stroke();
        c.beginPath();
        c.moveTo(2, 4);
        c.lineTo(12, 4);
        c.stroke();

        // Central glow
        const cg = c.createRadialGradient(7, 6, 0, 7, 6, 4);
        cg.addColorStop(0, 'rgba(255,255,255,0.6)');
        cg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = cg;
        c.beginPath();
        c.arc(7, 6, 4, 0, Math.PI * 2);
        c.fill();

        // Magical particles
        c.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 3; i++) {
          const px = 3 + Math.sin(i * 2.5 + frame * 1.5) * 4 + 4;
          const py = 2 + Math.cos(i * 3.1 + frame * 1.2) * 4 + 3;
          c.beginPath();
          c.arc(px, py, 0.5, 0, Math.PI * 2);
          c.fill();
        }

        c.restore();
      }
    };

    // ── dragonHeart (14x14) ─────────────────────────────────────────────
    this.sprites.dragonHeart = {
      width: 14, height: 14, frames: 2,
      draw(c, frame) {
        const pulse = frame === 0 ? 0 : 0.5;

        c.save();
        c.shadowColor = '#f59e0b';
        c.shadowBlur = 6 + pulse * 3;

        // Heart with gold-red gradient
        const hg = c.createRadialGradient(7, 6, 1, 7, 7, 7);
        hg.addColorStop(0, '#fbbf24');
        hg.addColorStop(0.5, '#ef4444');
        hg.addColorStop(1, '#b91c1c');
        c.fillStyle = hg;

        const s = 1 + pulse * 0.05; // very slight scale for pulse
        c.translate(7, 7);
        c.scale(s, s);
        c.translate(-7, -7);

        c.beginPath();
        c.moveTo(7, 12);
        c.bezierCurveTo(1, 8, -1, 3, 3.5, 1.5);
        c.bezierCurveTo(5.5, 0.5, 7, 3, 7, 4);
        c.bezierCurveTo(7, 3, 8.5, 0.5, 10.5, 1.5);
        c.bezierCurveTo(15, 3, 13, 8, 7, 12);
        c.closePath();
        c.fill();

        // Flame wisps
        c.fillStyle = 'rgba(251,191,36,0.6)';
        c.beginPath();
        c.moveTo(4, 3);
        c.quadraticCurveTo(3, 0, 5, 2);
        c.fill();
        c.beginPath();
        c.moveTo(10, 3);
        c.quadraticCurveTo(11, 0, 9, 2);
        c.fill();
        c.beginPath();
        c.moveTo(7, 2);
        c.quadraticCurveTo(7, -1, 7.5, 1.5);
        c.fill();

        // Highlight
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.beginPath();
        c.arc(5, 4, 1.5, 0, Math.PI * 2);
        c.fill();

        c.restore();
      }
    };

    // ── checkpoint (12x20) ──────────────────────────────────────────────
    this.sprites.checkpoint = {
      width: 12, height: 20, frames: 2,
      draw(c, frame) {
        // frame 0 = inactive, frame 1 = activated
        const active = frame === 1;
        const baseColor = active ? '#60a5fa' : '#6b7280';
        const glowColor = active ? '#93c5fd' : '#9ca3af';

        c.save();
        if (active) {
          c.shadowColor = '#60a5fa';
          c.shadowBlur = 8;
        }

        // Pillar base
        c.fillStyle = '#4b5563';
        c.beginPath();
        c.roundRect(2, 16, 8, 4, 1);
        c.fill();

        // Crystal pillar
        const pg = c.createLinearGradient(3, 4, 9, 16);
        pg.addColorStop(0, glowColor);
        pg.addColorStop(1, baseColor);
        c.fillStyle = pg;
        c.beginPath();
        c.moveTo(4, 16);
        c.lineTo(3, 6);
        c.lineTo(6, 2);
        c.lineTo(9, 6);
        c.lineTo(8, 16);
        c.closePath();
        c.fill();

        // Crystal top point
        c.fillStyle = glowColor;
        c.beginPath();
        c.moveTo(6, 0);
        c.lineTo(4, 4);
        c.lineTo(8, 4);
        c.closePath();
        c.fill();

        // Inner glow
        if (active) {
          const ig = c.createRadialGradient(6, 8, 0, 6, 8, 4);
          ig.addColorStop(0, 'rgba(255,255,255,0.5)');
          ig.addColorStop(1, 'rgba(147,197,253,0)');
          c.fillStyle = ig;
          c.beginPath();
          c.arc(6, 8, 4, 0, Math.PI * 2);
          c.fill();
        }

        // Facet highlight
        c.fillStyle = 'rgba(255,255,255,0.2)';
        c.beginPath();
        c.moveTo(4.5, 6);
        c.lineTo(6, 3);
        c.lineTo(6, 14);
        c.lineTo(4.5, 14);
        c.closePath();
        c.fill();

        c.restore();
      }
    };

    // ── Aliases for names used in enemies.js ─────────────────────────────────
    this.sprites.serpentHead = this.sprites.skySerpentHead;
    this.sprites.serpentBody = this.sprites.skySerpentBody;
    this.sprites.wyrmHead = this.sprites.iceWyrmHead;
    this.sprites.wyrmBody = this.sprites.iceWyrmBody;
    this.sprites.hydraBody = this.sprites.swampHydra;
    this.sprites.hydraBodyVulnerable = this.sprites.swampHydra; // reuse base sprite
    this.sprites.dkCaptain = this.sprites.darkKnightCaptain;
    this.sprites.dkCaptainShield = this.sprites.darkKnightCaptain; // reuse base sprite
    this.sprites.boneDragonRoar = this.sprites.boneDragon; // reuse base sprite
  }
}
