/**
 * Dragon's Realm - Physics Engine
 * AABB collision, tile-based movement, gravity, friction
 */

// ---- Constants ----
export const GRAVITY = 0.35;
export const TERMINAL_VELOCITY = 8;
export const TILE_SIZE = 24;

// ---- Tile types ----
export const TILES = {
  EMPTY:       0,
  GRASS:       1,
  DIRT:        2,
  STONE:       3,
  CRYSTAL:     4,
  PLATFORM:    5,
  LAVA:        6,
  POISON:      7,
  ICE:         8,
  CLOUD:       9,
  DARK_STONE: 10,
  BONE:       11,
  WOOD:       12,
  SNOW:       13,
  SWAMP_WATER:14,
};

// ---- AABB overlap test ----
export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

// ---- Tile query helpers ----

function getTile(level, col, row) {
  if (!level || !level.tiles) return 0;
  if (row < 0 || row >= level.tiles.length) return 0;
  if (col < 0 || col >= level.tiles[row].length) return 0;
  return level.tiles[row][col];
}

/**
 * Is the tile at (col, row) solid?
 * Solid = tile > 0 EXCEPT platform(5), lava(6), poison(7), swamp_water(14),
 * and cloud(9) when it has disappeared.
 */
export function isSolid(level, col, row) {
  const tile = getTile(level, col, row);
  if (tile <= 0) return false;

  // Non-solid tile types
  if (tile === TILES.PLATFORM) return false;
  if (tile === TILES.LAVA) return false;
  if (tile === TILES.POISON) return false;
  if (tile === TILES.SWAMP_WATER) return false;

  // Cloud: starts solid but becomes non-solid after being touched
  if (tile === TILES.CLOUD) {
    if (level.cloudState) {
      const key = `${col},${row}`;
      if (level.cloudState[key] && level.cloudState[key].disappeared) {
        return false;
      }
    }
    return true;
  }

  return true;
}

export function isPlatform(level, col, row) {
  return getTile(level, col, row) === TILES.PLATFORM;
}

export function isLava(levelOrTile, col, row) {
  if (arguments.length === 1) return levelOrTile === TILES.LAVA;
  return getTile(levelOrTile, col, row) === TILES.LAVA;
}

export function isPoison(levelOrTile, col, row) {
  if (arguments.length === 1) return levelOrTile === TILES.POISON;
  return getTile(levelOrTile, col, row) === TILES.POISON;
}

export function isIce(level, col, row) {
  return getTile(level, col, row) === TILES.ICE;
}

export function isSwampWater(level, col, row) {
  return getTile(level, col, row) === TILES.SWAMP_WATER;
}

// ---- Collision resolution helpers ----

function resolveX(entity, level) {
  const left   = Math.floor(entity.x / TILE_SIZE);
  const right  = Math.floor((entity.x + entity.w - 1) / TILE_SIZE);
  const top    = Math.floor(entity.y / TILE_SIZE);
  const bottom = Math.floor((entity.y + entity.h - 1) / TILE_SIZE);

  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      if (!isSolid(level, col, row)) continue;

      if (entity.vx > 0) {
        // Moving right - push left
        entity.x = col * TILE_SIZE - entity.w;
        entity.vx = 0;
      } else if (entity.vx < 0) {
        // Moving left - push right
        entity.x = (col + 1) * TILE_SIZE;
        entity.vx = 0;
      }
      return true;
    }
  }
  return false;
}

