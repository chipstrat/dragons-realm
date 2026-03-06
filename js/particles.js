// particles.js - Dragon's Realm ParticleSystem
// Manages abundant visual particles with glow effects, additive blending, and efficient lifecycle

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.emitters = [];
    this.maxParticles = 500;
    this._nextEmitterId = 0;
  }

  // ── Particle type defaults ────────────────────────────────────────────────
  static TYPES = {
    fire: {
      color: () => {
        const t = Math.random();
        return t < 0.5
          ? `rgba(255,${140 + Math.random() * 80},0,`
          : `rgba(255,${200 + Math.random() * 55},${Math.random() * 50},`;
      },
      size: () => 2 + Math.random() * 2,
      gravity: -0.02,
      life: () => 20 + Math.random() * 10,
      vx: () => (Math.random() - 0.5) * 0.8,
      vy: () => -(0.3 + Math.random() * 0.4),
      glow: true,
      shrink: true
    },
    ember: {
      color: () => {
        const r = 200 + Math.random() * 55;
        const g = 50 + Math.random() * 80;
        return `rgba(${r},${g},0,`;
      },
      size: () => 1 + Math.random() * 1.5,
      gravity: 0.05,
      life: () => 30 + Math.random() * 20,
      vx: () => (Math.random() - 0.5) * 1.5,
      vy: () => -(Math.random() * 1.2),
      glow: false,
      shrink: false
    },
    dust: {
      color: () => {
        const v = 120 + Math.random() * 40;
        return `rgba(${v},${v - 20},${v - 40},`;
      },
      size: () => 1.5 + Math.random() * 2,
      gravity: 0.02,
      life: () => 15 + Math.random() * 10,
      vx: () => (Math.random() - 0.5) * 1.2,
      vy: () => -(0.2 + Math.random() * 0.5),
      glow: false,
      shrink: true
    },
    sparkle: {
      color: () => {
        const gold = Math.random() > 0.5;
        return gold
          ? `rgba(255,${215 + Math.random() * 40},${60 + Math.random() * 80},`
          : `rgba(255,255,${220 + Math.random() * 35},`;
      },
      size: () => 1 + Math.random() * 1.5,
      gravity: 0,
      life: () => 10 + Math.random() * 10,
      vx: () => (Math.random() - 0.5) * 0.3,
      vy: () => (Math.random() - 0.5) * 0.3,
      glow: true,
      shrink: false,
      twinkle: true
    },
    magic: {
      color: 'rainbow',
      size: () => 2 + Math.random() * 2,
      gravity: -0.01,
      life: () => 25 + Math.random() * 15,
      vx: () => (Math.random() - 0.5) * 0.6,
      vy: () => -(0.1 + Math.random() * 0.3),
      glow: true,
      shrink: true
    },
    snow: {
      color: () => `rgba(${240 + Math.random() * 15},${240 + Math.random() * 15},255,`,
      size: () => 1 + Math.random() * 2,
      gravity: 0.01,
      life: () => 100 + Math.random() * 100,
      vx: () => (Math.random() - 0.5) * 0.3,
      vy: () => 0.1 + Math.random() * 0.2,
      glow: false,
      shrink: false,
      drift: true
    },
    bubble: {
      color: () => `rgba(${50 + Math.random() * 30},${180 + Math.random() * 75},${50 + Math.random() * 30},`,
      size: () => 1.5 + Math.random() * 2.5,
      gravity: -0.02,
      life: () => 20 + Math.random() * 20,
      vx: () => (Math.random() - 0.5) * 0.4,
      vy: () => -(0.3 + Math.random() * 0.3),
      glow: false,
      shrink: false,
      pop: true
    },
    ice: {
      color: () => {
        const b = 200 + Math.random() * 55;
        return `rgba(${160 + Math.random() * 50},${200 + Math.random() * 55},${b},`;
      },
      size: () => 1 + Math.random() * 2,
      gravity: 0.01,
      life: () => 15 + Math.random() * 10,
      vx: () => (Math.random() - 0.5) * 1.5,
      vy: () => (Math.random() - 0.5) * 1.5,
      glow: false,
      shrink: true,
      angular: true
    },
    shadow: {
      color: () => {
        const purple = Math.random() > 0.5;
        return purple
          ? `rgba(${80 + Math.random() * 40},20,${130 + Math.random() * 60},`
          : `rgba(${20 + Math.random() * 20},${10 + Math.random() * 15},${30 + Math.random() * 30},`;
      },
      size: () => 2 + Math.random() * 2,
      gravity: 0,
      life: () => 20 + Math.random() * 10,
      vx: () => (Math.random() - 0.5) * 0.5,
      vy: () => -(0.05 + Math.random() * 0.15),
      glow: false,
      shrink: true
    },
    firefly: {
      color: () => `rgba(${180 + Math.random() * 75},${230 + Math.random() * 25},${50 + Math.random() * 50},`,
      size: () => 1.5 + Math.random() * 1,
      gravity: 0,
      life: () => 200 + Math.random() * 100,
      vx: () => 0,
      vy: () => 0,
      glow: true,
      shrink: false,
      wander: true,
      twinkle: true
    },
    crystalGlow: {
      color: () => {
        const t = Math.random();
        return t < 0.5
          ? `rgba(${180 + Math.random() * 75},${200 + Math.random() * 55},255,`
          : `rgba(255,255,${230 + Math.random() * 25},`;
      },
      size: () => 2 + Math.random() * 2,
      gravity: 0,
      life: () => 100 + Math.random() * 100,
      vx: () => 0,
      vy: () => 0,
      glow: true,
      shrink: false,
      pulse: true
    }
  };

  // ── Spawn a burst of particles ────────────────────────────────────────────
  emit(type, x, y, count, config = {}) {
    const typeDef = ParticleSystem.TYPES[type];
    if (!typeDef) return;

    const available = this.maxParticles - this.particles.length;
    const spawnCount = Math.min(count, available);

    for (let i = 0; i < spawnCount; i++) {
      const life = config.life || typeDef.life();
      const size = config.size || typeDef.size();
      const spreadX = config.spreadX || 0;
      const spreadY = config.spreadY || 0;

      this.particles.push({
        x: x + (Math.random() - 0.5) * spreadX,
        y: y + (Math.random() - 0.5) * spreadY,
        vx: config.vx !== undefined ? config.vx : typeDef.vx(),
        vy: config.vy !== undefined ? config.vy : typeDef.vy(),
        life: life,
        maxLife: life,
        size: size,
        startSize: size,
        color: typeDef.color,
        alpha: config.alpha || 1,
        gravity: config.gravity !== undefined ? config.gravity : typeDef.gravity,
        type: type,
        // Flags from type definition
        glow: typeDef.glow,
        shrink: typeDef.shrink,
        twinkle: typeDef.twinkle || false,
        drift: typeDef.drift || false,
        pop: typeDef.pop || false,
        angular: typeDef.angular || false,
        wander: typeDef.wander || false,
        pulse: typeDef.pulse || false,
        // Wander state
        wanderAngle: Math.random() * Math.PI * 2,
        wanderPhase: Math.random() * Math.PI * 2,
        // Angular rotation for ice
        rotation: Math.random() * Math.PI * 2
      });
    }
  }

  // ── Add a persistent emitter ──────────────────────────────────────────────
  addEmitter(type, x, y, config = {}) {
    const id = this._nextEmitterId++;
    this.emitters.push({
      id,
      type,
      x,
      y,
      rate: config.rate || 1,        // particles per frame
      count: config.count || 1,       // particles per emission
      config: config,
      _accumulator: 0,
      active: true
    });
    return id;
  }

  // ── Remove a persistent emitter ───────────────────────────────────────────
  removeEmitter(id) {
    this.emitters = this.emitters.filter(e => e.id !== id);
  }

  // ── Update all particles and emitters ─────────────────────────────────────
  update() {
    // Update emitters
    for (const emitter of this.emitters) {
      if (!emitter.active) continue;
      emitter._accumulator += emitter.rate;
      while (emitter._accumulator >= 1) {
        emitter._accumulator -= 1;
        this.emit(emitter.type, emitter.x, emitter.y, emitter.count, emitter.config);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life--;

      // Remove dead particles
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      const lifeRatio = p.life / p.maxLife;

      // Apply gravity
      p.vy += p.gravity;

      // Wander (firefly sine wave movement)
      if (p.wander) {
        p.wanderPhase += 0.05;
        p.wanderAngle += (Math.random() - 0.5) * 0.3;
        p.vx = Math.cos(p.wanderAngle) * 0.3 + Math.sin(p.wanderPhase) * 0.2;
        p.vy = Math.sin(p.wanderAngle) * 0.3 + Math.cos(p.wanderPhase * 0.7) * 0.15;
      }

      // Horizontal drift (snow)
      if (p.drift) {
        p.vx += (Math.random() - 0.5) * 0.02;
        p.vx = Math.max(-0.3, Math.min(0.3, p.vx));
      }

      // Apply velocity
      p.x += p.vx;
      p.y += p.vy;

      // Shrink over lifetime
      if (p.shrink) {
        p.size = p.startSize * lifeRatio;
      }

      // Fade alpha
      p.alpha = Math.min(1, lifeRatio * 2);

      // Twinkle (alpha oscillation)
      if (p.twinkle) {
        p.alpha *= 0.5 + 0.5 * Math.sin((1 - lifeRatio) * Math.PI * 6);
      }

      // Pulse (size oscillation)
      if (p.pulse) {
        p.size = p.startSize * (0.7 + 0.3 * Math.sin((1 - lifeRatio) * Math.PI * 4));
        p.alpha = 0.5 + 0.5 * Math.sin((1 - lifeRatio) * Math.PI * 3);
      }

      // Angular rotation (ice crystals)
      if (p.angular) {
        p.rotation += 0.05;
      }

      // Pop effect at end of life (bubbles)
      if (p.pop && p.life <= 3) {
        p.size = p.startSize * 1.5;
        p.alpha = p.life / 3;
      }
    }
  }

  // ── Render all particles ──────────────────────────────────────────────────
  draw(ctx, camera) {
    if (this.particles.length === 0) return;

    const camX = camera ? camera.x : 0;
    const camY = camera ? camera.y : 0;

    ctx.save();

    // Separate glow and non-glow particles for batched rendering
    const glowParticles = [];
    const normalParticles = [];

    for (const p of this.particles) {
      if (p.glow) {
        glowParticles.push(p);
      } else {
        normalParticles.push(p);
      }
    }

    // Draw normal particles first
    for (const p of normalParticles) {
      this._drawParticle(ctx, p, camX, camY);
    }

    // Draw glow particles with additive blending
    if (glowParticles.length > 0) {
      ctx.globalCompositeOperation = 'lighter';
      for (const p of glowParticles) {
        this._drawParticle(ctx, p, camX, camY);
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.restore();
  }

  // ── Draw a single particle ────────────────────────────────────────────────
  _drawParticle(ctx, p, camX, camY) {
    const sx = p.x - camX;
    const sy = p.y - camY;

    // Skip if off screen (with generous margin for glow)
    if (sx < -20 || sx > 500 || sy < -20 || sy > 290) return;

    const alpha = Math.max(0, Math.min(1, p.alpha));
    if (alpha <= 0.01) return;

    ctx.globalAlpha = alpha;

    // Resolve color
    let colorBase;
    if (p.color === 'rainbow') {
      // Rainbow shifting color based on life ratio
      const hue = ((1 - p.life / p.maxLife) * 360) % 360;
      const rgb = this._hslToRgb(hue / 360, 0.8, 0.6);
      colorBase = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},`;
    } else if (typeof p.color === 'function') {
      colorBase = p.color();
    } else {
      colorBase = p.color;
    }

    const fillColor = `${colorBase}${alpha})`;

    // Set shadow for glow particles
    if (p.glow) {
      ctx.shadowColor = fillColor;
      ctx.shadowBlur = p.size * 2 + 2;
    } else {
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = fillColor;

    if (p.angular) {
      // Ice crystal - draw as small diamond
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(p.rotation);
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.6, 0);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (p.pop && p.life <= 3) {
      // Bubble pop - draw as ring
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Standard circle
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.3, p.size), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ── Quick burst of colored particles (used by game.js) ─────────────────────
  burst(x, y, count, color) {
    // Parse hex color to RGB
    let r = 255, g = 165, b = 0;
    if (color && color[0] === '#') {
      r = parseInt(color.slice(1, 3), 16) || 0;
      g = parseInt(color.slice(3, 5), 16) || 0;
      b = parseInt(color.slice(5, 7), 16) || 0;
    }
    const colorFn = () => `rgba(${r},${g},${b},`;

    for (let i = 0; i < count && this.particles.length < this.maxParticles; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 0.5 + Math.random() * 2;
      const life = 15 + Math.random() * 10;
      const size = 1.5 + Math.random() * 1.5;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.5,
        life, maxLife: life,
        size, startSize: size,
        color: colorFn,
        alpha: 1,
        gravity: 0.03,
        type: 'burst',
        glow: true,
        shrink: true,
        twinkle: false,
        drift: false,
        pop: false,
        angular: false,
        wander: false,
        pulse: false,
        wanderAngle: 0,
        wanderPhase: 0,
        rotation: 0
      });
    }
  }

  // ── Draw particles without camera offset (screen-space) ─────────────────────
  drawScreenSpace(ctx) {
    this.draw(ctx, null);
  }

  // ── Clear all particles and emitters ──────────────────────────────────────
  clear() {
    this.particles = [];
    this.emitters = [];
  }

  // ── HSL to RGB helper for rainbow particles ───────────────────────────────
  _hslToRgb(h, s, l) {
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p, q, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }
}
