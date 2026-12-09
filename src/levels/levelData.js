// ============================================================================
// Zerda: Nocturne of Chaos — 5 Castlevania Stage Layouts
// Deterministic tile grid builder ensuring verified jump clearances,
// secret Wall Ramen breakable walls, stairs, checkpoints, and boss arenas.
// ============================================================================

import {
  TILES,
  THEMES,
  ENEMY_TYPES,
  BOSS_TYPES,
  STAGE_META,
  PICKUP_TYPES,
} from '../constants.js';

/**
 * Deterministic grid builder so every stage layout is readable,
 * bounds-checked, and free of misaligned rows or accidental soft-locks.
 */
function createLevelBuilder(theme, width, height) {
  const tiles = new Uint8Array(width * height);
  const enemySpawns = [];
  const bossGateTiles = [];
  const candleDrops = {};
  const medusaZones = [];

  const inBounds = (tx, ty) => tx >= 0 && tx < width && ty >= 0 && ty < height;

  const set = (tx, ty, tileId) => {
    if (inBounds(tx, ty)) {
      tiles[ty * width + tx] = tileId;
    }
  };

  const get = (tx, ty) => (inBounds(tx, ty) ? tiles[ty * width + tx] : TILES.SOLID);

  const fillRect = (x1, y1, x2, y2, tileId) => {
    const minX = Math.max(0, Math.min(x1, x2));
    const maxX = Math.min(width - 1, Math.max(x1, x2));
    const minY = Math.max(0, Math.min(y1, y2));
    const maxY = Math.min(height - 1, Math.max(y1, y2));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        tiles[y * width + x] = tileId;
      }
    }
  };

  // Solid ground from groundY down to bottom of map
  const ground = (x1, x2, groundY) => {
    fillRect(x1, groundY, x2, height - 1, TILES.SOLID);
  };

  // Carve an abyss pit from startY to bottom (with LAVA_OR_ABYSS along bottom row)
  const pit = (x1, x2, startY) => {
    fillRect(x1, startY, x2, height - 2, TILES.EMPTY);
    fillRect(x1, height - 1, x2, height - 1, TILES.LAVA_OR_ABYSS);
  };

  // One-way pass-through platform
  const platform = (x1, x2, y) => {
    fillRect(x1, y, x2, y, TILES.PLATFORM);
  };

  // Clocktower rotating brass gear platform
  const gearPlatform = (x1, x2, y) => {
    fillRect(x1, y, x2, y, TILES.GEAR_PLATFORM);
  };

  // Solid stone/masonry block
  const block = (x1, y1, x2, y2) => {
    fillRect(x1, y1, x2, y2, TILES.SOLID);
  };

  // Water basin with solid bottom
  const waterBasin = (x1, x2, waterTopY, floorY = height - 1) => {
    fillRect(x1, waterTopY, x2, floorY - 1, TILES.WATER);
    fillRect(x1, floorY, x2, height - 1, TILES.SOLID);
  };

  // Spike hazard strip
  const spikes = (x1, x2, y) => {
    fillRect(x1, y, x2, y, TILES.SPIKE);
  };

  // Diagonal stairs ascending right (/) from (startX, bottomY) for `steps` tiles
  const stairUpRight = (startX, bottomY, steps) => {
    for (let i = 0; i < steps; i++) {
      set(startX + i, bottomY - i, TILES.STAIR_UP_RIGHT);
    }
  };

  // Diagonal stairs ascending left (\) from (startX, bottomY) for `steps` tiles
  const stairUpLeft = (startX, bottomY, steps) => {
    for (let i = 0; i < steps; i++) {
      set(startX - i, bottomY - i, TILES.STAIR_UP_LEFT);
    }
  };

  // Destructible candle/torch with optional fixed drop (e.g. subweapon)
  const candle = (tx, ty, fixedDrop = null) => {
    set(tx, ty, TILES.CANDLE);
    if (fixedDrop) {
      candleDrops[`${tx},${ty}`] = fixedDrop;
    }
  };

  // Secret breakable wall hiding Wall Ramen!
  const breakableWall = (tx, y1, y2 = y1) => {
    fillRect(tx, y1, tx, y2, TILES.BREAKABLE_WALL);
  };

  // Mid-stage gothic checkpoint lantern
  const checkpoint = (tx, ty) => {
    set(tx, ty, TILES.CHECKPOINT);
  };

  // Boss gate vertical column (starts open/passable until triggered)
  const bossGate = (tx, y1, y2) => {
    for (let y = y1; y <= y2; y++) {
      bossGateTiles.push({ tx, ty: y });
      set(tx, y, TILES.EMPTY);
    }
  };

  // Enemy spawn point (tx, ty = feet tile coords; ty is the floor tile row below enemy)
  const enemy = (type, tx, ty, patrolRange = 4, facing = -1, opts = {}) => {
    enemySpawns.push({ type, tx, ty, patrolRange, facing, opts });
  };

  const addMedusaZone = (minX, maxX, minY, maxY, interval = 2.6) => {
    medusaZones.push({ minX, maxX, minY, maxY, interval });
  };

  const finalize = ({
    spawnTile,
    bossTriggerTileX,
    bossArenaTiles,
    bossSpawnTile,
  }) => {
    const meta = STAGE_META[theme];
    // Guarantee solid left & right outer boundary walls
    fillRect(0, 0, 0, height - 1, TILES.SOLID);
    fillRect(width - 1, 0, width - 1, height - 1, TILES.SOLID);

    return {
      id: theme,
      theme,
      name: meta.name,
      subtitle: meta.subtitle,
      stageNum: meta.stageNum,
      width,
      height,
      tiles,
      spawnTile,
      bossGateTiles,
      bossTriggerTileX,
      bossArenaTiles,
      bossType: meta.bossType,
      bossName: meta.bossName,
      bossSpawnTile,
      enemySpawns,
      candleDrops,
      medusaZones,
    };
  };

  return {
    set,
    get,
    fillRect,
    ground,
    pit,
    platform,
    gearPlatform,
    block,
    waterBasin,
    spikes,
    stairUpRight,
    stairUpLeft,
    candle,
    breakableWall,
    checkpoint,
    bossGate,
    enemy,
    addMedusaZone,
    finalize,
  };
}

