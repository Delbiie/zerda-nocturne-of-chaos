// ============================================================================
// Zerda: Nocturne of Chaos — Shared Constants & Contracts
// Single source of truth for all ES modules (no build step required).
// ============================================================================

export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 270;
export const DISPLAY_SCALE = 3;
export const DISPLAY_WIDTH = CANVAS_WIDTH * DISPLAY_SCALE;   // 1440
export const DISPLAY_HEIGHT = CANVAS_HEIGHT * DISPLAY_SCALE; // 810
export const TILE_SIZE = 16;
export const HUD_HEIGHT = 36;

export const FIXED_DT = 1 / 60;
export const MAX_DT = 0.05;

export const GRAVITY = 880;
export const MAX_FALL_SPEED = 420;
export const WATER_GRAVITY = 260;

// ----------------------------------------------------------------------------
// Tile IDs
// ----------------------------------------------------------------------------
export const TILES = Object.freeze({
  EMPTY: 0,
  SOLID: 1,
  PLATFORM: 2,          // One-way pass-through platform
  SPIKE: 3,             // Damage hazard
  WATER: 4,             // Swim / Water Form zone
  STAIR_UP_RIGHT: 5,    // Diagonal stairs ascending to the right (/)
  STAIR_UP_LEFT: 6,     // Diagonal stairs ascending to the left (\)
  BREAKABLE_WALL: 7,    // Destructible secret wall (hides Wall Ramen!)
  CANDLE: 8,            // Destructible candelabra / torch
  CHECKPOINT: 9,        // Gothic bell/lantern checkpoint
  BOSS_GATE: 10,        // Seals arena on boss fight, opens on victory
  GEAR_PLATFORM: 11,    // Clocktower rotating brass gear ledge
  LAVA_OR_ABYSS: 12,    // Lethal crimson pit / abyss
});

// ----------------------------------------------------------------------------
// Player States (25 Stances)
// ----------------------------------------------------------------------------
export const PLAYER_STATES = Object.freeze({
  IDLE: 'IDLE',
  TAUNT: 'TAUNT',
  RUN: 'RUN',
  CROUCH: 'CROUCH',
  SLIDE: 'SLIDE',
  JUMP: 'JUMP',
  DOUBLE_JUMP_WING: 'DOUBLE_JUMP_WING',
  WING_GLIDE: 'WING_GLIDE',
  FALL: 'FALL',
  BACKDASH: 'BACKDASH',
  ATTACK_1: 'ATTACK_1',
  ATTACK_2: 'ATTACK_2',
  ATTACK_3: 'ATTACK_3',
  ATTACK_CROUCH: 'ATTACK_CROUCH',
  ATTACK_AIR: 'ATTACK_AIR',
  ATTACK_PLUNGE: 'ATTACK_PLUNGE',
  SUBWEAPON: 'SUBWEAPON',
  WATER_FORM: 'WATER_FORM',
  CHAOS_BURST: 'CHAOS_BURST',
  GUARD: 'GUARD',
  PARRY_COUNTER: 'PARRY_COUNTER',
  CLIMB_STAIRS: 'CLIMB_STAIRS',
  HURT: 'HURT',
  RAMEN_HEAL: 'RAMEN_HEAL',
  DEAD: 'DEAD',
});

export const PLAYER_STATE_LIST = Object.freeze(Object.values(PLAYER_STATES));

