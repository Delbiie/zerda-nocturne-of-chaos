# Zerda: Nocturne of Chaos — Architecture & Module Contracts

Vanilla ES Modules HTML5 Canvas gothic Castlevania-style action platformer (no build step, GitHub Pages ready).

## Core Technical Parameters
- **Internal Resolution:** `480 x 270` (16:9 pixel-art canvas), scaled crisply with `image-rendering: pixelated` and `ctx.imageSmoothingEnabled = false`.
- **Tile Size:** `16 x 16` pixels (`TILE_SIZE = 16`).
- **Fixed Timestep:** `FIXED_DT = 1 / 60` (`60 Hz`), clamped `MAX_DT = 0.05`.
- **HUD:** Top gothic bar (`HUD_HEIGHT = 36`) rendered across the top of the `480 x 270` viewport.
- **Shared Constants:** ALL enums and constants live in `src/constants.js`. Always import from `../constants.js` (or `./constants.js`).

## Drawing Anchor Conventions (STRICT)
All art renderers MUST follow these exact coordinate anchors so hitboxes and sprites align seamlessly:
- `drawZerda(ctx, state, frame, x, y, facing, options)` -> `(x, y)` is **bottom-center (feet)**. `facing`: `1` (right) or `-1` (left).
- `drawEnemy(ctx, type, state, frame, x, y, facing, flash)` -> `(x, y)` is **bottom-center** of enemy AABB (`e.x + e.w / 2, e.y + e.h`).
- `drawBoss(ctx, type, state, frame, x, y, facing, phase, flash)` -> `(x, y)` is **bottom-center** of boss AABB (`b.x + b.w / 2, b.y + b.h`).
- `drawItemSprite(ctx, type, x, y, time)` -> `(x, y)` is **center** of the pickup.
- `drawProjectileSprite(ctx, type, x, y, facing, frame)` -> `(x, y)` is **center** of the projectile.
- `drawTile(ctx, theme, tileId, x, y, time, variant)` -> `(x, y)` is **top-left** of the `16x16` tile cell.
- `drawCandle(ctx, theme, x, y, time)` -> `(x, y)` is **top-left** of the `16x16` tile cell.
- `drawPortrait(ctx, mood, x, y, size)` -> `(x, y)` is **top-left**, drawn crisply at `size x size` pixels.
- `drawBackground(ctx, theme, cameraX, cameraY, width, height, time)` -> fills `(0, 0, width, height)` with multi-layer gothic parallax scenery.

---

## Exact Input Actions (`InputManager`)
- `left` (`ArrowLeft`, `A`), `right` (`ArrowRight`, `D`)
- `up` (`ArrowUp`, `W`), `down` (`ArrowDown`, `S`)
- `jump` (`Space`, `M`)
- `attack` (`Z`, `J`)
- `subweapon` (`X`, `K`)
- `waterForm` (`C`, `L`)
- `chaosBurst` (`V`, `U`)
- `guard` (`G`, `E`)
- `backdash` (`Shift`, `Q`)
- `taunt` (`T`)
- `outfitToggle` (`O`)
- `pause` (`Escape`, `P`)
- `confirm` (`Enter`, `Space`, `Z`, `J`)
- `cancel` (`Escape`, `Backspace`, `X`)

Methods: `input.isDown(action)`, `input.wasPressed(action)`, `input.wasReleased(action)`.

---

## Module Export Contracts

### 1. Zerda Art (`@zerda-art`)
- **`src/art/pixelUtils.js`**: Offscreen canvas rasterizer helpers (`createCanvas`, `drawPixelGrid`, etc.).
- **`src/art/zerdaSprites.js`**:
  - `export function initZerdaSprites()`
  - `export function drawZerda(ctx, state, frame, x, y, facing, options = {})`
    - `state`: any of the 25 `PLAYER_STATES` (wrap `frame % frameCount` safely).
    - `options`: `{ outfit = 'ronin', flash = false, alpha = 1, chaosGlow = false }`.
  - `export function drawItemSprite(ctx, type, x, y, time)` — all `PICKUP_TYPES` (`HEART_SMALL`, `HEART_BIG`, `GOLD_COIN`, `RUBY`, `WALL_RAMEN`, `CHAOS_CRYSTAL`, `SUB_CHAOS_WAVE`, `SUB_SPIRIT_CROSS`, `SUB_AQUA_VIAL`, `SUB_SPIRIT_AXE`, `STAGE_ORB`).
  - `export function drawProjectileSprite(ctx, type, x, y, facing, frame)` — all `PROJECTILE_TYPES` (player + enemy/boss fallback!).
- **`src/art/zerdaPortraits.js`**:
  - `export function initPortraits()`
  - `export function drawPortrait(ctx, mood, x, y, size)` — all `PORTRAIT_MOODS` (`'normal'`, `'happy'`, `'serious'`, `'angry'`, `'hurt'`, `'ramen'`, `'water'`, `'chaos'`).

