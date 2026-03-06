/**
 * Dragon's Realm - Camera System
 * Smooth-following camera with parallax and screen shake
 */

export class Camera {
  constructor(viewWidth = 480, viewHeight = 270) {
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;

    this.x = 0;
    this.y = 0;
    this.targetX = 0;
    this.targetY = 0;

    // Smooth follow
    this.lerpSpeed = 0.08;

    // Screen shake
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeMagnitude = 0;
    this.shakeDuration = 0;
    this.shakeTimer = 0;
  }

  /**
   * Set the camera to follow a target entity.
   * Applies smooth lerp with look-ahead based on target.vx.
   * Clamps to level bounds so the camera never shows outside the level.
   *
   * @param {Object} target - Entity with x, y, w, h, vx properties
   * @param {number} levelWidth - Total level width in pixels
   * @param {number} levelHeight - Total level height in pixels
   */
  follow(target, levelOrWidth, levelHeight) {
    const lw = typeof levelOrWidth === 'number' ? levelOrWidth : (levelOrWidth && levelOrWidth.widthPx ? levelOrWidth.widthPx : 9999);
    const lh = typeof levelOrWidth === 'number' ? (levelHeight || 9999) : (levelOrWidth && levelOrWidth.heightPx ? levelOrWidth.heightPx : 9999);

    // Center on target
    const centerX = target.x + (target.w || 0) / 2;
    const centerY = target.y + (target.h || 0) / 2;

    // Look-ahead: shift camera in the direction the target is moving
    const lookAhead = (target.vx || 0) * 12;

    this.targetX = centerX - this.viewWidth / 2 + lookAhead;
    this.targetY = centerY - this.viewHeight / 2;

    // Smooth lerp toward target
    this.x += (this.targetX - this.x) * this.lerpSpeed;
    this.y += (this.targetY - this.y) * this.lerpSpeed;

    // Clamp to level bounds
    this.x = Math.max(0, Math.min(this.x, lw - this.viewWidth));
    this.y = Math.max(0, Math.min(this.y, lh - this.viewHeight));
  }

  /**
   * Trigger a screen shake effect.
   * @param {number} magnitude - Max pixel offset (default 5)
   * @param {number} duration - Duration in frames (default 12)
   */
  shake(magnitude = 5, duration = 12) {
    this.shakeMagnitude = magnitude;
    this.shakeDuration = duration;
    this.shakeTimer = duration;
  }

  /**
   * Update shake state. Call once per frame.
   */
  update() {
    if (this.shakeTimer > 0) {
      const progress = this.shakeTimer / this.shakeDuration;
      const mag = this.shakeMagnitude * progress; // Decay over time
      this.shakeX = (Math.random() * 2 - 1) * mag;
      this.shakeY = (Math.random() * 2 - 1) * mag;
      this.shakeTimer--;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  /**
   * Apply camera transform to a canvas context.
   * Call before rendering the scene.
   * @param {CanvasRenderingContext2D} ctx
   */
  apply(ctx) {
    ctx.save();
    ctx.translate(
      -Math.round(this.x + this.shakeX),
      -Math.round(this.y + this.shakeY)
    );
  }

  /**
   * Restore canvas context after rendering.
   * @param {CanvasRenderingContext2D} ctx
   */
  restore(ctx) {
    ctx.restore();
  }

  /**
   * Frustum culling check. Returns true if the given rect
   * is visible within the camera viewport (with margin).
   *
   * @param {number} x - World x
   * @param {number} y - World y
   * @param {number} w - Width
   * @param {number} h - Height
   * @returns {boolean}
   */
  isVisible(x, y, w, h) {
    const margin = 48;
    return (
      x + w > this.x - margin &&
      x < this.x + this.viewWidth + margin &&
      y + h > this.y - margin &&
      y < this.y + this.viewHeight + margin
    );
  }

  /**
   * Get parallax offset for a background layer.
   * Each layer moves at a different rate relative to the camera,
   * creating depth.
   *
   * @param {number} layer - Layer index (0 = farthest back)
   * @param {number} totalLayers - Total number of parallax layers
   * @returns {{ x: number, y: number }} Pixel offset for this layer
   */
  getParallaxOffset(layer, totalLayers) {
    const rate = (layer / totalLayers) * 0.3;
    return {
      x: -Math.round(this.x * rate),
      y: -Math.round(this.y * rate),
    };
  }
}
