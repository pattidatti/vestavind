import Phaser from "phaser";
import {
  generateMap,
  MAP_WIDTH,
  MAP_HEIGHT,
} from "../data/mapGenerator";
import type { TerrainType } from "../data/mapGenerator";
import { CITIES } from "../data/cities";
import type { CityData } from "../data/cities";
import { TILE_SIZE } from "../config";
import { WindSystem } from "../systems/WindSystem";
import { FogOfWar } from "../systems/FogOfWar";
import {
  getState,
  setState,
  saveGame,
  addNotification,
  applyCollisionDamage,
  updateStorm,
  generateContract,
  cleanExpiredContracts,
  getCityPrice,
} from "../GameState";
import { ITEMS } from "../data/items";

const TERRAIN_TEXTURES: Record<TerrainType, string> = {
  0: "deep_water",
  1: "water",
  2: "coast",
  3: "land",
  4: "mountain",
};

export class WorldScene extends Phaser.Scene {
  private mapData!: TerrainType[][];
  private ship!: Phaser.GameObjects.Sprite;
  private shipAngle: number = 0;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private windSystem!: WindSystem;
  private fogOfWar!: FogOfWar;
  private fogTiles: (Phaser.GameObjects.Sprite | null)[][] = [];
  private citySprites: Map<string, Phaser.GameObjects.Sprite> = new Map();
  private cityLabels: Map<string, Phaser.GameObjects.Text> = new Map();
  private windIndicator!: Phaser.GameObjects.Sprite;
  private windText!: Phaser.GameObjects.Text;
  private autoSaveTimer: number = 0;
  private terrainLayer!: Phaser.GameObjects.Container;
  private fogLayer!: Phaser.GameObjects.Container;
  private entityLayer!: Phaser.GameObjects.Container;
  private wakeEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private oceanTime: number = 0;
  private waterSprites: Phaser.GameObjects.Sprite[] = [];
  private collisionCooldown: number = 0;

  // #3: Cache fog position
  private lastFogTileX: number = -1;
  private lastFogTileY: number = -1;

  // #7: Wind particles
  private windParticles!: Phaser.GameObjects.Particles.ParticleEmitter;

  // #18: Ship bob animation
  private shipBobTime: number = 0;

  // #19: City arrival tracking
  private lastNearCity: string | null = null;

  // #13: Contract generation timer
  private contractTimer: number = 0;

  // #20: Tutorial state
  private tutorialStep: number = 0;
  private tutorialShown: boolean = false;

  // #15: Storm visual overlay
  private stormOverlay!: Phaser.GameObjects.Rectangle;

  constructor() {
    super({ key: "WorldScene" });
  }