### 2. World, Enemy & Boss Art (`@world-art`)
- **`src/art/tileSprites.js`**:
  - `export function initTileSprites()`
  - `export function drawTile(ctx, theme, tileId, x, y, time = 0, variant = 0)` — all 5 `THEMES` and all `TILES` IDs.
    - `variant`: bitmask or integer (`0` = default, `1` = top surface exposed / grass / carpet / trim, `2` = activated checkpoint, `3` = locked boss gate).
  - `export function drawCandle(ctx, theme, x, y, time = 0)`
- **`src/art/bgSprites.js`**:
  - `export function initBgSprites()`
  - `export function drawBackground(ctx, theme, cameraX, cameraY, width, height, time)`
- **`src/art/enemySprites.js`**:
  - `export function initEnemySprites()`
  - `export function drawEnemy(ctx, type, state, frame, x, y, facing, flash = false)` — all 12 `ENEMY_TYPES`; `state`: `'idle' | 'move' | 'attack' | 'hurt' | 'statue'`.
  - Optional: `export function drawEnemyProjectile(ctx, type, x, y, facing, frame)` (if exported, `projectiles.js` can use it alongside `drawProjectileSprite`).
- **`src/art/bossSprites.js`**:
  - `export function initBossSprites()`
  - `export function drawBoss(ctx, type, state, frame, x, y, facing, phase = 1, flash = false)` — all 5 `BOSS_TYPES`; `phase`: `1` or `2`.