export const PLAYER_STATE_META = Object.freeze({
  [PLAYER_STATES.IDLE]:             { frames: 4, fps: 6,  loop: true,  label: 'Idle',              desc: 'Combat-ready stance with fluttering crimson bandana and swaying tail.' },
  [PLAYER_STATES.TAUNT]:            { frames: 4, fps: 7,  loop: false, label: 'Taunt',             desc: 'Jovial doofus badass thumbs-up with big grin!' },
  [PLAYER_STATES.RUN]:              { frames: 6, fps: 12, loop: true,  label: 'Run',               desc: 'Agile forward sprint with flowing scarf and trailing tail.' },
  [PLAYER_STATES.CROUCH]:           { frames: 2, fps: 4,  loop: true,  label: 'Crouch',            desc: 'Low defensive duck to slip beneath projectiles.' },
  [PLAYER_STATES.SLIDE]:            { frames: 3, fps: 10, loop: false, label: 'Slide',             desc: 'SotN-style low slide kick (Down + Jump) under tight gaps.' },
  [PLAYER_STATES.JUMP]:             { frames: 2, fps: 8,  loop: false, label: 'Jump',              desc: 'Crisp upward leap with ears swept back.' },
  [PLAYER_STATES.DOUBLE_JUMP_WING]: { frames: 4, fps: 14, loop: false, label: 'Angel Wing Jump',   desc: 'Unfurls radiant white angel wings for a mid-air boost!' },
  [PLAYER_STATES.WING_GLIDE]:       { frames: 3, fps: 8,  loop: true,  label: 'Wing Glide',        desc: 'Slow controlled descent with white angel wings spread wide.' },
  [PLAYER_STATES.FALL]:             { frames: 2, fps: 8,  loop: true,  label: 'Fall',              desc: 'Airborne descent with billowing scarf and hakama.' },
  [PLAYER_STATES.BACKDASH]:         { frames: 3, fps: 14, loop: false, label: 'Backdash',          desc: 'Swift evasive dash leaving electric-cyan afterimages.' },
  [PLAYER_STATES.ATTACK_1]:         { frames: 4, fps: 16, loop: false, label: 'Katana Slash I',    desc: 'Quick horizontal katana slash with crescent smear.' },
  [PLAYER_STATES.ATTACK_2]:         { frames: 4, fps: 16, loop: false, label: 'Dual Cross II',     desc: 'Reverse dual-blade wakizashi + katana cross-slash.' },
  [PLAYER_STATES.ATTACK_3]:         { frames: 5, fps: 15, loop: false, label: 'Chaos Cleave III',  desc: 'Spinning Chaos-flame overhead heavy finisher!' },
  [PLAYER_STATES.ATTACK_CROUCH]:    { frames: 4, fps: 16, loop: false, label: 'Crouch Slash',      desc: 'Low sweeping katana strike.' },
  [PLAYER_STATES.ATTACK_AIR]:       { frames: 4, fps: 16, loop: false, label: 'Air Slash',         desc: 'Wide aerial crescent arc.' },
  [PLAYER_STATES.ATTACK_PLUNGE]:    { frames: 3, fps: 12, loop: true,  label: 'Plunge Dive',       desc: 'Downward diving katana thrust that bounces off foes.' },
  [PLAYER_STATES.SUBWEAPON]:        { frames: 3, fps: 14, loop: false, label: 'Subweapon Cast',    desc: 'Throws or channels the equipped gothic subweapon.' },
  [PLAYER_STATES.WATER_FORM]:       { frames: 6, fps: 14, loop: true,  label: 'Water Form',        desc: 'Transforms into a swirling translucent cyan water vortex!' },
  [PLAYER_STATES.CHAOS_BURST]:      { frames: 5, fps: 12, loop: false, label: 'Chaos Burst',       desc: 'Glowing red eyes & crackling blue Chaos flame eruption!' },
  [PLAYER_STATES.GUARD]:            { frames: 2, fps: 6,  loop: true,  label: 'Guard',             desc: 'Crossed katanas stance mitigating frontal attacks.' },
  [PLAYER_STATES.PARRY_COUNTER]:    { frames: 4, fps: 16, loop: false, label: 'Parry Counter',     desc: 'Perfect-timed guard flash reflecting projectiles & countering!' },
  [PLAYER_STATES.CLIMB_STAIRS]:     { frames: 4, fps: 8,  loop: true,  label: 'Climb Stairs',      desc: 'Classic Castlevania diagonal stair ascent and descent.' },
  [PLAYER_STATES.HURT]:             { frames: 2, fps: 8,  loop: false, label: 'Hurt',              desc: 'Knockback recoil pose with invulnerability frames.' },
  [PLAYER_STATES.RAMEN_HEAL]:       { frames: 4, fps: 8,  loop: false, label: 'Wall Ramen Heal',   desc: 'Happily devouring secret steaming Wall Ramen!' },
  [PLAYER_STATES.DEAD]:             { frames: 4, fps: 6,  loop: false, label: 'Defeated',          desc: 'Dramatic collapse into crimson mist.' },
});

