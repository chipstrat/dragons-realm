/**
 * Dragon's Realm - Procedural Level Generator
 * Generates all 10 level JSON files.
 * Run: node js/levelgen.js  (from project root)
 */

import { writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const LEVELS_DIR = join(__dirname, '..', 'levels');

// ---- Tile IDs ----
const E  = 0;   // empty
const G  = 1;   // grass
const D  = 2;   // dirt
const S  = 3;   // stone
const CR = 4;   // crystal
const P  = 5;   // platform (one-way)
const LA = 6;   // lava
const PO = 7;   // poison
const IC = 8;   // ice
const CL = 9;   // cloud
const DS = 10;  // dark stone
const BO = 11;  // bone
const WO = 12;  // wood
const SN = 13;  // snow
const SW = 14;  // swamp water

const T = 24; // tile size in pixels

// ---- Helper Functions ----

function createGrid(w, h, fill = E) {
  const grid = [];
  for (let r = 0; r < h; r++) {
    grid.push(new Array(w).fill(fill));
  }
  return grid;
}

function fillRect(grid, x, y, w, h, tile) {
  for (let r = y; r < y + h; r++) {
    for (let c = x; c < x + w; c++) {
      if (r >= 0 && r < grid.length && c >= 0 && c < grid[0].length) {
        grid[r][c] = tile;
      }
    }
  }
}

function setTile(grid, c, r, tile) {
  if (r >= 0 && r < grid.length && c >= 0 && c < grid[0].length) {
    grid[r][c] = tile;
  }
}

function getTile(grid, c, r) {
  if (r >= 0 && r < grid.length && c >= 0 && c < grid[0].length) {
    return grid[r][c];
  }
  return E;
}

function px(col) { return col * T; }

function enemy(type, col, row, patrolRadius = 5) {
  return {
    type,
    x: px(col),
    y: px(row),
    patrolLeft: px(col - patrolRadius),
    patrolRight: px(col + patrolRadius)
  };
}

function item(type, col, row) {
  return { type, x: px(col), y: px(row) };
}

function checkpoint(col, row) {
  return { x: px(col), y: px(row) };
}

// Draw a tree: wood trunk topped with grass leaves
function drawTree(grid, col, groundRow, trunkHeight = 3, canopyWidth = 3) {
  // Trunk
  for (let i = 1; i <= trunkHeight; i++) {
    setTile(grid, col, groundRow - i, WO);
  }
  // Canopy (grass blocks forming a platform-like top)
  const topRow = groundRow - trunkHeight - 1;
  const halfW = Math.floor(canopyWidth / 2);
  for (let c = col - halfW; c <= col + halfW; c++) {
    setTile(grid, c, topRow, G);
  }
}

// ============================================================
// LEVEL 1: Enchanted Forest (160x15)
// ============================================================
function generateLevel1() {
  const W = 160, H = 15;
  const grid = createGrid(W, H);

  // Ground: grass top at row 13, dirt at row 14
  fillRect(grid, 0, 13, W, 1, G);
  fillRect(grid, 0, 14, W, 1, D);

  // Hills at cols 20, 50, 80, 110 (2-3 tiles high)
  // Hill at col 20: 3 tiles high, 8 wide
  fillRect(grid, 17, 12, 8, 1, G);
  fillRect(grid, 18, 11, 6, 1, G);
  fillRect(grid, 19, 10, 4, 1, G);
  fillRect(grid, 17, 13, 8, 1, D);

  // Hill at col 50: 2 tiles high, 6 wide
  fillRect(grid, 47, 12, 6, 1, G);
  fillRect(grid, 48, 11, 4, 1, G);
  fillRect(grid, 47, 13, 6, 1, D);

  // Hill at col 80: 3 tiles high, 8 wide
  fillRect(grid, 77, 12, 8, 1, G);
  fillRect(grid, 78, 11, 6, 1, G);
  fillRect(grid, 79, 10, 4, 1, G);
  fillRect(grid, 77, 13, 8, 1, D);

  // Hill at col 110: 2 tiles high, 6 wide
  fillRect(grid, 107, 12, 6, 1, G);
  fillRect(grid, 108, 11, 4, 1, G);
  fillRect(grid, 107, 13, 6, 1, D);

  // 3 small gaps (2-3 tiles wide) in the ground
  // Gap 1: cols 30-32 (3 wide)
  fillRect(grid, 30, 13, 3, 2, E);
  // Gap 2: cols 65-66 (2 wide)
  fillRect(grid, 65, 13, 2, 2, E);
  // Gap 3: cols 100-102 (3 wide)
  fillRect(grid, 100, 13, 3, 2, E);

  // One-way platforms bridging near gaps for easy navigation
  fillRect(grid, 29, 12, 5, 1, P);
  fillRect(grid, 64, 12, 4, 1, P);
  fillRect(grid, 99, 12, 5, 1, P);

  // Trees with wood trunks and grass canopy
  drawTree(grid, 10, 13, 3, 3);
  drawTree(grid, 35, 13, 3, 3);
  drawTree(grid, 58, 13, 4, 5);
  drawTree(grid, 90, 13, 3, 3);
  drawTree(grid, 125, 13, 4, 3);
  drawTree(grid, 145, 13, 3, 3);

  // Elevated platforms with gems
  fillRect(grid, 14, 9, 4, 1, P);
  fillRect(grid, 42, 8, 5, 1, P);
  fillRect(grid, 72, 9, 4, 1, P);
  fillRect(grid, 115, 8, 5, 1, P);
  fillRect(grid, 140, 9, 4, 1, P);

  // Enemies: 6 goblins on flat ground, 3 bats in sky
  const enemies = [
    enemy('goblin', 15, 12, 5),
    enemy('goblin', 38, 12, 4),
    enemy('goblin', 55, 12, 5),
    enemy('goblin', 75, 12, 5),
    enemy('goblin', 105, 12, 5),
    enemy('goblin', 135, 12, 5),
    enemy('bat', 25, 6, 6),
    enemy('bat', 60, 5, 7),
    enemy('bat', 95, 6, 6),
  ];

  // Items: 15 gems, 2 hearts, 1 speed boost
  const items = [
    // Gems on ground path
    item('gem', 8, 12),
    item('gem', 12, 12),
    item('gem', 28, 12),
    item('gem', 40, 12),
    item('gem', 53, 12),
    item('gem', 62, 12),
    item('gem', 70, 12),
    item('gem', 88, 12),
    item('gem', 98, 12),
    item('gem', 120, 12),
    // Gems on elevated platforms
    item('gem', 15, 8),
    item('gem', 43, 7),
    item('gem', 44, 7),
    item('gem', 73, 8),
    item('gem', 116, 7),
    // Hearts at harder sections
    item('heart', 45, 7),
    item('heart', 117, 7),
    // Speed boost
    item('speedBoost', 141, 8),
  ];

  const checkpoints = [
    checkpoint(40, 12),
    checkpoint(80, 12),
    checkpoint(120, 12),
  ];

  return {
    name: 'Enchanted Forest',
    bgType: 'forest',
    bgColors: ['#87CEEB', '#5BA3D9', '#3D8CC4', '#4ade80'],
    width: W,
    height: H,
    tiles: grid,
    playerStart: { x: px(3), y: px(11) },
    enemies,
    items,
    checkpoints,
    completeX: px(155),
  };
}

// ============================================================
// LEVEL 2: Crystal Caves (140x20)
// ============================================================
function generateLevel2() {
  const W = 140, H = 20;
  const grid = createGrid(W, H);

  // Stone ceiling at rows 0-2
  fillRect(grid, 0, 0, W, 3, S);
  // Stone floor at rows 18-19
  fillRect(grid, 0, 18, W, 2, S);

  // Cave walls on left and right edges
  fillRect(grid, 0, 0, 2, H, S);
  fillRect(grid, W - 2, 0, 2, H, S);

  // Stalactites hanging from ceiling at various positions
  const stalactitePositions = [10, 25, 40, 55, 70, 85, 100, 115, 130];
  for (const col of stalactitePositions) {
    const len = 2 + (col % 3); // 2-4 tiles long
    for (let r = 3; r < 3 + len; r++) {
      setTile(grid, col, r, S);
    }
  }

  // Crystal tiles scattered in walls for decoration and light
  const crystalPositions = [
    [5, 2], [15, 2], [30, 2], [45, 1], [60, 2], [75, 1],
    [90, 2], [105, 2], [120, 1], [135, 2],
    [8, 18], [22, 18], [38, 18], [55, 18], [72, 18],
    [88, 18], [104, 18], [118, 18], [132, 18],
    // Wall crystals
    [1, 8], [1, 14], [W - 2, 6], [W - 2, 12],
  ];
  for (const [c, r] of crystalPositions) {
    setTile(grid, c, r, CR);
  }

  // Multiple tiers of platforms creating paths
  // Tier 1: Lower platforms at row 15-16
  fillRect(grid, 5, 16, 8, 1, S);
  fillRect(grid, 18, 15, 10, 1, S);
  fillRect(grid, 32, 16, 8, 1, P);
  fillRect(grid, 45, 15, 10, 1, S);
  fillRect(grid, 60, 16, 8, 1, S);
  fillRect(grid, 73, 15, 8, 1, P);
  fillRect(grid, 85, 16, 6, 1, S);

  // Tier 2: Mid platforms at row 11-12
  fillRect(grid, 10, 12, 7, 1, P);
  fillRect(grid, 22, 11, 8, 1, S);
  fillRect(grid, 35, 12, 6, 1, P);
  fillRect(grid, 48, 11, 8, 1, S);
  fillRect(grid, 62, 12, 6, 1, P);
  fillRect(grid, 74, 11, 7, 1, S);
  fillRect(grid, 85, 12, 5, 1, P);

  // Tier 3: Upper platforms at row 7-8
  fillRect(grid, 8, 8, 6, 1, P);
  fillRect(grid, 20, 7, 7, 1, S);
  fillRect(grid, 33, 8, 5, 1, P);
  fillRect(grid, 50, 7, 6, 1, S);
  fillRect(grid, 65, 8, 5, 1, P);
  fillRect(grid, 78, 7, 6, 1, S);

  // Large cavern room for boss fight (cols 90-125)
  // Clear out ceiling in boss area
  fillRect(grid, 90, 3, 35, 1, E);
  // Boss arena floor
  fillRect(grid, 90, 17, 35, 1, S);
  // Boss arena walls
  fillRect(grid, 89, 3, 1, 15, S);
  fillRect(grid, 125, 3, 1, 15, S);
  // Entrance gap on left side (4 tiles tall)
  fillRect(grid, 89, 10, 1, 5, E);
  // Platforms inside boss arena
  fillRect(grid, 95, 14, 6, 1, P);
  fillRect(grid, 108, 14, 6, 1, P);
  fillRect(grid, 100, 10, 8, 1, P);
  // Crystal decorations in boss room
  setTile(grid, 92, 17, CR);
  setTile(grid, 98, 17, CR);
  setTile(grid, 108, 17, CR);
  setTile(grid, 118, 17, CR);
  setTile(grid, 122, 17, CR);

  // Enemies
  const enemies = [
    enemy('goblin', 10, 15, 4),
    enemy('goblin', 25, 14, 5),
    enemy('goblin', 50, 14, 5),
    enemy('goblin', 65, 15, 4),
    enemy('goblin', 78, 14, 4),
    enemy('goblin', 85, 15, 3),
    enemy('bat', 15, 6, 5),
    enemy('bat', 35, 5, 6),
    enemy('bat', 55, 6, 5),
    enemy('bat', 70, 5, 6),
    enemy('bat', 82, 6, 4),
    enemy('skeleton', 30, 15, 5),
    enemy('skeleton', 60, 15, 5),
  ];

  // Items
  const items = [
    // Gems on lower tier
    item('gem', 8, 15), item('gem', 22, 14), item('gem', 35, 15),
    item('gem', 48, 14), item('gem', 63, 15), item('gem', 76, 14),
    // Gems on mid tier
    item('gem', 12, 11), item('gem', 25, 10), item('gem', 37, 11),
    item('gem', 51, 10), item('gem', 64, 11), item('gem', 77, 10),
    // Gems on upper tier
    item('gem', 10, 7), item('gem', 23, 6), item('gem', 35, 7),
    item('gem', 53, 6), item('gem', 67, 7), item('gem', 81, 6),
    // Hidden gems behind crystals
    item('gem', 6, 17), item('gem', 39, 17),
    // Hearts
    item('heart', 52, 6),
    item('heart', 80, 10),
    // Shield
    item('shield', 26, 6),
  ];

  const checkpoints = [
    checkpoint(35, 15),
    checkpoint(70, 14),
    checkpoint(90, 16),
  ];

  return {
    name: 'Crystal Caves',
    bgType: 'cave',
    bgColors: ['#0a0a2a', '#1a1a3a', '#2a2a5a', '#60a5fa'],
    width: W,
    height: H,
    tiles: grid,
    playerStart: { x: px(4), y: px(16) },
    enemies,
    items,
    checkpoints,
    bossArea: {
      type: 'crystalGolem',
      name: 'CRYSTAL GOLEM',
      triggerX: px(95),
      bossX: px(108),
      bossY: px(14),
      left: px(90),
      right: px(125),
    },
  };
}

// ============================================================
// LEVEL 3: Misty Mountains (35x70) — VERTICAL
// ============================================================
function generateLevel3() {
  const W = 35, H = 70;
  const grid = createGrid(W, H);

  // Stone walls on left (cols 0-1) and right (cols 33-34)
  fillRect(grid, 0, 0, 2, H, S);
  fillRect(grid, W - 2, 0, 2, H, S);

  // Ground at rows 68-69
  fillRect(grid, 0, 68, W, 2, S);

  // Starting platform at bottom
  fillRect(grid, 3, 67, 10, 1, S);

  // Ascending platforms alternating left/right, every 4-5 rows
  // All one-way (P) for drop-through
  // Bottom section (rows 60-67): stone platforms
  fillRect(grid, 20, 63, 7, 1, P);   // right side
  fillRect(grid, 5, 58, 7, 1, P);    // left side
  fillRect(grid, 20, 53, 7, 1, P);   // right side
  fillRect(grid, 5, 48, 7, 1, P);    // left side
  fillRect(grid, 20, 43, 7, 1, P);   // right side
  fillRect(grid, 5, 38, 7, 1, P);    // left side

  // Stepping stones between main platforms
  fillRect(grid, 14, 65, 3, 1, P);
  fillRect(grid, 14, 60, 3, 1, P);
  fillRect(grid, 14, 55, 3, 1, P);
  fillRect(grid, 14, 50, 3, 1, P);
  fillRect(grid, 14, 45, 3, 1, P);
  fillRect(grid, 14, 40, 3, 1, P);

  // Dragon Gem platform at row 35 (clear, with headroom)
  fillRect(grid, 12, 35, 10, 1, S);

  // Mid section platforms (rows 25-34)
  fillRect(grid, 20, 33, 6, 1, P);
  fillRect(grid, 5, 28, 6, 1, P);
  fillRect(grid, 20, 23, 6, 1, P);
  fillRect(grid, 14, 30, 3, 1, P);
  fillRect(grid, 14, 25, 3, 1, P);

  // Cloud platforms at higher elevations (row 20 and above)
  fillRect(grid, 5, 20, 5, 1, CL);
  fillRect(grid, 22, 17, 5, 1, CL);
  fillRect(grid, 8, 14, 5, 1, CL);
  fillRect(grid, 20, 11, 5, 1, CL);
  fillRect(grid, 10, 8, 5, 1, CL);

  // Additional stepping stones with clouds
  fillRect(grid, 15, 18, 3, 1, CL);
  fillRect(grid, 15, 12, 3, 1, CL);

  // Top zone (rows 0-5): boss arena — wider open area
  // Clear walls for boss arena top
  fillRect(grid, 0, 0, W, 2, S);   // ceiling
  fillRect(grid, 0, 0, 2, 7, S);   // left wall
  fillRect(grid, W - 2, 0, 2, 7, S); // right wall
  // Boss arena floor
  fillRect(grid, 2, 6, W - 4, 1, S);
  // Entrance from below (gap in floor)
  fillRect(grid, 14, 6, 6, 1, E);
  // Platform at top for boss arena
  fillRect(grid, 8, 4, 6, 1, P);
  fillRect(grid, 20, 4, 6, 1, P);

  // Enemies
  const enemies = [
    enemy('bat', 15, 62, 5),
    enemy('bat', 10, 55, 5),
    enemy('bat', 22, 48, 5),
    enemy('bat', 8, 42, 5),
    enemy('bat', 20, 32, 5),
    enemy('bat', 12, 22, 5),
    enemy('bat', 18, 15, 5),
    enemy('bat', 10, 9, 5),
    enemy('goblin', 7, 57, 3),
    enemy('goblin', 22, 52, 3),
  ];

  // Items
  const items = [
    // Gems scattered on platforms ascending
    item('gem', 22, 62), item('gem', 7, 57), item('gem', 23, 52),
    item('gem', 7, 47), item('gem', 23, 42), item('gem', 7, 37),
    item('gem', 15, 64), item('gem', 15, 54), item('gem', 15, 44),
    item('gem', 22, 32), item('gem', 7, 27), item('gem', 22, 22),
    item('gem', 7, 19), item('gem', 24, 16), item('gem', 12, 7),
    // Dragon Gem (triggers growth to Young!)
    item('dragonGem', 16, 34),
    // Hearts
    item('heart', 8, 47),
    item('heart', 22, 22),
  ];

  const checkpoints = [
    checkpoint(7, 56),
    checkpoint(7, 37),
    checkpoint(22, 19),
    checkpoint(15, 5),
  ];

  return {
    name: 'Misty Mountains',
    bgType: 'mountain',
    bgColors: ['#6366f1', '#818cf8', '#a5b4fc', '#c4b5fd'],
    width: W,
    height: H,
    tiles: grid,
    playerStart: { x: px(5), y: px(66) },
    enemies,
    items,
    checkpoints,
    bossArea: {
      type: 'skySerpent',
      name: 'SKY SERPENT',
      triggerX: px(5),
      triggerY: px(7),
      bossX: px(17),
      bossY: px(3),
      left: px(2),
      right: px(W - 3),
      top: px(1),
      bottom: px(6),
    },
  };
}

// ============================================================
// LEVEL 4: Lava Forge (160x15)
// ============================================================
function generateLevel4() {
  const W = 160, H = 15;
  const grid = createGrid(W, H);

  // Stone ground at rows 13-14
  fillRect(grid, 0, 13, W, 2, S);

  // Lava pits (3-5 tiles wide) at various positions
  const lavaPits = [
    { col: 15, w: 4 }, { col: 28, w: 5 }, { col: 42, w: 3 },
    { col: 55, w: 4 }, { col: 68, w: 5 }, { col: 82, w: 3 },
    { col: 95, w: 4 }, { col: 108, w: 5 },
  ];
  for (const pit of lavaPits) {
    // Remove stone ground, replace with lava at bottom
    fillRect(grid, pit.col, 13, pit.w, 1, E);
    fillRect(grid, pit.col, 14, pit.w, 1, LA);
  }

  // Platforms over lava pits for crossing
  for (const pit of lavaPits) {
    fillRect(grid, pit.col, 11, pit.w, 1, P);
  }

  // Moving platform zones (represented by platform tiles at various heights)
  fillRect(grid, 20, 9, 4, 1, P);
  fillRect(grid, 38, 8, 5, 1, P);
  fillRect(grid, 60, 9, 4, 1, P);
  fillRect(grid, 78, 8, 5, 1, P);
  fillRect(grid, 98, 9, 4, 1, P);

  // Dark stone structures - forge buildings
  // Structure 1
  fillRect(grid, 22, 8, 3, 5, DS);
  fillRect(grid, 22, 7, 3, 1, DS);
  // Structure 2
  fillRect(grid, 48, 7, 4, 6, DS);
  fillRect(grid, 49, 6, 2, 1, DS);
  // Structure 3
  fillRect(grid, 72, 8, 3, 5, DS);
  fillRect(grid, 72, 7, 3, 1, DS);
  // Structure 4
  fillRect(grid, 100, 7, 4, 6, DS);
  fillRect(grid, 101, 6, 2, 1, DS);

  // Forge room for boss (cols 120-155)
  // Walls
  fillRect(grid, 119, 2, 1, 11, DS);
  fillRect(grid, 155, 2, 1, 11, DS);
  // Ceiling
  fillRect(grid, 119, 2, 37, 1, DS);
  // Entrance gap (4 tiles tall) on left
  fillRect(grid, 119, 8, 1, 5, E);
  // Floor already stone
  // Lava pools inside forge
  fillRect(grid, 125, 14, 3, 1, LA);
  fillRect(grid, 140, 14, 3, 1, LA);
  fillRect(grid, 150, 14, 3, 1, LA);
  // Platforms in boss arena
  fillRect(grid, 126, 10, 6, 1, P);
  fillRect(grid, 138, 8, 6, 1, P);
  fillRect(grid, 148, 10, 6, 1, P);
  fillRect(grid, 135, 12, 5, 1, P);

  // Enemies: 8 fire imps, 4 bats
  const enemies = [
    enemy('fireImp', 17, 12, 3),
    enemy('fireImp', 30, 12, 4),
    enemy('fireImp', 44, 12, 3),
    enemy('fireImp', 57, 12, 4),
    enemy('fireImp', 70, 12, 3),
    enemy('fireImp', 84, 12, 4),
    enemy('fireImp', 97, 12, 3),
    enemy('fireImp', 110, 12, 4),
    enemy('bat', 25, 5, 6),
    enemy('bat', 50, 4, 7),
    enemy('bat', 75, 5, 6),
    enemy('bat', 105, 4, 7),
  ];

  // Items: 18 gems, 2 hearts, 1 speed boost
  const items = [
    item('gem', 5, 12), item('gem', 12, 12), item('gem', 20, 12),
    item('gem', 32, 12), item('gem', 39, 7), item('gem', 46, 12),
    item('gem', 53, 12), item('gem', 61, 8), item('gem', 67, 12),
    item('gem', 74, 12), item('gem', 79, 7), item('gem', 86, 12),
    item('gem', 93, 12), item('gem', 99, 8), item('gem', 106, 12),
    item('gem', 112, 12), item('gem', 115, 12), item('gem', 118, 12),
    item('heart', 40, 7),
    item('heart', 80, 7),
    item('speedBoost', 100, 8),
  ];

  const checkpoints = [
    checkpoint(35, 12),
    checkpoint(70, 12),
    checkpoint(105, 12),
    checkpoint(120, 12),
  ];

  return {
    name: 'Lava Forge',
    bgType: 'volcano',
    bgColors: ['#450a0a', '#7f1d1d', '#991b1b', '#f97316'],
    width: W,
    height: H,
    tiles: grid,
    playerStart: { x: px(3), y: px(11) },
    enemies,
    items,
    checkpoints,
    bossArea: {
      type: 'forgeGuardian',
      name: 'FORGE GUARDIAN',
      triggerX: px(125),
      bossX: px(138),
      bossY: px(10),
      left: px(120),
      right: px(155),
    },
  };
}

// ============================================================
// LEVEL 5: Sky Islands (180x15)
// ============================================================
function generateLevel5() {
  const W = 180, H = 15;
  const grid = createGrid(W, H);

  // NO continuous ground — floating islands

  // Island definitions: [startCol, topRow, width, thickness]
  const islands = [
    // Starting island
    { col: 2, row: 12, w: 12 },
    // Island chain going right
    { col: 20, row: 11, w: 8 },
    { col: 34, row: 10, w: 10 },
    { col: 50, row: 12, w: 6 },
    { col: 62, row: 9, w: 8 },
    { col: 76, row: 11, w: 10 },
    { col: 92, row: 10, w: 7 },
    { col: 104, row: 12, w: 6 },
    { col: 115, row: 9, w: 9 },
    { col: 130, row: 11, w: 8 },
    { col: 143, row: 10, w: 10 },
    { col: 158, row: 12, w: 7 },
    // Final island
    { col: 170, row: 11, w: 8 },
  ];

  for (const isl of islands) {
    // Grass top
    fillRect(grid, isl.col, isl.row, isl.w, 1, G);
    // Dirt below (2 tiles deep)
    fillRect(grid, isl.col, isl.row + 1, isl.w, 2, D);
  }

  // Cloud platforms bridging islands (timed disappear)
  fillRect(grid, 15, 11, 3, 1, CL);
  fillRect(grid, 30, 10, 3, 1, CL);
  fillRect(grid, 46, 11, 3, 1, CL);
  fillRect(grid, 58, 10, 3, 1, CL);
  fillRect(grid, 72, 10, 3, 1, CL);
  fillRect(grid, 88, 10, 3, 1, CL);
  fillRect(grid, 100, 11, 3, 1, CL);
  fillRect(grid, 112, 10, 3, 1, CL);
  fillRect(grid, 127, 10, 3, 1, CL);
  fillRect(grid, 140, 10, 3, 1, CL);
  fillRect(grid, 155, 11, 3, 1, CL);
  fillRect(grid, 166, 11, 3, 1, CL);

  // One-way platforms for vertical navigation on some islands
  fillRect(grid, 36, 7, 4, 1, P);
  fillRect(grid, 64, 6, 4, 1, P);
  fillRect(grid, 117, 6, 4, 1, P);
  fillRect(grid, 145, 7, 4, 1, P);

  // Enemies: 5 goblins on islands, 6 bats in gaps
  const enemies = [
    enemy('goblin', 7, 11, 4),
    enemy('goblin', 38, 9, 4),
    enemy('goblin', 80, 10, 4),
    enemy('goblin', 120, 8, 4),
    enemy('goblin', 148, 9, 4),
    enemy('bat', 18, 5, 5),
    enemy('bat', 48, 4, 6),
    enemy('bat', 70, 3, 6),
    enemy('bat', 98, 4, 5),
    enemy('bat', 135, 5, 6),
    enemy('bat', 162, 4, 5),
  ];

  // Items: 25 gems, 3 hearts, 1 shield
  const items = [
    // Gems on islands
    item('gem', 5, 11), item('gem', 9, 11), item('gem', 23, 10),
    item('gem', 26, 10), item('gem', 37, 9), item('gem', 40, 9),
    item('gem', 52, 11), item('gem', 65, 8), item('gem', 67, 8),
    item('gem', 79, 10), item('gem', 82, 10), item('gem', 94, 9),
    item('gem', 107, 11), item('gem', 118, 8), item('gem', 121, 8),
    item('gem', 133, 10), item('gem', 136, 10), item('gem', 146, 9),
    item('gem', 150, 9), item('gem', 161, 11), item('gem', 173, 10),
    // Gems on elevated platforms
    item('gem', 37, 6), item('gem', 65, 5), item('gem', 118, 5),
    item('gem', 146, 6),
    // Hearts
    item('heart', 53, 11),
    item('heart', 95, 9),
    item('heart', 160, 11),
    // Shield
    item('shield', 108, 11),
  ];

  const checkpoints = [
    checkpoint(45, 11),
    checkpoint(90, 9),
    checkpoint(135, 10),
  ];

  return {
    name: 'Sky Islands',
    bgType: 'sky',
    bgColors: ['#38bdf8', '#7dd3fc', '#bae6fd', '#f0f9ff'],
    width: W,
    height: H,
    tiles: grid,
    playerStart: { x: px(4), y: px(10) },
    enemies,
    items,
    checkpoints,
    completeX: px(175),
  };
}

// ============================================================
// LEVEL 6: Frozen Peaks (150x15)
// ============================================================
function generateLevel6() {
  const W = 150, H = 15;
  const grid = createGrid(W, H);

  // Snow ground top layer at row 13, ice ground below at row 14
  fillRect(grid, 0, 13, W, 1, SN);
  fillRect(grid, 0, 14, W, 1, IC);

  // Ice formations - frozen hills
  // Hill 1 at col 20
  fillRect(grid, 17, 12, 8, 1, SN);
  fillRect(grid, 18, 11, 6, 1, IC);
  fillRect(grid, 19, 10, 4, 1, IC);
  // Hill 2 at col 55
  fillRect(grid, 52, 12, 6, 1, SN);
  fillRect(grid, 53, 11, 4, 1, IC);
  // Hill 3 at col 85
  fillRect(grid, 82, 12, 8, 1, SN);
  fillRect(grid, 83, 11, 6, 1, IC);
  fillRect(grid, 84, 10, 4, 1, IC);
  // Hill 4 at col 100
  fillRect(grid, 97, 12, 6, 1, SN);
  fillRect(grid, 98, 11, 4, 1, IC);

  // Frozen lakes: ice platforms over gaps (walkable but slippery)
  // Gap 1: cols 30-35
  fillRect(grid, 30, 13, 6, 2, E);
  fillRect(grid, 30, 13, 6, 1, IC); // ice surface over gap

  // Gap 2: cols 45-49
  fillRect(grid, 45, 13, 5, 2, E);
  fillRect(grid, 45, 13, 5, 1, IC);

  // Gap 3: cols 65-70
  fillRect(grid, 65, 13, 6, 2, E);
  fillRect(grid, 65, 13, 6, 1, IC);

  // Gap 4: cols 75-78
  fillRect(grid, 75, 13, 4, 2, E);
  fillRect(grid, 75, 13, 4, 1, IC);

  // Ice block formations
  fillRect(grid, 12, 10, 3, 3, IC);
  fillRect(grid, 40, 9, 3, 4, IC);
  fillRect(grid, 60, 10, 2, 3, IC);
  fillRect(grid, 92, 9, 3, 4, IC);

  // Ice cave section (cols 35-42): lower ceiling area
  fillRect(grid, 35, 5, 8, 2, IC);
  fillRect(grid, 35, 5, 1, 8, IC);
  fillRect(grid, 42, 5, 1, 8, IC);
  // Passage platforms inside cave
  fillRect(grid, 36, 10, 6, 1, P);

  // Elevated snow/ice platforms
  fillRect(grid, 8, 9, 4, 1, P);
  fillRect(grid, 25, 8, 5, 1, P);
  fillRect(grid, 50, 8, 4, 1, P);
  fillRect(grid, 70, 7, 5, 1, P);
  fillRect(grid, 105, 8, 4, 1, P);

  // Large ice cavern for boss (cols 110-145)
  fillRect(grid, 109, 2, 1, 11, IC);
  fillRect(grid, 145, 2, 1, 11, IC);
  fillRect(grid, 109, 2, 37, 2, IC);
  // Entrance gap on left (4 tiles tall)
  fillRect(grid, 109, 8, 1, 5, E);
  // Boss arena floor (already snow/ice)
  // Platforms inside boss arena
  fillRect(grid, 116, 10, 6, 1, P);
  fillRect(grid, 128, 8, 6, 1, P);
  fillRect(grid, 138, 10, 6, 1, P);
  fillRect(grid, 125, 12, 5, 1, P);
  // Ice decorations in boss room
  setTile(grid, 112, 13, IC);
  setTile(grid, 120, 13, IC);
  setTile(grid, 135, 13, IC);
  setTile(grid, 142, 13, IC);

  // Enemies: 6 ice wolves, 4 bats, 2 skeletons
  const enemies = [
    enemy('iceWolf', 10, 12, 4),
    enemy('iceWolf', 32, 12, 3),
    enemy('iceWolf', 48, 12, 4),
    enemy('iceWolf', 68, 12, 3),
    enemy('iceWolf', 88, 12, 4),
    enemy('iceWolf', 105, 12, 4),
    enemy('bat', 20, 5, 6),
    enemy('bat', 55, 4, 5),
    enemy('bat', 80, 5, 6),
    enemy('bat', 100, 4, 5),
    enemy('skeleton', 38, 9, 3),
    enemy('skeleton', 72, 12, 4),
  ];

  // Items: 20 gems, 2 hearts, 1 speed boost
  const items = [
    item('gem', 6, 12), item('gem', 10, 8), item('gem', 16, 12),
    item('gem', 22, 12), item('gem', 27, 7), item('gem', 33, 12),
    item('gem', 38, 9), item('gem', 44, 12), item('gem', 51, 7),
    item('gem', 57, 12), item('gem', 63, 12), item('gem', 71, 6),
    item('gem', 78, 12), item('gem', 85, 12), item('gem', 90, 12),
    item('gem', 96, 12), item('gem', 102, 12), item('gem', 106, 7),
    item('gem', 108, 12), item('gem', 115, 12),
    item('heart', 52, 7),
    item('heart', 72, 6),
    item('speedBoost', 107, 7),
  ];

  const checkpoints = [
    checkpoint(35, 12),
    checkpoint(70, 12),
    checkpoint(110, 12),
  ];

  return {
    name: 'Frozen Peaks',
    bgType: 'ice',
    bgColors: ['#e0f2fe', '#bae6fd', '#7dd3fc', '#93c5fd'],
    width: W,
    height: H,
    tiles: grid,
    playerStart: { x: px(3), y: px(11) },
    enemies,
    items,
    checkpoints,
    bossArea: {
      type: 'iceWyrm',
      name: 'ICE WYRM',
      triggerX: px(115),
      bossX: px(128),
      bossY: px(10),
      left: px(110),
      right: px(145),
    },
  };
}

// ============================================================
// LEVEL 7: Haunted Swamp (140x18)
// ============================================================
function generateLevel7() {
  const W = 140, H = 18;
  const grid = createGrid(W, H);

  // Dirt ground at rows 16-17
  fillRect(grid, 0, 16, W, 1, D);
  fillRect(grid, 0, 17, W, 1, D);

  // Swamp water pools (4-7 tiles wide)
  const swampPools = [
    { col: 12, w: 5 }, { col: 25, w: 7 }, { col: 42, w: 4 },
    { col: 55, w: 6 }, { col: 70, w: 5 }, { col: 85, w: 7 },
  ];
  for (const pool of swampPools) {
    fillRect(grid, pool.col, 16, pool.w, 1, SW);
    fillRect(grid, pool.col, 17, pool.w, 1, SW);
  }

  // Poison pits (3-5 tiles wide) — damages on contact
  const poisonPits = [
    { col: 20, w: 3 }, { col: 37, w: 4 }, { col: 50, w: 3 },
    { col: 65, w: 5 }, { col: 80, w: 3 }, { col: 93, w: 4 },
  ];
  for (const pit of poisonPits) {
    fillRect(grid, pit.col, 16, pit.w, 1, E);
    fillRect(grid, pit.col, 17, pit.w, 1, PO);
  }

  // Dead tree structures from wood — some climbable
  // Tree 1 (climbable)
  drawTree(grid, 8, 16, 4, 5);
  // Tree 2 (decorative wide)
  for (let r = 12; r < 16; r++) setTile(grid, 18, r, WO);
  for (let r = 13; r < 16; r++) setTile(grid, 19, r, WO);
  setTile(grid, 17, 11, G);
  setTile(grid, 18, 11, G);
  setTile(grid, 19, 11, G);
  setTile(grid, 20, 11, G);
  // Tree 3 (climbable)
  drawTree(grid, 33, 16, 5, 3);
  // Tree 4
  drawTree(grid, 48, 16, 4, 5);
  // Tree 5 (climbable)
  drawTree(grid, 62, 16, 5, 3);
  // Tree 6
  drawTree(grid, 78, 16, 4, 5);
  // Tree 7
  drawTree(grid, 92, 16, 3, 3);

  // Platforms for navigation over dangerous areas
  fillRect(grid, 21, 14, 4, 1, P);
  fillRect(grid, 38, 13, 5, 1, P);
  fillRect(grid, 51, 14, 4, 1, P);
  fillRect(grid, 66, 13, 5, 1, P);
  fillRect(grid, 81, 14, 4, 1, P);
  fillRect(grid, 94, 13, 5, 1, P);

  // Elevated platforms
  fillRect(grid, 15, 10, 5, 1, P);
  fillRect(grid, 30, 9, 5, 1, P);
  fillRect(grid, 45, 10, 5, 1, P);
  fillRect(grid, 58, 9, 5, 1, P);
  fillRect(grid, 75, 10, 5, 1, P);

  // Dragon Heart platform at col 60 (clear, with headroom)
  fillRect(grid, 58, 9, 5, 1, P); // already placed above

  // Boss arena (cols 100-135)
  fillRect(grid, 99, 3, 1, 13, D);
  fillRect(grid, 135, 3, 1, 13, D);
  fillRect(grid, 99, 3, 37, 1, D);
  // Entrance gap on left (4 tiles tall)
  fillRect(grid, 99, 10, 1, 5, E);
  // Boss arena platforms
  fillRect(grid, 106, 13, 6, 1, P);
  fillRect(grid, 118, 11, 6, 1, P);
  fillRect(grid, 128, 13, 6, 1, P);
  fillRect(grid, 115, 15, 5, 1, P);
  // Poison pools in boss arena
  fillRect(grid, 105, 17, 4, 1, PO);
  fillRect(grid, 120, 17, 4, 1, PO);
  fillRect(grid, 130, 17, 4, 1, PO);

  // Enemies: 5 ghosts, 4 bats, 3 goblins
  const enemies = [
    enemy('ghost', 15, 8, 5),
    enemy('ghost', 35, 7, 5),
    enemy('ghost', 55, 8, 5),
    enemy('ghost', 75, 7, 5),
    enemy('ghost', 90, 8, 5),
    enemy('bat', 22, 5, 6),
    enemy('bat', 45, 4, 5),
    enemy('bat', 68, 5, 6),
    enemy('bat', 88, 4, 5),
    enemy('goblin', 10, 15, 4),
    enemy('goblin', 40, 15, 4),
    enemy('goblin', 72, 15, 4),
  ];

  // Items
  const items = [
    item('gem', 5, 15), item('gem', 10, 15), item('gem', 16, 9),
    item('gem', 24, 15), item('gem', 31, 8), item('gem', 36, 15),
    item('gem', 43, 15), item('gem', 47, 9), item('gem', 53, 15),
    item('gem', 59, 8), item('gem', 64, 15), item('gem', 69, 15),
    item('gem', 77, 9), item('gem', 82, 15), item('gem', 87, 15),
    item('gem', 91, 15), item('gem', 95, 12), item('gem', 98, 15),
    item('gem', 108, 15), item('gem', 125, 15),
    // Dragon Heart
    item('dragonHeart', 60, 8),
    // Hearts
    item('heart', 32, 8),
    item('heart', 78, 9),
    // Shield
    item('shield', 46, 9),
  ];

  const checkpoints = [
    checkpoint(35, 15),
    checkpoint(60, 15),
    checkpoint(85, 15),
    checkpoint(100, 15),
  ];

  return {
    name: 'Haunted Swamp',
    bgType: 'swamp',
    bgColors: ['#052e16', '#064e3b', '#065f46', '#047857'],
    width: W,
    height: H,
    tiles: grid,
    playerStart: { x: px(3), y: px(14) },
    enemies,
    items,
    checkpoints,
    bossArea: {
      type: 'swampHydra',
      name: 'SWAMP HYDRA',
      triggerX: px(105),
      bossX: px(118),
      bossY: px(12),
      left: px(100),
      right: px(135),
    },
  };
}

// ============================================================
// LEVEL 8: Dragon Graveyard (160x20)
// ============================================================
function generateLevel8() {
  const W = 160, H = 20;
  const grid = createGrid(W, H);

  // Bone ground at rows 18-19 (crumbles after 60 frames!)
  fillRect(grid, 0, 18, W, 2, BO);

  // Stone ruins as permanent platforms interspersed
  fillRect(grid, 0, 18, 5, 2, S);   // starting safe zone
  fillRect(grid, 15, 18, 6, 2, S);
  fillRect(grid, 30, 18, 5, 2, S);
  fillRect(grid, 48, 18, 6, 2, S);
  fillRect(grid, 65, 18, 5, 2, S);
  fillRect(grid, 82, 18, 6, 2, S);
  fillRect(grid, 98, 18, 5, 2, S);
  fillRect(grid, 115, 18, 6, 2, S);

  // Large skull structures made of bone tiles (decorative)
  // Skull 1 at col 10
  fillRect(grid, 8, 12, 6, 3, BO);
  fillRect(grid, 9, 11, 4, 1, BO);
  fillRect(grid, 10, 10, 2, 1, BO);
  // Eye sockets (empty)
  setTile(grid, 9, 12, E);
  setTile(grid, 12, 12, E);

  // Skull 2 at col 45
  fillRect(grid, 43, 12, 6, 3, BO);
  fillRect(grid, 44, 11, 4, 1, BO);
  fillRect(grid, 45, 10, 2, 1, BO);
  setTile(grid, 44, 12, E);
  setTile(grid, 47, 12, E);

  // Skull 3 at col 80
  fillRect(grid, 78, 12, 6, 3, BO);
  fillRect(grid, 79, 11, 4, 1, BO);
  fillRect(grid, 80, 10, 2, 1, BO);
  setTile(grid, 79, 12, E);
  setTile(grid, 82, 12, E);

  // Tiered platforms - bone (crumbling) and stone (permanent)
  // Lower tier
  fillRect(grid, 5, 16, 6, 1, BO);
  fillRect(grid, 18, 15, 5, 1, S);
  fillRect(grid, 28, 16, 6, 1, BO);
  fillRect(grid, 38, 15, 5, 1, S);
  fillRect(grid, 52, 16, 6, 1, BO);
  fillRect(grid, 62, 15, 5, 1, S);
  fillRect(grid, 72, 16, 6, 1, BO);
  fillRect(grid, 85, 15, 5, 1, S);
  fillRect(grid, 95, 16, 6, 1, BO);
  fillRect(grid, 105, 15, 5, 1, S);

  // Mid tier
  fillRect(grid, 10, 12, 5, 1, P);
  fillRect(grid, 22, 11, 5, 1, S);
  fillRect(grid, 35, 12, 5, 1, BO);
  fillRect(grid, 50, 11, 5, 1, S);
  fillRect(grid, 60, 12, 5, 1, BO);
  fillRect(grid, 73, 11, 5, 1, S);
  fillRect(grid, 88, 12, 5, 1, BO);
  fillRect(grid, 100, 11, 5, 1, S);

  // Upper tier
  fillRect(grid, 15, 8, 4, 1, P);
  fillRect(grid, 28, 7, 5, 1, S);
  fillRect(grid, 42, 8, 4, 1, BO);
  fillRect(grid, 55, 7, 5, 1, S);
  fillRect(grid, 68, 8, 4, 1, BO);
  fillRect(grid, 80, 7, 5, 1, S);
  fillRect(grid, 95, 8, 4, 1, BO);
  fillRect(grid, 108, 7, 5, 1, S);

  // Vertical sections with bone bridges
  fillRect(grid, 113, 10, 3, 1, BO);
  fillRect(grid, 113, 14, 3, 1, BO);

  // Boss arena (cols 120-155)
  fillRect(grid, 119, 2, 1, 16, S);
  fillRect(grid, 155, 2, 1, 16, S);
  fillRect(grid, 119, 2, 37, 2, S);
  // Entrance gap on left (4 tiles tall)
  fillRect(grid, 119, 12, 1, 5, E);
  // Boss arena floor - mix of stone and bone
  fillRect(grid, 120, 18, 35, 2, S);
  fillRect(grid, 125, 18, 5, 1, BO);
  fillRect(grid, 140, 18, 5, 1, BO);
  // Platforms in boss arena
  fillRect(grid, 126, 14, 6, 1, P);
  fillRect(grid, 138, 12, 6, 1, P);
  fillRect(grid, 148, 14, 6, 1, P);
  fillRect(grid, 133, 16, 5, 1, S);
  fillRect(grid, 130, 9, 8, 1, P);
  // Decorative bones
  setTile(grid, 122, 17, BO);
  setTile(grid, 130, 17, BO);
  setTile(grid, 145, 17, BO);
  setTile(grid, 152, 17, BO);

  // Enemies: 5 skeletons, 4 ghosts, 3 bats
  const enemies = [
    enemy('skeleton', 12, 17, 5),
    enemy('skeleton', 35, 17, 5),
    enemy('skeleton', 58, 17, 5),
    enemy('skeleton', 85, 17, 5),
    enemy('skeleton', 105, 17, 5),
    enemy('ghost', 20, 8, 5),
    enemy('ghost', 45, 7, 5),
    enemy('ghost', 70, 8, 5),
    enemy('ghost', 95, 7, 5),
    enemy('bat', 25, 4, 6),
    enemy('bat', 55, 3, 7),
    enemy('bat', 90, 4, 6),
  ];

  // Items: 20 gems, 3 hearts
  const items = [
    item('gem', 7, 15), item('gem', 15, 7), item('gem', 20, 14),
    item('gem', 25, 10), item('gem', 30, 6), item('gem', 36, 11),
    item('gem', 42, 7), item('gem', 50, 15), item('gem', 55, 6),
    item('gem', 60, 11), item('gem', 65, 14), item('gem', 70, 7),
    item('gem', 76, 15), item('gem', 82, 6), item('gem', 88, 11),
    item('gem', 95, 7), item('gem', 102, 14), item('gem', 108, 6),
    item('gem', 114, 13), item('gem', 117, 17),
    item('heart', 29, 6),
    item('heart', 56, 6),
    item('heart', 81, 6),
  ];

  const checkpoints = [
    checkpoint(35, 17),
    checkpoint(70, 17),
    checkpoint(100, 17),
    checkpoint(120, 17),
  ];

  return {
    name: 'Dragon Graveyard',
    bgType: 'graveyard',
    bgColors: ['#1e1b4b', '#312e81', '#3730a3', '#6366f1'],
    width: W,
    height: H,
    tiles: grid,
    playerStart: { x: px(2), y: px(16) },
    enemies,
    items,
    checkpoints,
    bossArea: {
      type: 'boneDragon',
      name: 'BONE DRAGON',
      triggerX: px(125),
      bossX: px(138),
      bossY: px(14),
      left: px(120),
      right: px(155),
    },
  };
}

// ============================================================
// LEVEL 9: Dark Fortress (200x25)
// ============================================================
function generateLevel9() {
  const W = 200, H = 25;
  const grid = createGrid(W, H);

  // Dark stone walls and floors
  // Main floor at rows 23-24
  fillRect(grid, 0, 23, W, 2, DS);
  // Ceiling at rows 0-1
  fillRect(grid, 0, 0, W, 2, DS);
  // Left wall
  fillRect(grid, 0, 0, 2, H, DS);
  // Right wall
  fillRect(grid, W - 2, 0, 2, H, DS);

  // === Multi-floor structure ===

  // Floor 1 (ground): rows 23-24 (main floor, already placed)
  // Floor 2: row 17 (second floor)
  fillRect(grid, 2, 17, 50, 1, DS);
  fillRect(grid, 55, 17, 50, 1, DS);
  fillRect(grid, 108, 17, 50, 1, DS);
  // Floor 3: row 11 (third floor)
  fillRect(grid, 2, 11, 45, 1, DS);
  fillRect(grid, 50, 11, 45, 1, DS);
  fillRect(grid, 100, 11, 55, 1, DS);
  // Floor 4: row 5 (top floor, partial)
  fillRect(grid, 10, 5, 40, 1, DS);
  fillRect(grid, 55, 5, 40, 1, DS);
  fillRect(grid, 100, 5, 50, 1, DS);

  // Vertical shafts with one-way platforms connecting floors
  // Shaft 1: cols 50-53 (connecting floor 1 to floor 2)
  fillRect(grid, 50, 17, 4, 1, E); // gap in floor 2
  fillRect(grid, 50, 19, 4, 1, P);
  fillRect(grid, 50, 21, 4, 1, P);

  // Shaft 2: cols 47-50 (connecting floor 2 to floor 3)
  fillRect(grid, 47, 11, 4, 1, E); // gap in floor 3
  fillRect(grid, 47, 13, 4, 1, P);
  fillRect(grid, 47, 15, 4, 1, P);

  // Shaft 3: cols 105-108 (connecting floor 1 to floor 2)
  fillRect(grid, 105, 17, 4, 1, E);
  fillRect(grid, 105, 19, 4, 1, P);
  fillRect(grid, 105, 21, 4, 1, P);

  // Shaft 4: cols 97-100 (connecting floor 2 to floor 3)
  fillRect(grid, 97, 11, 4, 1, E);
  fillRect(grid, 97, 13, 4, 1, P);
  fillRect(grid, 97, 15, 4, 1, P);

  // Shaft 5: cols 52-55 (connecting floor 3 to floor 4)
  fillRect(grid, 52, 5, 4, 1, E);
  fillRect(grid, 52, 7, 4, 1, P);
  fillRect(grid, 52, 9, 4, 1, P);

  // Shaft 6: cols 98-101 (connecting floor 3 to top)
  fillRect(grid, 98, 5, 4, 1, E);
  fillRect(grid, 98, 7, 4, 1, P);
  fillRect(grid, 98, 9, 4, 1, P);

  // Lava trap strips on floor/ceiling in trap sections
  // Floor lava traps
  fillRect(grid, 15, 23, 5, 1, LA);
  fillRect(grid, 30, 23, 4, 1, LA);
  fillRect(grid, 60, 23, 5, 1, LA);
  fillRect(grid, 80, 23, 4, 1, LA);
  fillRect(grid, 120, 23, 5, 1, LA);
  fillRect(grid, 140, 23, 4, 1, LA);
  // Ceiling lava drips (decorative hazard on floor 2)
  fillRect(grid, 20, 12, 3, 1, LA);
  fillRect(grid, 65, 12, 3, 1, LA);
  fillRect(grid, 115, 12, 3, 1, LA);
  // Floor 3 lava
  fillRect(grid, 25, 11, 3, 1, LA);
  fillRect(grid, 70, 11, 3, 1, LA);

  // Narrow corridors (3 tiles wide) with enemies
  // Corridor 1: cols 8-10 on floor 2
  fillRect(grid, 8, 12, 1, 5, DS);
  fillRect(grid, 12, 12, 1, 5, DS);
  // Corridor 2: cols 60-62 on floor 2
  fillRect(grid, 60, 12, 1, 5, DS);
  fillRect(grid, 64, 12, 1, 5, DS);
  // Corridor 3: cols 115-117 on floor 2
  fillRect(grid, 115, 12, 1, 5, DS);
  fillRect(grid, 119, 12, 1, 5, DS);

  // Additional platforms for navigation
  fillRect(grid, 10, 20, 5, 1, P);
  fillRect(grid, 25, 20, 5, 1, P);
  fillRect(grid, 42, 20, 5, 1, P);
  fillRect(grid, 70, 20, 5, 1, P);
  fillRect(grid, 90, 20, 5, 1, P);
  fillRect(grid, 130, 20, 5, 1, P);

  // Large throne room for boss (cols 160-195)
  // Thick walls
  fillRect(grid, 159, 2, 1, 21, DS);
  fillRect(grid, 195, 2, 1, 21, DS);
  fillRect(grid, 159, 2, 37, 1, DS);
  // Entrance gap (4 tiles tall) on left
  fillRect(grid, 159, 16, 1, 5, E);
  // Throne room floor
  fillRect(grid, 160, 23, 35, 2, DS);
  // Throne platforms
  fillRect(grid, 166, 19, 6, 1, P);
  fillRect(grid, 178, 17, 6, 1, P);
  fillRect(grid, 188, 19, 6, 1, P);
  fillRect(grid, 175, 21, 5, 1, P);
  fillRect(grid, 172, 13, 10, 1, P);
  fillRect(grid, 165, 10, 6, 1, P);
  fillRect(grid, 185, 10, 6, 1, P);
  // Lava moats in throne room
  fillRect(grid, 163, 23, 3, 1, LA);
  fillRect(grid, 180, 23, 3, 1, LA);
  fillRect(grid, 192, 23, 2, 1, LA);

  // Enemies: 6 dark knights, 4 skeletons, 3 bats
  const enemies = [
    enemy('darkKnight', 15, 22, 5),
    enemy('darkKnight', 40, 22, 5),
    enemy('darkKnight', 75, 22, 5),
    enemy('darkKnight', 110, 22, 5),
    enemy('darkKnight', 135, 22, 5),
    enemy('darkKnight', 155, 22, 4),
    enemy('skeleton', 10, 16, 4),
    enemy('skeleton', 62, 16, 3),
    enemy('skeleton', 90, 16, 4),
    enemy('skeleton', 125, 16, 4),
    enemy('bat', 30, 8, 6),
    enemy('bat', 80, 7, 7),
    enemy('bat', 130, 8, 6),
  ];

  // Items: 25 gems, 3 hearts, 1 shield, 1 speed boost
  const items = [
    // Floor 1 gems
    item('gem', 8, 22), item('gem', 20, 22), item('gem', 35, 22),
    item('gem', 55, 22), item('gem', 70, 22), item('gem', 95, 22),
    item('gem', 115, 22), item('gem', 135, 22), item('gem', 150, 22),
    // Floor 2 gems
    item('gem', 10, 16), item('gem', 30, 16), item('gem', 62, 16),
    item('gem', 80, 16), item('gem', 117, 16), item('gem', 140, 16),
    // Floor 3 gems
    item('gem', 15, 10), item('gem', 40, 10), item('gem', 65, 10),
    item('gem', 85, 10), item('gem', 110, 10), item('gem', 135, 10),
    // Floor 4 gems
    item('gem', 25, 4), item('gem', 70, 4), item('gem', 120, 4),
    item('gem', 145, 4),
    // Hearts
    item('heart', 48, 16),
    item('heart', 100, 10),
    item('heart', 155, 22),
    // Shield
    item('shield', 50, 10),
    // Speed boost
    item('speedBoost', 75, 4),
  ];

  const checkpoints = [
    checkpoint(40, 22),
    checkpoint(80, 22),
    checkpoint(120, 22),
    checkpoint(160, 22),
  ];

  return {
    name: 'Dark Fortress',
    bgType: 'fortress',
    bgColors: ['#0c0a09', '#1c1917', '#292524', '#44403c'],
    width: W,
    height: H,
    tiles: grid,
    playerStart: { x: px(4), y: px(21) },
    enemies,
    items,
    checkpoints,
    bossArea: {
      type: 'darkKnightCaptain',
      name: 'DARK KNIGHT CAPTAIN',
      triggerX: px(165),
      bossX: px(178),
      bossY: px(18),
      left: px(160),
      right: px(195),
    },
  };
}

// ============================================================
// LEVEL 10: Shadow Dragon's Lair (180x20)
// ============================================================
function generateLevel10() {
  const W = 180, H = 20;
  const grid = createGrid(W, H);

  // Dark stone base floor at rows 18-19
  fillRect(grid, 0, 18, W, 2, DS);

  // Ceiling at rows 0-1
  fillRect(grid, 0, 0, W, 2, DS);

  // Left and right walls
  fillRect(grid, 0, 0, 2, H, DS);
  fillRect(grid, W - 2, 0, 2, H, DS);

  // Void gaps in the floor (empty = death)
  const voidGaps = [
    { col: 15, w: 6 }, { col: 30, w: 5 }, { col: 45, w: 7 },
    { col: 60, w: 5 }, { col: 75, w: 6 }, { col: 90, w: 5 },
    { col: 105, w: 7 }, { col: 120, w: 5 },
  ];
  for (const gap of voidGaps) {
    fillRect(grid, gap.col, 18, gap.w, 2, E);
  }

  // Floating platform sections over void
  fillRect(grid, 16, 15, 4, 1, P);
  fillRect(grid, 31, 14, 3, 1, P);
  fillRect(grid, 47, 15, 5, 1, P);
  fillRect(grid, 61, 14, 3, 1, P);
  fillRect(grid, 77, 15, 4, 1, P);
  fillRect(grid, 91, 14, 3, 1, P);
  fillRect(grid, 107, 15, 5, 1, P);
  fillRect(grid, 121, 14, 3, 1, P);

  // Lava rivers
  fillRect(grid, 22, 18, 4, 1, LA);
  fillRect(grid, 22, 19, 4, 1, LA);
  fillRect(grid, 55, 18, 3, 1, LA);
  fillRect(grid, 55, 19, 3, 1, LA);
  fillRect(grid, 85, 18, 4, 1, LA);
  fillRect(grid, 85, 19, 4, 1, LA);
  fillRect(grid, 115, 18, 3, 1, LA);
  fillRect(grid, 115, 19, 3, 1, LA);

  // Poison pools
  fillRect(grid, 38, 18, 3, 1, PO);
  fillRect(grid, 38, 19, 3, 1, PO);
  fillRect(grid, 70, 18, 3, 1, PO);
  fillRect(grid, 70, 19, 3, 1, PO);
  fillRect(grid, 100, 18, 3, 1, PO);
  fillRect(grid, 100, 19, 3, 1, PO);

  // Elevated dark stone structures
  // Pillar 1
  fillRect(grid, 10, 8, 2, 10, DS);
  // Pillar 2
  fillRect(grid, 25, 6, 2, 12, DS);
  // Pillar 3
  fillRect(grid, 42, 8, 2, 10, DS);
  // Pillar 4
  fillRect(grid, 58, 6, 2, 12, DS);
  // Pillar 5
  fillRect(grid, 73, 8, 2, 10, DS);
  // Pillar 6
  fillRect(grid, 88, 6, 2, 12, DS);
  // Pillar 7
  fillRect(grid, 103, 8, 2, 10, DS);
  // Pillar 8
  fillRect(grid, 118, 6, 2, 12, DS);

  // Platforming gauntlet: ascending platforms toward boss
  fillRect(grid, 5, 15, 5, 1, DS);
  fillRect(grid, 14, 12, 5, 1, P);
  fillRect(grid, 24, 10, 5, 1, P);
  fillRect(grid, 35, 12, 5, 1, DS);
  fillRect(grid, 44, 10, 5, 1, P);
  fillRect(grid, 54, 8, 5, 1, P);
  fillRect(grid, 64, 10, 5, 1, DS);
  fillRect(grid, 74, 12, 5, 1, P);
  fillRect(grid, 84, 10, 5, 1, P);
  fillRect(grid, 94, 8, 5, 1, P);
  fillRect(grid, 104, 10, 5, 1, DS);
  fillRect(grid, 114, 12, 5, 1, P);
  fillRect(grid, 124, 10, 5, 1, DS);

  // === Boss arena (cols 130-175, rows 2-19) ===
  // 45 cols x 18 rows, open for flight combat
  // Walls
  fillRect(grid, 129, 2, 1, 16, DS);
  fillRect(grid, 175, 2, 1, 16, DS);
  // Ceiling reinforcement
  fillRect(grid, 129, 2, 47, 1, DS);
  // Entrance gap on left (5 tiles tall for larger dragon form)
  fillRect(grid, 129, 12, 1, 6, E);
  // Boss arena floor
  fillRect(grid, 130, 18, 45, 2, DS);

  // Arena platforms (for combat maneuverability)
  fillRect(grid, 136, 15, 6, 1, P);
  fillRect(grid, 150, 13, 6, 1, P);
  fillRect(grid, 164, 15, 6, 1, P);
  fillRect(grid, 142, 10, 6, 1, P);
  fillRect(grid, 158, 10, 6, 1, P);
  fillRect(grid, 148, 7, 8, 1, P);
  fillRect(grid, 135, 12, 5, 1, DS);
  fillRect(grid, 166, 12, 5, 1, DS);

  // Lava accents in boss arena
  fillRect(grid, 133, 18, 3, 1, LA);
  fillRect(grid, 150, 18, 3, 1, LA);
  fillRect(grid, 168, 18, 3, 1, LA);

  // Enemies: 6 dark knights, 4 ghosts, 2 skeletons
  const enemies = [
    enemy('darkKnight', 12, 17, 4),
    enemy('darkKnight', 28, 17, 5),
    enemy('darkKnight', 48, 17, 4),
    enemy('darkKnight', 68, 17, 5),
    enemy('darkKnight', 95, 17, 4),
    enemy('darkKnight', 118, 17, 5),
    enemy('ghost', 20, 8, 5),
    enemy('ghost', 50, 6, 6),
    enemy('ghost', 80, 8, 5),
    enemy('ghost', 110, 6, 6),
    enemy('skeleton', 40, 17, 5),
    enemy('skeleton', 100, 17, 5),
  ];

  // Items: 20 gems, 4 hearts, 2 shields
  const items = [
    item('gem', 6, 14), item('gem', 15, 11), item('gem', 25, 9),
    item('gem', 36, 11), item('gem', 45, 9), item('gem', 55, 7),
    item('gem', 65, 9), item('gem', 75, 11), item('gem', 85, 9),
    item('gem', 95, 7), item('gem', 105, 9), item('gem', 115, 11),
    item('gem', 125, 9), item('gem', 8, 17), item('gem', 35, 17),
    item('gem', 55, 17), item('gem', 75, 17), item('gem', 95, 17),
    item('gem', 112, 17), item('gem', 126, 17),
    item('heart', 26, 9),
    item('heart', 56, 7),
    item('heart', 86, 9),
    item('heart', 116, 11),
    item('shield', 46, 9),
    item('shield', 96, 7),
  ];

  const checkpoints = [
    checkpoint(30, 17),
    checkpoint(65, 17),
    checkpoint(100, 17),
    checkpoint(130, 17),
  ];

  return {
    name: "Shadow Dragon's Lair",
    bgType: 'shadow',
    bgColors: ['#0a0010', '#1a0030', '#2a0050', '#dc2626'],
    width: W,
    height: H,
    tiles: grid,
    playerStart: { x: px(4), y: px(16) },
    enemies,
    items,
    checkpoints,
    bossArea: {
      type: 'shadowDragon',
      name: 'SHADOW DRAGON',
      triggerX: px(135),
      bossX: px(152),
      bossY: px(10),
      left: px(130),
      right: px(175),
      isFinalBoss: true,
    },
  };
}

// ============================================================
// Main: Generate and write all levels
// ============================================================

const generators = [
  generateLevel1,
  generateLevel2,
  generateLevel3,
  generateLevel4,
  generateLevel5,
  generateLevel6,
  generateLevel7,
  generateLevel8,
  generateLevel9,
  generateLevel10,
];

// Ensure levels directory exists
mkdirSync(LEVELS_DIR, { recursive: true });

console.log('Dragon\'s Realm - Level Generator');
console.log('================================');

for (let i = 0; i < generators.length; i++) {
  const levelData = generators[i]();
  const filename = `level${i + 1}.json`;
  const filepath = join(LEVELS_DIR, filename);
  writeFileSync(filepath, JSON.stringify(levelData, null, 2));
  console.log(`  [${i + 1}/10] ${levelData.name} (${levelData.width}x${levelData.height}) -> ${filename}`);
}

console.log('================================');
console.log('All 10 levels generated successfully!');