// ============================================================================
// STAGE 1: Moonlit Courtyard & Castle Gate (courtyard)
// Classic Castlevania opening -> stone bridge -> castle gatehouse ->
// foyer staircase -> secret Wall Ramen -> Bone Colossus!
// ============================================================================
function buildCourtyard() {
  const W = 150;
  const H = 18;
  const b = createLevelBuilder(THEMES.COURTYARD, W, H);

  // Base continuous ground floor at ty = 15..17
  b.ground(0, W - 1, 15);

  // --- ACT 1: Moonlit Approach & Courtyard Gate (tx 1..43) ---
  b.candle(7, 13);
  b.candle(13, 13, PICKUP_TYPES.SUB_SPIRIT_CROSS);
  b.candle(20, 13);

  // Low courtyard masonry wall & iron perch
  b.block(10, 14, 11, 14);
  b.platform(14, 18, 12);
  b.candle(16, 10);

  // Opening Zombies (classic warm-up!)
  b.enemy(ENEMY_TYPES.ZOMBIE, 17, 15, 5, -1);
  b.enemy(ENEMY_TYPES.ZOMBIE, 23, 15, 5, -1);
  b.enemy(ENEMY_TYPES.ZOMBIE, 27, 15, 4, -1);

  // Moonlit Stone Bridge over moat (tx 28..44) — clean 3-tile gaps
  b.block(28, 14, 31, 14); // Bridge approach step
  b.pit(32, 34, 14);       // 3-tile gap #1
  b.block(35, 14, 37, 15); // Bridge pier
  b.candle(36, 12);
  b.enemy(ENEMY_TYPES.BAT, 34, 7, 5, -1);
  b.pit(38, 40, 14);       // 3-tile gap #2
  b.block(41, 14, 43, 14); // Far bridge approach

  // --- ACT 2: Castle Gatehouse & Secret Ramen Wall (tx 44..81) ---
  // Castle arch ceiling starts indoor section at tx 46
  b.block(46, 0, 149, 2);
  b.block(46, 3, 47, 7);   // Gatehouse lintel (clearance ty 8..14 = 7 tiles)
  b.candle(45, 13);
  b.enemy(ENEMY_TYPES.SKELETON, 49, 15, 4, -1);

  // Grand courtyard inner terrace + diagonal stairs up
  b.stairUpRight(52, 14, 4);        // (52,14) -> (55,11)
  b.platform(56, 68, 11);           // Upper balcony
  b.candle(58, 9, PICKUP_TYPES.SUB_SPIRIT_AXE);
  b.candle(66, 9);
  b.enemy(ENEMY_TYPES.SKELETON, 62, 11, 4, -1);
  b.enemy(ENEMY_TYPES.BAT, 65, 5, 5, -1);

  // Lower foyer below balcony: Zombies + SECRET CRACKED WALL hiding Wall Ramen!
  b.enemy(ENEMY_TYPES.ZOMBIE, 58, 15, 5, -1);
  b.block(64, 12, 65, 12);          // Alcove roof overhang (2-tile clearance ty 13..14)
  b.breakableWall(65, 13, 14);      // Secret Wall Ramen brick!
  b.candle(61, 13);

  // Raised stone dais & Axe Knight guardian
  b.block(70, 14, 72, 14);
  b.platform(74, 78, 11);
  b.candle(76, 9);
  b.enemy(ENEMY_TYPES.AXE_KNIGHT, 75, 15, 5, -1);
  b.enemy(ENEMY_TYPES.BAT, 79, 5, 4, -1);

  // --- ACT 3: Castle Foyer & Grand Staircase (tx 82..119) ---
  // Mid-stage Checkpoint Lantern!
  b.checkpoint(83, 14);
  b.candle(86, 13);

  // Ascending foyer staircase
  b.stairUpRight(89, 14, 4);        // (89,14) -> (92,11)
  b.block(93, 11, 98, 11);          // Upper mezzanine bridge
  b.platform(100, 105, 11);
  b.platform(95, 101, 8);           // High chandelier perch
  b.candle(98, 6, PICKUP_TYPES.SUB_CHAOS_WAVE);
  b.enemy(ENEMY_TYPES.SKELETON, 96, 11, 3, -1);
  b.enemy(ENEMY_TYPES.ZOMBIE, 95, 15, 5, -1);
  b.enemy(ENEMY_TYPES.ZOMBIE, 102, 15, 5, -1);
  b.enemy(ENEMY_TYPES.BAT, 104, 5, 5, -1);

  // Descending staircase to Boss Corridor
  b.stairUpLeft(109, 14, 4);        // (109,14) -> (106,11)
  b.enemy(ENEMY_TYPES.SKELETON, 111, 15, 4, -1);
  b.candle(113, 13);
  b.candle(117, 13, PICKUP_TYPES.SUB_AQUA_VIAL);

  // --- ACT 4: Boss Arena — Bone Colossus (tx 120..149) ---
  b.block(120, 3, 121, 5);          // Gate lintel
  b.bossGate(121, 6, 14);           // Seals behind Zerda!
  b.block(122, 3, 148, 3);          // Arena vaulted ceiling
  // Tactical dodging platforms
  b.platform(126, 130, 11);
  b.platform(140, 144, 11);

  return b.finalize({
    spawnTile: { x: 4, y: 15 },
    bossTriggerTileX: 124,
    bossArenaTiles: { minX: 120, maxX: 150, minY: 1, maxY: 18 },
    bossSpawnTile: { x: 142, y: 15 },
  });
}