// ----------------------------------------------------------------------------
// Outfits & Portrait Moods
// ----------------------------------------------------------------------------
export const OUTFITS = Object.freeze({
  RONIN: 'ronin',
  HOODIE: 'hoodie',
});

export const PORTRAIT_MOODS = Object.freeze({
  NORMAL: 'normal',
  HAPPY: 'happy',
  SERIOUS: 'serious',
  ANGRY: 'angry',
  HURT: 'hurt',
  RAMEN: 'ramen',
  WATER: 'water',
  CHAOS: 'chaos',
});

// ----------------------------------------------------------------------------
// Subweapons
// ----------------------------------------------------------------------------
export const SUBWEAPONS = Object.freeze({
  CHAOS_WAVE: 'CHAOS_WAVE',
  SPIRIT_CROSS: 'SPIRIT_CROSS',
  AQUA_VIAL: 'AQUA_VIAL',
  SPIRIT_AXE: 'SPIRIT_AXE',
});

export const SUBWEAPON_INFO = Object.freeze({
  [SUBWEAPONS.CHAOS_WAVE]:   { id: SUBWEAPONS.CHAOS_WAVE,   name: 'Chaos Wave',   heartCost: 2, damage: 22, speed: 270, color: '#00f0ff' },
  [SUBWEAPONS.SPIRIT_CROSS]: { id: SUBWEAPONS.SPIRIT_CROSS, name: 'Spirit Cross', heartCost: 3, damage: 18, speed: 220, color: '#38bdf8' },
  [SUBWEAPONS.AQUA_VIAL]:    { id: SUBWEAPONS.AQUA_VIAL,    name: 'Aqua Vial',    heartCost: 3, damage: 14, speed: 150, color: '#22d3ee' },
  [SUBWEAPONS.SPIRIT_AXE]:   { id: SUBWEAPONS.SPIRIT_AXE,   name: 'Spirit Axe',   heartCost: 2, damage: 28, speed: 145, color: '#fb7185' },
});

// ----------------------------------------------------------------------------
// Pickups & Projectiles
// ----------------------------------------------------------------------------
export const PICKUP_TYPES = Object.freeze({
  HEART_SMALL: 'HEART_SMALL',
  HEART_BIG: 'HEART_BIG',
  GOLD_COIN: 'GOLD_COIN',
  RUBY: 'RUBY',
  WALL_RAMEN: 'WALL_RAMEN',
  CHAOS_CRYSTAL: 'CHAOS_CRYSTAL',
  SUB_CHAOS_WAVE: 'SUB_CHAOS_WAVE',
  SUB_SPIRIT_CROSS: 'SUB_SPIRIT_CROSS',
  SUB_AQUA_VIAL: 'SUB_AQUA_VIAL',
  SUB_SPIRIT_AXE: 'SUB_SPIRIT_AXE',
  STAGE_ORB: 'STAGE_ORB',
});

export const PROJECTILE_TYPES = Object.freeze({
  // Player
  CHAOS_WAVE: 'CHAOS_WAVE',
  SPIRIT_CROSS: 'SPIRIT_CROSS',
  AQUA_VIAL: 'AQUA_VIAL',
  AQUA_FLAME: 'AQUA_FLAME',
  SPIRIT_AXE: 'SPIRIT_AXE',
  CHAOS_NOVA: 'CHAOS_NOVA',
  // Enemy / Boss
  BONE: 'BONE',
  FIREBALL: 'FIREBALL',
  AXE_ENEMY: 'AXE_ENEMY',
  HYDRO_ORB: 'HYDRO_ORB',
  DARK_ORB: 'DARK_ORB',
  FEATHER_DART: 'FEATHER_DART',
  MINI_SCYTHE: 'MINI_SCYTHE',
  HELLFIRE_ORB: 'HELLFIRE_ORB',
  BAT_SWARM: 'BAT_SWARM',
  BLOOD_METEOR: 'BLOOD_METEOR',
  ECLIPSE_BEAM: 'ECLIPSE_BEAM',
  SHOCKWAVE: 'SHOCKWAVE',
  SKULL_ORB: 'SKULL_ORB',
});