  create() {
    // Generate map
    this.mapData = generateMap();

    // Create layers
    this.terrainLayer = this.add.container(0, 0);
    this.entityLayer = this.add.container(0, 0);
    this.fogLayer = this.add.container(0, 0);

    // Render terrain tiles
    this.renderTerrain();

    // Create cities
    this.createCities();

    // Create ship — ensure it spawns on water, not land
    const state = getState();
    const spawnTileX = Math.floor(state.playerX / TILE_SIZE);
    const spawnTileY = Math.floor(state.playerY / TILE_SIZE);
    const waterPos = this.findWaterPosition(spawnTileX, spawnTileY);
    const spawnPixelX = waterPos.x * TILE_SIZE + TILE_SIZE / 2;
    const spawnPixelY = waterPos.y * TILE_SIZE + TILE_SIZE / 2;
    this.ship = this.add.sprite(spawnPixelX, spawnPixelY, "ship");
    this.ship.setDepth(10);
    this.entityLayer.add(this.ship);

    // Wake particle emitter
    this.wakeEmitter = this.add.particles(0, 0, "wake_particle", {
      speed: { min: 5, max: 15 },
      scale: { start: 0.8, end: 0 },
      alpha: { start: 0.6, end: 0 },
      lifespan: 600,
      frequency: 60,
      emitting: false,
    });
    this.wakeEmitter.setDepth(9);
    this.entityLayer.add(this.wakeEmitter);

    // #7: Wind particles on water
    this.windParticles = this.add.particles(0, 0, "wake_particle", {
      speed: { min: 20, max: 40 },
      scale: { start: 0.3, end: 0 },
      alpha: { start: 0.2, end: 0 },
      lifespan: 1500,
      frequency: 200,
      emitting: true,
      tint: 0x88bbdd,
    });
    this.windParticles.setDepth(1);
    this.entityLayer.add(this.windParticles);

    // #15: Storm overlay
    this.stormOverlay = this.add.rectangle(
      0, 0,
      MAP_WIDTH * TILE_SIZE * 2,
      MAP_HEIGHT * TILE_SIZE * 2,
      0x000022, 0
    );
    this.stormOverlay.setDepth(45);
    this.stormOverlay.setScrollFactor(0);

    // Systems
    this.windSystem = new WindSystem();
    this.fogOfWar = new FogOfWar(8);

    // Initialize fog
    this.initFog();

    // Reveal starting area
    this.revealFog();

    // Camera follows ship
    this.cameras.main.startFollow(this.ship, true, 0.1, 0.1);
    this.cameras.main.setZoom(2);
    this.cameras.main.setBounds(
      0,
      0,
      MAP_WIDTH * TILE_SIZE,
      MAP_HEIGHT * TILE_SIZE
    );

    // Camera zoom with mouse wheel
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.input.on("wheel", (_pointer: any, _gos: any, _dx: number, dy: number) => {
      const zoom = this.cameras.main.zoom;
      const newZoom = Phaser.Math.Clamp(zoom - dy * 0.001, 0.5, 5);
      this.cameras.main.setZoom(newZoom);
    });

    // Input
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    // Wind indicator (HUD, fixed to camera)
    this.windIndicator = this.add
      .sprite(0, 0, "wind_arrow")
      .setScrollFactor(0)
      .setDepth(100)
      .setAlpha(0.7);
    this.windText = this.add
      .text(0, 0, "", {
        fontSize: "10px",
        color: "#ffffff",
        fontFamily: "monospace",
      })
      .setScrollFactor(0)
      .setDepth(100)
      .setOrigin(0.5);

    this.updateWindHudPosition();
    this.scale.on("resize", () => this.updateWindHudPosition());

    // #20: Start tutorial for new games
    if (state.discoveredCities.length === 0 && state.cargo.length === 0) {
      this.tutorialStep = 0;
      this.showTutorialStep();
    } else {
      this.tutorialShown = true;
    }
  }

  private updateWindHudPosition() {
    const w = this.scale.width;
    this.windIndicator.setPosition(w - 40, 40);
    this.windText.setPosition(w - 40, 60);
  }