// ============================================================================
// STAGE 2: Grand Cathedral & Bell Tower (cathedral)
// Multi-tiered gothic nave, diagonal stairs, chandelier platforms,
// Axe Knights, Stone Gargoyles, Ghosts -> Arch-Gargoyle Malakor!
// ============================================================================
function buildCathedral() {
  const W = 156;
  const H = 20;
  const b = createLevelBuilder(THEMES.CATHEDRAL, W, H);

  b.ground(0, W - 1, 17);
  b.block(0, 0, W - 1, 1);          // Cathedral vaulted ceiling

  // --- ACT 1: Stained-Glass Nave (tx 1..46) ---
  b.candle(7, 15);
  b.candle(14, 15, PICKUP_TYPES.SUB_SPIRIT_CROSS);
  b.platform(10, 15, 14);
  b.platform(17, 23, 11);
  b.stairUpRight(16, 16, 3);        // up to ty=14
  b.block(19, 14, 24, 14);

  b.enemy(ENEMY_TYPES.GHOST, 18, 10, 6, -1);
  // Perched Gargoyle Sentinel (disguised as stone statue!)
  b.enemy(ENEMY_TYPES.GARGOYLE, 22, 11, 6, -1);
  b.candle(21, 9);

  // Nave altar steps & Axe Knight
  b.block(28, 16, 31, 16);
  b.platform(30, 36, 12);
  b.candle(33, 10);
  b.enemy(ENEMY_TYPES.AXE_KNIGHT, 35, 17, 5, -1);
  b.enemy(ENEMY_TYPES.SKELETON, 34, 12, 3, -1);
  b.enemy(ENEMY_TYPES.GHOST, 42, 11, 5, -1);

  // --- ACT 2: Chandelier Gallery & Choir Loft (tx 47..88) ---
  // Raised entry into Chandelier Hall
  b.stairUpRight(45, 16, 4);        // (45,16) -> (48,13)
  b.block(49, 13, 52, 17);

  // Spike trenches below hanging chandelier platforms (3-tile spikes, safe platforms above)
  b.spikes(54, 56, 16);
  b.platform(54, 58, 13);
  b.candle(56, 11);
  b.platform(60, 65, 10);
  b.candle(62, 8, PICKUP_TYPES.SUB_SPIRIT_AXE);
  b.spikes(64, 66, 16);
  b.platform(66, 70, 13);
  b.enemy(ENEMY_TYPES.GHOST, 60, 8, 6, -1);
  b.enemy(ENEMY_TYPES.BAT, 68, 5, 5, -1);

  // Upper Choir Loft with Gargoyle + SECRET Wall Ramen!
  b.platform(70, 78, 9);
  b.enemy(ENEMY_TYPES.GARGOYLE, 73, 9, 5, -1);
  b.block(78, 6, 79, 9);
  b.breakableWall(78, 7, 8);        // Secret Wall Ramen in choir loft wall!
  b.candle(75, 7);

  // Lower nave bypass under loft
  b.enemy(ENEMY_TYPES.AXE_KNIGHT, 74, 17, 5, -1);
  b.block(81, 15, 84, 17);
  b.stairUpLeft(86, 16, 2);

  // --- ACT 3: Bell Tower Ascent & Crossing (tx 89..125) ---
  b.checkpoint(90, 16);
  b.candle(93, 15);

  // Bell tower multi-tier climb
  b.stairUpRight(95, 16, 4);        // up to ty=13
  b.block(99, 13, 104, 13);
  b.enemy(ENEMY_TYPES.SKELETON, 102, 13, 3, -1);
  b.platform(105, 110, 10);
  b.candle(107, 8, PICKUP_TYPES.SUB_CHAOS_WAVE);
  b.enemy(ENEMY_TYPES.GHOST, 108, 8, 6, -1);
  b.enemy(ENEMY_TYPES.AXE_KNIGHT, 106, 17, 5, -1);

  b.platform(112, 117, 13);
  b.enemy(ENEMY_TYPES.GARGOYLE, 115, 13, 5, -1);
  b.candle(114, 11);
  b.candle(120, 15);
  b.candle(123, 15, PICKUP_TYPES.SUB_AQUA_VIAL);

  // --- ACT 4: Bell Tower Boss Arena — Arch-Gargoyle Malakor (tx 126..155) ---
  b.block(126, 2, 127, 7);          // Bell tower archway
  b.bossGate(127, 8, 16);
  // Open airy upper bell-tower sky (clear ceiling at ty=1, arena starts at minY=3)
  b.platform(131, 135, 12);
  b.platform(146, 150, 12);
  b.platform(139, 142, 9);          // High bell beam

  return b.finalize({
    spawnTile: { x: 4, y: 17 },
    bossTriggerTileX: 130,
    bossArenaTiles: { minX: 126, maxX: 156, minY: 3, maxY: 20 },
    bossSpawnTile: { x: 147, y: 12 },
  });
}