// ----------------------------------------------------------------------------
// Enemy Types (12)
// ----------------------------------------------------------------------------
export const ENEMY_TYPES = Object.freeze({
  ZOMBIE: 'ZOMBIE',
  SKELETON: 'SKELETON',
  BAT: 'BAT',
  MEDUSA_HEAD: 'MEDUSA_HEAD',
  AXE_KNIGHT: 'AXE_KNIGHT',
  BONE_PILLAR: 'BONE_PILLAR',
  FLEA_MAN: 'FLEA_MAN',
  GHOST: 'GHOST',
  MERMAN: 'MERMAN',
  GARGOYLE: 'GARGOYLE',
  CLOCKWORK_KNIGHT: 'CLOCKWORK_KNIGHT',
  CULTIST: 'CULTIST',
});

// ----------------------------------------------------------------------------
// Boss Types (5)
// ----------------------------------------------------------------------------
export const BOSS_TYPES = Object.freeze({
  BONE_COLOSSUS: 'BONE_COLOSSUS',
  ARCH_GARGOYLE: 'ARCH_GARGOYLE',
  ABYSSAL_LEVIATHAN: 'ABYSSAL_LEVIATHAN',
  CHRONOS_REAPER: 'CHRONOS_REAPER',
  LORD_VLADMIR: 'LORD_VLADMIR',
});

// ----------------------------------------------------------------------------
// Stages & Themes (5 Stages)
// ----------------------------------------------------------------------------
export const THEMES = Object.freeze({
  COURTYARD: 'courtyard',
  CATHEDRAL: 'cathedral',
  CATACOMBS: 'catacombs',
  CLOCKTOWER: 'clocktower',
  THRONE: 'throne',
});

export const STAGE_ORDER = Object.freeze([
  THEMES.COURTYARD,
  THEMES.CATHEDRAL,
  THEMES.CATACOMBS,
  THEMES.CLOCKTOWER,
  THEMES.THRONE,
]);

export const STAGE_META = Object.freeze({
  [THEMES.COURTYARD]: {
    index: 0,
    id: THEMES.COURTYARD,
    stageNum: 'STAGE 1',
    name: 'Moonlit Courtyard',
    subtitle: 'Outer Gates of Castle Nocturne',
    bossType: BOSS_TYPES.BONE_COLOSSUS,
    bossName: 'Bone Colossus',
    musicTrack: 'courtyard',
    bossMusicTrack: 'boss',
    accentColor: '#e11d48',
    ambientTint: 'rgba(34, 10, 38, 0.14)',
  },
  [THEMES.CATHEDRAL]: {
    index: 1,
    id: THEMES.CATHEDRAL,
    stageNum: 'STAGE 2',
    name: 'Grand Cathedral',
    subtitle: 'Sanctum of Stained Glass & Bell Tower',
    bossType: BOSS_TYPES.ARCH_GARGOYLE,
    bossName: 'Arch-Gargoyle Malakor',
    musicTrack: 'cathedral',
    bossMusicTrack: 'boss',
    accentColor: '#a855f7',
    ambientTint: 'rgba(28, 12, 52, 0.16)',
  },
  [THEMES.CATACOMBS]: {
    index: 2,
    id: THEMES.CATACOMBS,
    stageNum: 'STAGE 3',
    name: 'Flooded Catacombs',
    subtitle: 'Sunken Aqueduct of the Abyss',
    bossType: BOSS_TYPES.ABYSSAL_LEVIATHAN,
    bossName: 'Abyssal Leviathan',
    musicTrack: 'catacombs',
    bossMusicTrack: 'boss',
    accentColor: '#00d4ff',
    ambientTint: 'rgba(6, 30, 48, 0.18)',
  },
  [THEMES.CLOCKTOWER]: {
    index: 3,
    id: THEMES.CLOCKTOWER,
    stageNum: 'STAGE 4',
    name: 'Clockwork Spire',
    subtitle: 'Gears of Endless Midnight',
    bossType: BOSS_TYPES.CHRONOS_REAPER,
    bossName: 'Chronos Reaper',
    musicTrack: 'clocktower',
    bossMusicTrack: 'boss',
    accentColor: '#f59e0b',
    ambientTint: 'rgba(42, 24, 8, 0.14)',
  },
  [THEMES.THRONE]: {
    index: 4,
    id: THEMES.THRONE,
    stageNum: 'FINAL STAGE',
    name: 'Crimson Eclipse Throne',
    subtitle: 'Apex of the Blood Moon',
    bossType: BOSS_TYPES.LORD_VLADMIR,
    bossName: 'Lord Vladmir',
    musicTrack: 'throne',
    bossMusicTrack: 'finalBoss',
    accentColor: '#ef4444',
    ambientTint: 'rgba(55, 5, 18, 0.18)',
  },
});