  private renderTerrain() {
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const terrain = this.mapData[y][x];
        const texture = TERRAIN_TEXTURES[terrain];
        const tile = this.add.sprite(
          x * TILE_SIZE + TILE_SIZE / 2,
          y * TILE_SIZE + TILE_SIZE / 2,
          texture
        );
        this.terrainLayer.add(tile);
        if (terrain === 1) {
          this.waterSprites.push(tile);
        }
      }
    }
  }

  private createCities() {
    for (const city of CITIES) {
      const pos = this.findCoastalPosition(city.x, city.y);

      const sprite = this.add.sprite(
        pos.x * TILE_SIZE + TILE_SIZE / 2,
        pos.y * TILE_SIZE + TILE_SIZE / 2,
        "city"
      );
      sprite.setDepth(5);
      sprite.setInteractive({ useHandCursor: true });
      sprite.on("pointerdown", () => this.onCityClick(city));
      this.entityLayer.add(sprite);
      this.citySprites.set(city.id, sprite);

      const label = this.add.text(
        pos.x * TILE_SIZE + TILE_SIZE / 2,
        pos.y * TILE_SIZE - 4,
        city.name,
        {
          fontSize: "7px",
          color: "#e4b45a",
          fontFamily: "monospace",
          stroke: "#000000",
          strokeThickness: 2,
        }
      );
      label.setOrigin(0.5, 1);
      label.setDepth(6);
      this.entityLayer.add(label);
      this.cityLabels.set(city.id, label);
    }
  }

  private findWaterPosition(
    x: number,
    y: number
  ): { x: number; y: number } {
    if (
      x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT &&
      (this.mapData[y][x] === 0 || this.mapData[y][x] === 1)
    ) {
      return { x, y };
    }
    for (let r = 1; r < 20; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (
            nx >= 0 && nx < MAP_WIDTH && ny >= 0 && ny < MAP_HEIGHT &&
            (this.mapData[ny][nx] === 1 || this.mapData[ny][nx] === 0)
          ) {
            return { x: nx, y: ny };
          }
        }
      }
    }
    return { x, y };
  }

  private findCoastalPosition(
    x: number,
    y: number
  ): { x: number; y: number } {
    for (let r = 0; r < 10; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (
            nx >= 0 &&
            nx < MAP_WIDTH &&
            ny >= 0 &&
            ny < MAP_HEIGHT &&
            this.mapData[ny][nx] === 2
          ) {
            return { x: nx, y: ny };
          }
        }
      }
    }
    return { x, y };
  }

  private initFog() {
    for (let y = 0; y < MAP_HEIGHT; y++) {
      this.fogTiles[y] = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        const fog = this.add.sprite(
          x * TILE_SIZE + TILE_SIZE / 2,
          y * TILE_SIZE + TILE_SIZE / 2,
          "fog"
        );
        fog.setDepth(50);
        this.fogLayer.add(fog);
        this.fogTiles[y][x] = fog;
      }
    }
  }

  private revealFog() {
    const tileX = Math.floor(this.ship.x / TILE_SIZE);
    const tileY = Math.floor(this.ship.y / TILE_SIZE);

    // #3: Only reveal if we've moved to a new tile
    if (tileX === this.lastFogTileX && tileY === this.lastFogTileY) return;
    this.lastFogTileX = tileX;
    this.lastFogTileY = tileY;

    const revealed = this.fogOfWar.reveal(tileX, tileY);

    for (const { x, y } of revealed) {
      const fog = this.fogTiles[y]?.[x];
      if (fog) {
        this.tweens.add({
          targets: fog,
          alpha: 0,
          duration: 300,
          onComplete: () => {
            fog.destroy();
            this.fogTiles[y][x] = null;
          },
        });
      }
    }

    // Discover cities that are now revealed
    const state = getState();
    for (const city of CITIES) {
      if (!state.discoveredCities.includes(city.id)) {
        const citySprite = this.citySprites.get(city.id);
        if (citySprite) {
          const cx = Math.floor(citySprite.x / TILE_SIZE);
          const cy = Math.floor(citySprite.y / TILE_SIZE);
          if (this.fogOfWar.isRevealed(cx, cy)) {
            const newDiscovered = [...state.discoveredCities, city.id];
            setState({ discoveredCities: newDiscovered });
            addNotification(`Ny by oppdaget: ${city.name}!`, "success");

            // #20: Tutorial step advancement
            if (!this.tutorialShown && this.tutorialStep === 1) {
              this.tutorialStep = 2;
              this.showTutorialStep();
            }
          }
        }
      }
    }
  }

  private onCityClick(city: CityData) {
    const citySprite = this.citySprites.get(city.id);
    if (!citySprite) return;
    const dist = Phaser.Math.Distance.Between(
      this.ship.x,
      this.ship.y,
      citySprite.x,
      citySprite.y
    );

    if (dist < TILE_SIZE * 4) {
      setState({ currentCity: city.id });

      // #20: Tutorial step
      if (!this.tutorialShown && this.tutorialStep === 2) {
        this.tutorialStep = 3;
        this.showTutorialStep();
      }
    }
  }

  update(_time: number, delta: number) {
    // Update wind
    this.windSystem.update(delta);

    // #15: Update storm system
    const wasStorm = getState().stormActive;
    updateStorm(delta);
    const state = getState();
    if (state.stormActive && !wasStorm) {
      this.playSound("sfx_storm");
    }

    // Handle ship movement
    this.handleMovement(delta);

    // Update fog (#3: now cached)
    this.revealFog();

    // Update wind indicator
    this.windIndicator.setRotation(this.windSystem.direction);
    const stormLabel = state.stormActive ? " STORM" : "";
    this.windText.setText(
      `${this.windSystem.compassDirection} ${Math.round(this.windSystem.strength * 100)}%${stormLabel}`
    );

    // #4: Ocean animation — animate all visible water tiles with time-offset
    this.oceanTime += delta * 0.001;
    const cam = this.cameras.main;
    const camLeft = cam.scrollX - 50;
    const camRight = cam.scrollX + cam.width / cam.zoom + 50;
    const camTop = cam.scrollY - 50;
    const camBottom = cam.scrollY + cam.height / cam.zoom + 50;

    for (let i = 0; i < this.waterSprites.length; i++) {
      const sprite = this.waterSprites[i];
      if (
        sprite.x >= camLeft &&
        sprite.x <= camRight &&
        sprite.y >= camTop &&
        sprite.y <= camBottom
      ) {
        const phase = (sprite.x * 0.013 + sprite.y * 0.017);
        sprite.setAlpha(0.85 + Math.sin(this.oceanTime * 1.5 + phase) * 0.15);
      }
    }

    // #7: Update wind particle position to follow ship and blow in wind direction
    const windAngle = this.windSystem.direction;
    const windStr = this.windSystem.strength;
    this.windParticles.setPosition(
      this.ship.x - Math.sin(windAngle) * 60,
      this.ship.y - Math.cos(windAngle) * 60
    );
    this.windParticles.setParticleSpeed(
      Math.sin(windAngle) * windStr * 60,
      Math.cos(windAngle) * windStr * 60
    );
    this.windParticles.frequency = state.stormActive ? 50 : 200;

    // #18: Ship bobbing animation
    this.shipBobTime += delta * 0.003;
    const bobAmount = state.stormActive ? 1.5 : 0.5;
    const bob = Math.sin(this.shipBobTime * 2) * bobAmount;
    this.ship.y += bob * 0.1;

    // #15: Storm visual effect
    if (state.stormActive) {
      this.stormOverlay.setAlpha(state.stormIntensity * 0.3);
    } else {
      this.stormOverlay.setAlpha(0);
    }

    // Update game state position
    setState({ playerX: this.ship.x, playerY: this.ship.y });

    // Check proximity to cities
    this.checkCityProximity();

    // #13: Generate contracts periodically
    this.contractTimer += delta;
    if (this.contractTimer > 60000) { // Every 60 seconds
      this.contractTimer = 0;
      generateContract(CITIES);
    }

    // Check expired contracts every 10 seconds
    if (this.contractTimer % 10000 < delta) {
      cleanExpiredContracts();
    }

    // Auto-save every 30 seconds
    this.autoSaveTimer += delta;
    if (this.autoSaveTimer > 30000) {
      this.autoSaveTimer = 0;
      saveGame();
    }
  }

  private handleMovement(delta: number) {
    const gameState = getState();
    const speed = gameState.shipSpeed;
    let dx = 0;
    let dy = 0;

    if (this.cursors.left.isDown || this.wasd.A.isDown) dx -= 1;
    if (this.cursors.right.isDown || this.wasd.D.isDown) dx += 1;
    if (this.cursors.up.isDown || this.wasd.W.isDown) dy -= 1;
    if (this.cursors.down.isDown || this.wasd.S.isDown) dy += 1;

    if (dx === 0 && dy === 0) {
      this.wakeEmitter.emitting = false;
      return;
    }

    // #20: Tutorial — started moving
    if (!this.tutorialShown && this.tutorialStep === 0) {
      this.tutorialStep = 1;
      this.showTutorialStep();
    }

    // Calculate ship angle
    this.shipAngle = Math.atan2(dy, dx);

    // Ship tilt: lean into the wind
    const windAngleDiff = this.windSystem.direction - this.shipAngle;
    const tilt = Math.sin(windAngleDiff) * 0.15 * this.windSystem.strength;
    this.ship.setRotation(this.shipAngle + Math.PI / 2 + tilt);

    // Apply wind effect
    let windMultiplier = this.windSystem.getSpeedMultiplier(this.shipAngle);

    // #15: Storm increases wind effect (both positive and negative)
    if (gameState.stormActive) {
      windMultiplier *= (1 + gameState.stormIntensity * 0.5);
      // Storm can cause random damage
      if (Math.random() < 0.001 * gameState.stormIntensity) {
        applyCollisionDamage(1);
      }
    }

    const effectiveSpeed = speed * windMultiplier;

    // Normalize diagonal movement
    const len = Math.sqrt(dx * dx + dy * dy);
    dx /= len;
    dy /= len;

    // Calculate new position
    const newX = this.ship.x + dx * effectiveSpeed * (delta / 1000);
    const newY = this.ship.y + dy * effectiveSpeed * (delta / 1000);

    // Collision check — can only move on water tiles (0, 1)
    const tileX = Math.floor(newX / TILE_SIZE);
    const tileY = Math.floor(newY / TILE_SIZE);

    if (
      tileX >= 0 &&
      tileX < MAP_WIDTH &&
      tileY >= 0 &&
      tileY < MAP_HEIGHT
    ) {
      const terrain = this.mapData[tileY][tileX];
      this.collisionCooldown = Math.max(0, this.collisionCooldown - delta);

      if (terrain === 0 || terrain === 1) {
        this.ship.setPosition(newX, newY);

        // Wake trail
        this.wakeEmitter.emitting = true;
        this.wakeEmitter.setPosition(this.ship.x, this.ship.y);
      } else {
        // #8: Collision damage + screen shake
        if (this.collisionCooldown <= 0) {
          this.cameras.main.shake(80, 0.003);
          this.collisionCooldown = 300;
          applyCollisionDamage(2);
          this.playSound("sfx_collision");
        }
        this.wakeEmitter.emitting = false;
      }
    }
  }

  private checkCityProximity() {
    const state = getState();
    let nearCity: string | null = null;

    for (const city of CITIES) {
      const citySprite = this.citySprites.get(city.id);
      if (!citySprite) continue;

      const dist = Phaser.Math.Distance.Between(
        this.ship.x,
        this.ship.y,
        citySprite.x,
        citySprite.y
      );

      if (dist < TILE_SIZE * 4) {
        nearCity = city.id;
        citySprite.setTint(0xffff00);

        // #19: Show arrival notification when first approaching a city
        if (this.lastNearCity !== city.id && state.discoveredCities.includes(city.id)) {
          const bestItem = this.getBestSellItem(city);
          const hint = bestItem ? ` | Selg ${bestItem} her!` : "";
          addNotification(`${city.name}${hint}`, "info");
          this.playSound("sfx_city");
        }
      } else {
        citySprite.clearTint();
      }
    }

    this.lastNearCity = nearCity;

    // If we moved away from a city, close trade panel
    if (state.currentCity && nearCity !== state.currentCity) {
      setState({ currentCity: null });
    }
  }

  /** #19: Find the best item to sell at this city from current cargo */
  private getBestSellItem(city: CityData): string | null {
    const state = getState();
    if (state.cargo.length === 0) return null;

    let bestProfit = 0;
    let bestName: string | null = null;

    for (const c of state.cargo) {
      if (city.demands.includes(c.itemId)) {
        const item = ITEMS.find((i) => i.id === c.itemId);
        if (!item) continue;
        const { sell } = getCityPrice(city, item);
        if (sell > bestProfit) {
          bestProfit = sell;
          bestName = item.name;
        }
      }
    }

    return bestName;
  }

  /** #17: Safe sound playback */
  private playSound(key: string) {
    try {
      if (this.sound && this.cache.audio.exists(key)) {
        this.sound.play(key, { volume: 0.3 });
      }
    } catch {
      // Audio not available
    }
  }

  /** #20: Tutorial sequence */
  private showTutorialStep() {
    switch (this.tutorialStep) {
      case 0:
        addNotification("Velkommen! Bruk WASD for å seile skipet ditt.", "info");
        break;
      case 1:
        addNotification("Bra! Utforsk kartet og finn byer i tåken.", "info");
        break;
      case 2:
        addNotification("Ny by! Seil nær og klikk for å handle.", "info");
        break;
      case 3:
        addNotification("Kjøp varer billig (grønn ↓) og selg dyrt (rød ↑) i andre byer!", "success");
        this.tutorialShown = true;
        break;
    }
  }
}