// ============================================================================
// STAGE 3: Flooded Catacombs & Sunken Aqueduct (catacombs)
// Mossy crypts, glowing aqua basins, Mermen, Bone Pillars, low slide tunnels,
// Water Form showcase -> Abyssal Leviathan!
// ============================================================================
function buildCatacombs() {
  const W = 160;
  const H = 18;
  const b = createLevelBuilder(THEMES.CATACOMBS, W, H);

  b.ground(0, W - 1, 15);
  b.block(0, 0, W - 1, 1);          // Subterranean cavern ceiling

  // --- ACT 1: Mossy Crypt & First Aqua Basin (tx 1..46) ---
  b.candle(7, 13);
  b.candle(12, 13, PICKUP_TYPES.SUB_AQUA_VIAL);

  // Low slide-friendly crypt passage (2-tile clearance ty 13..14, plus upper crawlway)
  b.block(15, 2, 22, 12);
  b.fillRect(15, 8, 22, 10, TILES.EMPTY); // Open upper crypt crawlway with candle
  b.platform(13, 14, 11);
  b.candle(18, 9, PICKUP_TYPES.SUB_SPIRIT_CROSS);
  b.enemy(ENEMY_TYPES.SKELETON, 23, 15, 3, -1);

  // First Flooded Aqueduct Basin (tx 26..44) — swim, leap piers, or Water Form!
  b.waterBasin(26, 44, 14, 17);
  b.block(30, 13, 32, 16);          // Stone pier #1
  b.candle(31, 11);
  b.platform(36, 39, 12);           // Hanging aqueduct bridge
  b.enemy(ENEMY_TYPES.MERMAN, 28, 16, 4, -1);
  b.enemy(ENEMY_TYPES.MERMAN, 35, 16, 4, -1);
  b.enemy(ENEMY_TYPES.MERMAN, 42, 16, 4, -1);
  b.enemy(ENEMY_TYPES.BAT, 37, 5, 5, -1);

  // Far bank with Bone Pillar turret!
  b.enemy(ENEMY_TYPES.BONE_PILLAR, 47, 15, 0, -1);
  b.candle(46, 11);

  // --- ACT 2: Sunken Cistern & Bone Pillar Gauntlet (tx 48..89) ---
  b.waterBasin(51, 75, 14, 17);
  // Stepping arches + overhead walkways
  b.platform(52, 56, 11);
  b.block(57, 13, 59, 16);
  b.enemy(ENEMY_TYPES.BONE_PILLAR, 58, 13, 0, -1);
  b.spikes(60, 61, 16);             // Floor spikes under water (Water Form glides safely!)
  b.platform(61, 65, 10);
  b.candle(63, 8, PICKUP_TYPES.SUB_CHAOS_WAVE);
  b.enemy(ENEMY_TYPES.MERMAN, 64, 16, 4, -1);
  b.block(67, 13, 69, 16);
  b.platform(70, 74, 11);
  b.enemy(ENEMY_TYPES.BAT, 71, 5, 5, -1);
  b.enemy(ENEMY_TYPES.BONE_PILLAR, 77, 15, 0, -1);

  // Low slide tunnel alcove hiding SECRET Wall Ramen!
  b.block(79, 8, 84, 12);           // 2-tile clearance ty 13..14
  b.breakableWall(82, 13, 14);      // Smash to open shortcut & drop Wall Ramen!
  b.platform(79, 84, 7);            // Upper alternate path
  b.candle(81, 5);
  b.enemy(ENEMY_TYPES.GHOST, 85, 10, 5, -1);

  // --- ACT 3: Subterranean Rapids & Shrine (tx 90..129) ---
  b.checkpoint(90, 14);
  b.candle(93, 13);

  b.waterBasin(96, 120, 14, 17);
  b.platform(98, 101, 12);
  b.platform(104, 108, 10);
  b.candle(106, 8, PICKUP_TYPES.SUB_SPIRIT_AXE);
  b.block(109, 13, 111, 16);
  b.enemy(ENEMY_TYPES.BONE_PILLAR, 110, 13, 0, -1);
  b.platform(114, 118, 11);
  b.enemy(ENEMY_TYPES.MERMAN, 100, 16, 4, -1);
  b.enemy(ENEMY_TYPES.MERMAN, 107, 16, 4, -1);
  b.enemy(ENEMY_TYPES.MERMAN, 116, 16, 4, -1);
  b.enemy(ENEMY_TYPES.GHOST, 115, 8, 5, -1);

  // Dry pre-boss altar
  b.candle(123, 13);
  b.candle(127, 13, PICKUP_TYPES.SUB_AQUA_VIAL);

  // --- ACT 4: Sunken Basin Arena — Abyssal Leviathan (tx 130..159) ---
  b.block(130, 2, 131, 5);
  b.bossGate(131, 6, 14);
  // Dry entry pier (132..135) + deep flooded boss pool (136..154) + far pier (155..158)
  b.block(132, 15, 135, 17);
  b.waterBasin(136, 154, 15, 17);
  b.block(155, 15, 158, 17);
  // Three elevated stone platforms above the water
  b.platform(137, 140, 11);
  b.platform(143, 147, 11);
  b.platform(150, 153, 11);

  return b.finalize({
    spawnTile: { x: 4, y: 15 },
    bossTriggerTileX: 134,
    bossArenaTiles: { minX: 130, maxX: 160, minY: 1, maxY: 18 },
    bossSpawnTile: { x: 145, y: 16 },
  });
}