// ----------------------------------------------------------------------------
// Game States
// ----------------------------------------------------------------------------
export const GAME_STATES = Object.freeze({
  TITLE: 'TITLE',
  STAGE_SELECT: 'STAGE_SELECT',
  STANCE_DOJO: 'STANCE_DOJO',
  STAGE_INTRO: 'STAGE_INTRO',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  STAGE_CLEAR: 'STAGE_CLEAR',
  VICTORY: 'VICTORY',
  GAME_OVER: 'GAME_OVER',
});

// ----------------------------------------------------------------------------
// Audio Keys (SFX & Music)
// ----------------------------------------------------------------------------
export const SFX = Object.freeze({
  SLASH_1: 'slash1',
  SLASH_2: 'slash2',
  SLASH_3: 'slash3',
  HIT: 'hit',
  HIT_HEAVY: 'hitHeavy',
  CRIT: 'crit',
  JUMP: 'jump',
  WING_FLAP: 'wingFlap',
  LAND: 'land',
  SLIDE: 'slide',
  BACKDASH: 'backdash',
  WATER_FORM: 'waterForm',
  CHAOS_BURST: 'chaosBurst',
  GUARD: 'guard',
  PARRY: 'parry',
  SUBWEAPON: 'subweapon',
  AQUA_SHATTER: 'aquaShatter',
  CANDLE_BREAK: 'candleBreak',
  WALL_BREAK: 'wallBreak',
  HEART_PICKUP: 'heartPickup',
  COIN_PICKUP: 'coinPickup',
  RAMEN_HEAL: 'ramenHeal',
  LEVEL_UP: 'levelUp',
  HURT: 'hurt',
  DEATH: 'death',
  TAUNT: 'taunt',
  CHECKPOINT: 'checkpoint',
  BOSS_ROAR: 'bossRoar',
  BOSS_HIT: 'bossHit',
  BOSS_EXPLODE: 'bossExplode',
  STAGE_CLEAR: 'stageClear',
  MENU_MOVE: 'menuMove',
  MENU_SELECT: 'menuSelect',
  MENU_BACK: 'menuBack',
});

export const MUSIC_TRACKS = Object.freeze({
  TITLE: 'title',
  COURTYARD: 'courtyard',
  CATHEDRAL: 'cathedral',
  CATACOMBS: 'catacombs',
  CLOCKTOWER: 'clocktower',
  THRONE: 'throne',
  BOSS: 'boss',
  FINAL_BOSS: 'finalBoss',
  STAGE_CLEAR: 'stageClear',
  GAME_OVER: 'gameOver',
  VICTORY: 'victory',
});

// ----------------------------------------------------------------------------
// Palette Constants (Zerda & Gothic Castlevania)
// ----------------------------------------------------------------------------
export const PALETTE = Object.freeze({
  BG_VOID: '#080510',
  BLOOD_RED: '#c81e2b',
  CRIMSON: '#e11d48',
  CHAOS_CYAN: '#00f0ff',
  CHAOS_BLUE: '#2818e8',
  WATER_CYAN: '#00c8ff',
  ZERDA_FUR: '#2818e8',
  ZERDA_BANGS: '#00f0ff',
  ZERDA_WHITE: '#f4f6ff',
  ZERDA_SCARF: '#c81e2b',
  GOLD: '#fbbf24',
  HUD_BG: '#0b0714',
  HUD_BORDER: '#8b2640',
});