function resolveY(entity, level) {
  const left   = Math.floor(entity.x / TILE_SIZE);
  const right  = Math.floor((entity.x + entity.w - 1) / TILE_SIZE);
  const top    = Math.floor(entity.y / TILE_SIZE);
  const bottom = Math.floor((entity.y + entity.h - 1) / TILE_SIZE);

  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      const tile = getTile(level, col, row);

      // One-way platform support
      if (tile === TILES.PLATFORM) {
        // Only collide when falling onto the top of the platform
        if (entity.vy > 0 && !entity.dropThrough) {
          const platformTop = row * TILE_SIZE;
          const entityBottom = entity.y + entity.h;
          const previousBottom = entityBottom - entity.vy;

          if (previousBottom <= platformTop + 2) {
            entity.y = platformTop - entity.h;
            entity.vy = 0;
            entity.onGround = true;
            return true;
          }
        }
        continue;
      }

      // Cloud tile: solid on top like platform, but triggers disappear
      if (tile === TILES.CLOUD) {
        if (!isSolid(level, col, row)) continue;

        if (entity.vy >= 0) {
          const cloudTop = row * TILE_SIZE;
          const entityBottom = entity.y + entity.h;
          const previousBottom = entityBottom - entity.vy;

          if (previousBottom <= cloudTop + 2) {
            entity.y = cloudTop - entity.h;
            entity.vy = 0;
            entity.onGround = true;

            // Mark cloud as touched - game code handles disappear timer
            if (!level.cloudState) level.cloudState = {};
            const key = `${col},${row}`;
            if (!level.cloudState[key]) {
              level.cloudState[key] = { touched: true, timer: 0, disappeared: false };
            } else {
              level.cloudState[key].touched = true;
            }
            return true;
          }
        }
        continue;
      }

      if (!isSolid(level, col, row)) continue;

      if (entity.vy > 0) {
        // Falling - land on top
        entity.y = row * TILE_SIZE - entity.h;
        entity.vy = 0;
        entity.onGround = true;
      } else if (entity.vy < 0) {
        // Jumping - hit ceiling
        entity.y = (row + 1) * TILE_SIZE;
        entity.vy = 0;
      }
      return true;
    }
  }
  return false;
}

// ---- Main movement function ----

/**
 * Move an entity through the level with full tile collision.
 * Entity must have: x, y, w, h, vx, vy, onGround
 * Optional: dropThrough, dropThroughTimer
 */
export function moveEntity(entity, level) {
  // --- Determine environment ---
  const feetCol = Math.floor((entity.x + entity.w / 2) / TILE_SIZE);
  const feetRow = Math.floor((entity.y + entity.h + 1) / TILE_SIZE);
  const bodyCol = feetCol;
  const bodyRow = Math.floor((entity.y + entity.h / 2) / TILE_SIZE);

  const onIce = entity.onGround && isIce(level, feetCol, feetRow);
  const inSwamp = isSwampWater(level, bodyCol, bodyRow);

  // --- Apply gravity ---
  if (inSwamp) {
    entity.vy += 0.15; // Reduced gravity in swamp
  } else {
    entity.vy += GRAVITY;
  }

  // Terminal velocity
  if (entity.vy > TERMINAL_VELOCITY) {
    entity.vy = TERMINAL_VELOCITY;
  }

  // --- Apply friction ---
  if (entity.onGround) {
    if (onIce) {
      entity.vx *= 0.97; // Slippery ice friction
    }
    // Normal friction is handled by the entity's movement code
  }

  // Swamp drag
  if (inSwamp) {
    entity.vx *= 0.8;
    entity.vy *= 0.8;
  }

  // --- Drop-through timer ---
  if (entity.dropThroughTimer > 0) {
    entity.dropThroughTimer--;
    entity.dropThrough = true;
  } else {
    entity.dropThrough = false;
  }

  // --- Move X axis ---
  entity.onGround = false;
  entity.x += entity.vx;
  resolveX(entity, level);

  // --- Move Y axis ---
  entity.y += entity.vy;
  const hitY = resolveY(entity, level);

  // If we didn't hit anything below and vy >= 0, we are airborne
  if (!hitY) {
    entity.onGround = false;
  }

  // --- Clamp to level bounds (left/right) ---
  if (level.widthPx) {
    if (entity.x < 0) {
      entity.x = 0;
      entity.vx = 0;
    }
    if (entity.x + entity.w > level.widthPx) {
      entity.x = level.widthPx - entity.w;
      entity.vx = 0;
    }
  }

  // --- Return environment flags for game logic ---
  return {
    onIce,
    inSwamp,
    inLava: isLava(level, bodyCol, bodyRow),
    inPoison: isPoison(level, bodyCol, bodyRow),
  };
}