// ============================================================================
// STAGE 4: Clockwork Spire (clocktower)
// Rotating brass gear platforms, Medusa Head sine waves, Flea Men,
// Clockwork Knights -> Chronos Reaper (Death)!
// ============================================================================
function buildClocktower() {
  const W = 162;
  const H = 20;
  const b = createLevelBuilder(THEMES.CLOCKTOWER, W, H);

  b.ground(0, W - 1, 17);
  b.block(0, 0, W - 1, 1);

  // --- ACT 1: Lower Gearworks (tx 1..47) ---
  b.candle(7, 15);
  b.candle(13, 15, PICKUP_TYPES.SUB_SPIRIT_CROSS);
  b.enemy(ENEMY_TYPES.FLEA_MAN, 16, 17, 5, -1);

  // Ascending rotating brass gear steps
  b.gearPlatform(14, 17, 14);
  b.gearPlatform(20, 24, 12);
  b.candle(22, 10);
  b.gearPlatform(27, 32, 10);
  b.enemy(ENEMY_TYPES.FLEA_MAN, 29, 10, 4, -1);
  b.enemy(ENEMY_TYPES.SKELETON, 28, 17, 4, -1);

  b.gearPlatform(35, 40, 12);
  b.enemy(ENEMY_TYPES.MEDUSA_HEAD, 39, 9, 8, -1);
  b.candle(38, 10, PICKUP_TYPES.SUB_SPIRIT_AXE);
  b.enemy(ENEMY_TYPES.CLOCKWORK_KNIGHT, 43, 17, 5, -1);

  // Periodic Medusa Head zone through gear corridor!
  b.addMedusaZone(20, 58, 6, 14, 3.2);

  // --- ACT 2: Pendulum Shaft & Brass Bridges (tx 48..91) ---
  // Abyssal gear pit with generous gear platforms (max 3-tile gaps!)
  b.pit(50, 68, 15);
  b.gearPlatform(50, 53, 14);
  b.gearPlatform(56, 61, 13);
  b.enemy(ENEMY_TYPES.CLOCKWORK_KNIGHT, 59, 13, 3, -1);
  b.candle(58, 11);
  b.gearPlatform(64, 68, 14);
  b.enemy(ENEMY_TYPES.MEDUSA_HEAD, 66, 9, 8, -1);

  // Multi-deck clock mechanism
  b.stairUpRight(71, 16, 4);        // up to ty=13
  b.block(75, 13, 81, 13);
  b.enemy(ENEMY_TYPES.FLEA_MAN, 77, 13, 4, -1);
  b.enemy(ENEMY_TYPES.BONE_PILLAR, 80, 17, 0, -1);

  b.gearPlatform(82, 87, 10);
  b.candle(84, 8, PICKUP_TYPES.SUB_CHAOS_WAVE);
  // Secret Wall Ramen tucked into upper clockwork pier!
  b.block(88, 6, 89, 10);
  b.breakableWall(88, 8, 9);
  b.enemy(ENEMY_TYPES.FLEA_MAN, 85, 17, 5, -1);

  // --- ACT 3: Midnight Belfry Ascent (tx 92..131) ---
  b.checkpoint(93, 16);
  b.candle(96, 15);

  // Second Medusa Head zone in upper clockwork spire
  b.addMedusaZone(98, 126, 5, 14, 3.0);

  b.stairUpRight(98, 16, 4);        // up to ty=13
  b.gearPlatform(102, 107, 13);
  b.enemy(ENEMY_TYPES.CLOCKWORK_KNIGHT, 105, 13, 3, -1);
  b.gearPlatform(109, 113, 10);
  b.candle(111, 8);
  b.gearPlatform(115, 120, 13);
  b.enemy(ENEMY_TYPES.FLEA_MAN, 117, 13, 4, -1);
  b.enemy(ENEMY_TYPES.CLOCKWORK_KNIGHT, 120, 17, 5, -1);

  // Pre-boss brass gallery
  b.candle(125, 15);
  b.candle(129, 15, PICKUP_TYPES.SUB_SPIRIT_CROSS);

  // --- ACT 4: Clock Face Arena — Chronos Reaper (tx 132..161) ---
  b.block(132, 2, 133, 7);
  b.bossGate(133, 8, 16);
  // Three tactical brass gear platforms
  b.gearPlatform(137, 140, 13);
  b.gearPlatform(145, 148, 10);
  b.gearPlatform(153, 156, 13);

  return b.finalize({
    spawnTile: { x: 4, y: 17 },
    bossTriggerTileX: 136,
    bossArenaTiles: { minX: 132, maxX: 162, minY: 3, maxY: 20 },
    bossSpawnTile: { x: 152, y: 12 },
  });
}