### 3. Player, Projectiles & Pickups (`@player-dev`)
- **`src/entities/player.js`** — `export class Player`:
  - Constructor: `new Player(x, y, options = {})` (`x, y` are feet coords or top-left; let's standardize: `new Player(feetX, feetY, options)` sets `this.x = feetX - this.w / 2`, `this.y = feetY - this.h`!).
  - Public fields:
    - `x, y, w, h` (top-left AABB; standing `w = 14, h = 30`, crouch/slide `h = 18`)
    - `vx, vy, facing` (`1` | `-1`), `onGround`, `inWater`, `onStairs`
    - `state` (from `PLAYER_STATES`), `animFrame`, `animTimer`
    - `hp, maxHp` (`100 / 100`), `chaos, maxChaos` (`100 / 100`), `hearts, maxHearts` (`20 / 99`)
    - `level` (`1`), `xp` (`0`), `xpToNext` (`100`), `atk` (`14`)
    - `subweapon` (`SUBWEAPONS.CHAOS_WAVE`), `outfit` (`'ronin' | 'hoodie'`)
    - `invulnTimer`, `flashTimer`, `dead`
  - Public methods:
    - `reset(feetX, feetY, keepStats = false)`
    - `update(dt, world)`
    - `draw(ctx, camera, time)`
    - `takeDamage(amount, sourceX, world)` -> `boolean` (returns `true` if damage dealt; handles `GUARD`, `PARRY_COUNTER`, `WATER_FORM`, `BACKDASH` i-frames)
    - `heal(amount, isRamen = false, world = null)`
    - `addChaos(amount)`
    - `addHearts(amount)`
    - `addXp(amount, world = null)`
    - `setSubweapon(subweaponId)`
    - `setOutfit(outfit)`
    - `getHitbox()` -> `{ x, y, w, h }`
    - `getAttackHitbox()` -> `{ x, y, w, h, damage, knockback, isChaos, isPlunge, attackId } | null`
    - `getPortraitMood()` -> one of `PORTRAIT_MOODS`
- **`src/entities/projectiles.js`** — `export class ProjectileManager`:
  - `clear()`
  - `spawn(config)` — `{ type, x, y, vx, vy, owner: 'player' | 'enemy', damage, facing, piercing, gravity, lifetime, radius, data }`
  - `update(dt, world)`
  - `draw(ctx, camera, time)`
  - `checkHits(world)` (safe if called from `update` or externally)
  - `getAll()` -> active projectile array
- **`src/entities/pickups.js`** — `export class PickupManager`:
  - `clear()`
  - `spawn(type, x, y, opts = {})`
  - `spawnRandomDrop(x, y, tier = 'candle')`
  - `update(dt, world)`
  - `draw(ctx, camera, time)`
  - `checkPlayerPickup(player, world)`

### 4. Enemies, Bosses & Levels (`@enemies-levels`)
- **`src/levels/levelData.js`**:
  - `export const LEVELS` — keyed by `THEMES` (`courtyard`, `cathedral`, `catacombs`, `clocktower`, `throne`).
- **`src/levels/levelManager.js`** — `export class LevelManager`:
  - `loadStage(stageId)` -> stage metadata object
  - `getCurrentStage()` -> `{ id, theme, name, width, height, pixelWidth, pixelHeight, spawnPx: { x, y }, bossTriggerPx, bossArenaPx: { minX, maxX, minY, maxY }, bossType, bossSpawnPx: { x, y } }`
  - `getTile(tx, ty)` -> tile ID
  - `getTileAtPixel(px, py)` -> tile ID
  - `setTile(tx, ty, tileId)`
  - `isSolid(tx, ty)` -> `boolean` (`SOLID`, `BREAKABLE_WALL`, `GEAR_PLATFORM`, or locked `BOSS_GATE`)
  - `isPlatform(tx, ty)` -> `boolean` (`PLATFORM`)
  - `isWater(tx, ty)` -> `boolean` (`WATER`)
  - `isSpike(tx, ty)` -> `boolean` (`SPIKE`)
  - `isAbyss(tx, ty)` -> `boolean` (`LAVA_OR_ABYSS`)
  - `isStair(tx, ty)` -> `0 | TILES.STAIR_UP_RIGHT | TILES.STAIR_UP_LEFT`
  - `setBossGateLocked(locked)`
  - `hitTileAtBox(box, world)` -> breaks overlapping `CANDLE` / `BREAKABLE_WALL`, spawns drops (`WALL_RAMEN` for secret walls!), particles, SFX; returns count broken
  - `checkCheckpoint(player, world)` -> activates `CHECKPOINT` tiles, updates respawn point
  - `getRespawnPoint()` -> `{ x, y }` (feet pixel coords)
  - `getEnemySpawns()` -> array of `{ type, x, y, patrolRange, facing }`
  - `getCandleLights(camera)` -> array of `{ x, y, color, radius }` for visible glowing candles/checkpoints (optional, renderer also scans if absent)
  - `draw(ctx, camera, time)`
- **`src/entities/enemies.js`** — `export class EnemyManager`:
  - `clear()`
  - `spawnFromLevel(levelManager)`
  - `spawn(type, x, y, opts = {})`
  - `update(dt, world)`
  - `checkPlayerAttacks(player, world)`
  - `damageEnemy(enemy, amount, sourceX, world)`
  - `draw(ctx, camera, time)`
  - `getActiveEnemies()` -> array of alive enemies
- **`src/entities/bosses.js`** — `export class BossManager`:
  - `clear()`
  - `spawnBoss(type, x, y, arenaBounds)`
  - `update(dt, world)`
  - `checkPlayerAttacks(player, world)`
  - `damageBoss(amount, sourceX, world)`
  - `draw(ctx, camera, time)`
  - `isActive()` -> `boolean`
  - `isDefeated()` -> `boolean`
  - `getBoss()` -> active boss object or `null`
  - `getHudInfo()` -> `{ name, hp, maxHp, phase, type } | null`

### 5. Audio (`@audio-dev`)
- **`src/audio/musicTracks.js`**: Sequencer track data for all `MUSIC_TRACKS`.
- **`src/audio/soundEngine.js`** — `export class SoundEngine`:
  - `init()`
  - `unlock()`
  - `playSfx(name)` — supports all `SFX` values in `src/constants.js`
  - `playMusic(trackName)` — supports all `MUSIC_TRACKS` values in `src/constants.js`
  - `stopMusic()`
  - `setMuted(bool)` / `isMuted()`
  - `setVolume(v)` / `getVolume()`

### 6. Engine, UI & Main (`@engine-arch`)
- `src/engine/input.js` (`InputManager`)
- `src/engine/camera.js` (`Camera`)
- `src/engine/particles.js` (`ParticleSystem`) — methods: `clear()`, `update(dt)`, `draw(ctx, camera)`, `emitBurst(x, y, opts)`, `emitSlash(x, y, facing, opts)`, `emitAfterimage(state, frame, x, y, facing, options)`, `emitFeathers(x, y, count)`, `emitWaterSplash(x, y, count)`, `emitChaosFlames(x, y, count)`, `emitDebris(x, y, count, color)`, `emitShockwave(x, y, color, maxRadius)`, `emitText(x, y, text, color, scale)`
- `src/engine/physics.js` — `aabbOverlap(a, b)`, `moveAndCollide(entity, dt, level, opts)`, `getTileRange(box)`, `isOnGround(entity, level)`
- `src/engine/renderer.js` (`Renderer`)
- `src/ui/hud.js` (`HUD`)
- `src/ui/menus.js` (`MenuSystem`)
- `src/main.js`

## World Context Passed to `update(dt, world)`
```js
{
  input,
  level,
  player,
  enemies,
  bosses,
  projectiles,
  pickups,
  particles,
  camera,
  audio,
  physics,
  time,
  hitstop(seconds),
  addScore(points),
  showBanner(title, subtitle, duration),
  onBossDefeated(boss),
  onStageClear(),
}
```