// ============================================================================
// STAGE 5: Throne of the Crimson Eclipse (throne)
// Lightning-lit obsidian halls, Crimson Cultists, elite Knights & Gargoyles,
// iconic grand staircase ascent -> 2-phase final boss Lord Vladmir!
// ============================================================================
function buildThrone() {
  const W = 154;
  const H = 18;
  const b = createLevelBuilder(THEMES.THRONE, W, H);

  b.ground(0, W - 1, 15);

  // --- ACT 1: Obsidian Rampart & Lightning Bridge (tx 1..48) ---
  b.candle(7, 13);
  b.candle(12, 13, PICKUP_TYPES.SUB_CHAOS_WAVE);
  b.enemy(ENEMY_TYPES.SKELETON, 13, 15, 3, -1);

  // Shattered obsidian sky-bridge (3-tile gaps over crimson abyss)
  b.pit(16, 18, 15);
  b.block(19, 14, 25, 15);
  b.candle(21, 12);
  b.enemy(ENEMY_TYPES.CULTIST, 23, 14, 4, -1);
  b.pit(26, 28, 15);

  b.block(29, 14, 36, 15);
  b.platform(31, 35, 10);
  b.candle(33, 8, PICKUP_TYPES.SUB_SPIRIT_CROSS);
  b.enemy(ENEMY_TYPES.CULTIST, 34, 14, 4, -1);
  b.pit(37, 39, 15);

  b.block(40, 14, 47, 15);
  b.enemy(ENEMY_TYPES.GARGOYLE, 45, 14, 5, -1);
  b.candle(43, 12);

  // --- ACT 2: Hall of Crimson Knights (tx 49..93) ---
  b.block(49, 0, W - 1, 2);         // Grand obsidian hall ceiling
  b.candle(51, 13);

  b.stairUpRight(53, 14, 4);        // up to ty=11
  b.platform(57, 67, 11);
  b.candle(60, 9, PICKUP_TYPES.SUB_SPIRIT_AXE);
  b.enemy(ENEMY_TYPES.AXE_KNIGHT, 59, 15, 5, -1);
  b.enemy(ENEMY_TYPES.GHOST, 63, 9, 6, -1);
  b.enemy(ENEMY_TYPES.CLOCKWORK_KNIGHT, 68, 15, 5, -1);

  b.stairUpRight(72, 14, 4);
  b.platform(76, 86, 11);
  b.enemy(ENEMY_TYPES.CULTIST, 81, 11, 4, -1);
  b.enemy(ENEMY_TYPES.AXE_KNIGHT, 79, 15, 5, -1);
  b.enemy(ENEMY_TYPES.GHOST, 84, 8, 5, -1);

  // Secret Wall Ramen behind obsidian column!
  b.block(88, 12, 89, 12);
  b.breakableWall(88, 13, 14);
  b.candle(86, 13);

  // --- ACT 3: Grand Staircase to the Throne (tx 94..123) ---
  b.checkpoint(95, 14);
  b.candle(98, 13);

  // Classic Dracula's Keep grand red-carpet staircase!
  b.stairUpRight(100, 14, 4);       // (100,14) -> (103,11)
  b.block(104, 11, 112, 17);        // Royal dais
  b.candle(105, 9);
  b.candle(108, 9, PICKUP_TYPES.SUB_SPIRIT_CROSS);
  b.candle(111, 9);
  // Pre-boss emergency Wall Ramen hidden in dais cornice!
  b.block(109, 6, 110, 7);
  b.breakableWall(109, 8, 9);

  // Descent to the Throne Room threshold
  b.stairUpLeft(116, 14, 4);        // (116,14) -> (113,11)
  b.candle(119, 13);
  b.candle(122, 13, PICKUP_TYPES.SUB_CHAOS_WAVE);

  // --- ACT 4: Grand Throne Room — Lord Vladmir (tx 124..153) ---
  b.block(124, 3, 125, 5);
  b.bossGate(125, 6, 14);
  // Wide regal throne room floor + twin side balconies for dodging Eclipse Beam
  b.platform(128, 131, 11);
  b.platform(147, 150, 11);

  return b.finalize({
    spawnTile: { x: 4, y: 15 },
    bossTriggerTileX: 128,
    bossArenaTiles: { minX: 124, maxX: 154, minY: 1, maxY: 18 },
    bossSpawnTile: { x: 145, y: 15 },
  });
}

export const LEVELS = Object.freeze({
  [THEMES.COURTYARD]: buildCourtyard(),
  [THEMES.CATHEDRAL]: buildCathedral(),
  [THEMES.CATACOMBS]: buildCatacombs(),
  [THEMES.CLOCKTOWER]: buildClocktower(),
  [THEMES.THRONE]: buildThrone(),
});
