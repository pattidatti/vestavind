import Phaser from "phaser";
import {
  generateMap,
  MAP_WIDTH,
  MAP_HEIGHT,
} from "../data/mapGenerator";
import type { TerrainType } from "../data/mapGenerator";
import { CITIES } from "../data/cities";
import type { CityData } from "../data/cities";
import { TILE_SIZE } from "../constants";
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
  updateCityProduction,
} from "../GameState";
import { ITEMS } from "../data/items";
import { findPath, smoothPath, findNearestWater } from "../systems/Pathfinding";
import { CampaignSystem } from "../systems/CampaignSystem";
import { CrewSystem } from "../systems/CrewSystem";
import { getBattleState, startBattle } from "../systems/BattleSystem";
import { ENEMY_TEMPLATES, spawnEnemy } from "../data/enemies";
import { ColonySystem } from "../systems/ColonySystem";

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
  private campaignSystem!: CampaignSystem;
  private terrainLayer!: Phaser.GameObjects.Container;
  private fogLayer!: Phaser.GameObjects.Container;
  private entityLayer!: Phaser.GameObjects.Container;
  private wakeEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private oceanTime: number = 0;
  private waterSprites: Phaser.GameObjects.Sprite[] = [];
  private collisionCooldown: number = 0;

  // Cache fog position
  private lastFogTileX: number = -1;
  private lastFogTileY: number = -1;

  // Wind particles
  private windParticles!: Phaser.GameObjects.Particles.ParticleEmitter;

  // Ship bob animation
  private shipBobTime: number = 0;

  // City arrival tracking
  private lastNearCity: string | null = null;

  // Contract generation timer
  private contractTimer: number = 0;

  // Tutorial state
  private tutorialStep: number = 0;
  private tutorialShown: boolean = false;

  // Storm visual overlay
  private stormOverlay!: Phaser.GameObjects.Rectangle;

  // Click-to-move navigation
  private navPath: { x: number; y: number }[] = [];
  private navIndex: number = 0;
  private isNavigating: boolean = false;
  private pathGraphics!: Phaser.GameObjects.Graphics;
  private destinationMarker!: Phaser.GameObjects.Sprite;
  private navTargetCity: string | null = null; // City to open trade at on arrival
  private pathDashOffset: number = 0; // Animated dash offset

  // Paradox-style camera panning
  private isPanningCamera: boolean = false;
  private spaceKey!: Phaser.Input.Keyboard.Key;

  // Enemy ships
  private enemySprites: Phaser.GameObjects.Sprite[] = [];
  private encounterCooldown: number = 0;

  // Colony/crew systems
  private crewSystem!: CrewSystem;
  private colonySystem!: ColonySystem;
  private outpostSprites: Map<string, Phaser.GameObjects.Sprite> = new Map();
  private outpostLabels: Map<string, Phaser.GameObjects.Text> = new Map();
  private foundKey!: Phaser.Input.Keyboard.Key;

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

    // Wind particles on water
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

    // Storm overlay
    this.stormOverlay = this.add.rectangle(
      0, 0,
      MAP_WIDTH * TILE_SIZE * 2,
      MAP_HEIGHT * TILE_SIZE * 2,
      0x000022, 0
    );
    this.stormOverlay.setDepth(45);
    this.stormOverlay.setScrollFactor(0);

    // Spawn enemy ships
    this.spawnEnemyShips();

    // Systems
    this.windSystem = new WindSystem();
    this.fogOfWar = new FogOfWar(8 + CrewSystem.getFogBonus());
    this.campaignSystem = new CampaignSystem();
    this.crewSystem = new CrewSystem();
    this.colonySystem = new ColonySystem();
    this.colonySystem.setMapData(this.mapData);

    // Render existing outposts from saved state
    this.renderOutposts();

    // Render player cities
    this.renderPlayerCities();

    // Initialize fog
    this.initFog();

    // Reveal starting area
    this.revealFog();

    // Camera — start centered on ship, no auto-follow (Paradox-style)
    this.cameras.main.setZoom(2);
    this.cameras.main.setBounds(
      0,
      0,
      MAP_WIDTH * TILE_SIZE,
      MAP_HEIGHT * TILE_SIZE
    );
    this.cameras.main.centerOn(this.ship.x, this.ship.y);

    // Camera zoom with mouse wheel (zoom toward pointer)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.input.on("wheel", (_pointer: any, _gos: any, _dx: number, dy: number) => {
      const cam = this.cameras.main;
      const oldZoom = cam.zoom;
      const newZoom = Phaser.Math.Clamp(oldZoom - dy * 0.001, 0.5, 5);
      cam.setZoom(newZoom);
    });

    // Input — WASD/arrows for camera panning
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
    this.spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Path visualization graphics
    this.pathGraphics = this.add.graphics();
    this.pathGraphics.setDepth(9);

    // Destination marker
    this.destinationMarker = this.add.sprite(0, 0, "destination_marker");
    this.destinationMarker.setDepth(9);
    this.destinationMarker.setVisible(false);
    this.destinationMarker.setAlpha(0.7);

    // Click-to-move handler
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      // Only left-click, and ignore if pointer is over an interactive game object
      if (pointer.button !== 0) return;

      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const tileX = Math.floor(worldPoint.x / TILE_SIZE);
      const tileY = Math.floor(worldPoint.y / TILE_SIZE);

      // Check if clicking a city sprite — let city handler deal with it
      for (const city of CITIES) {
        const citySprite = this.citySprites.get(city.id);
        if (!citySprite) continue;
        const dist = Phaser.Math.Distance.Between(worldPoint.x, worldPoint.y, citySprite.x, citySprite.y);
        if (dist < TILE_SIZE * 1.5) {
          // City is close to ship → open trade directly
          const shipDist = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, citySprite.x, citySprite.y);
          if (shipDist < TILE_SIZE * 4) {
            this.onCityClick(city);
            return;
          }
          // City is far → navigate to it
          this.navigateToCity(city);
          return;
        }
      }

      this.navigateToTile(tileX, tileY);
    });

    // Found outpost key
    this.foundKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.F);
    this.foundKey.on("down", () => this.tryFoundOutpost());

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
    // Skip world updates during battle
    if (getBattleState().active) return;

    // Encounter cooldown
    if (this.encounterCooldown > 0) {
      this.encounterCooldown -= delta;
    }

    // Update wind
    this.windSystem.update(delta);

    // Update storm system
    const wasStorm = getState().stormActive;
    updateStorm(delta);
    const state = getState();
    if (state.stormActive && !wasStorm) {
      this.playSound("sfx_storm");
    }

    // Update crew (food, morale)
    this.crewSystem.update(delta);

    // Handle camera panning (WASD/arrows/edge-scroll)
    this.handleCameraPan(delta);

    // Handle ship navigation (click-to-move path following)
    this.handleNavigation(delta);

    // Move enemy ships
    this.moveEnemyShips(delta);

    // Update fog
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

    // Generate contracts periodically
    this.contractTimer += delta;
    if (this.contractTimer > 60000) { // Every 60 seconds
      this.contractTimer = 0;
      generateContract(CITIES);
    }

    // Check expired contracts every 10 seconds
    if (this.contractTimer % 10000 < delta) {
      cleanExpiredContracts();
    }

    // Check enemy encounters
    this.checkEnemyEncounters();

    // Check outpost proximity
    this.checkOutpostProximity();

    // Update colony production
    this.colonySystem.update(delta);

    // Update player city production
    updateCityProduction(delta / 1000);

    // Check player city proximity
    this.checkPlayerCityProximity();

    // Auto-save every 30 seconds
    this.autoSaveTimer += delta;
    if (this.autoSaveTimer > 30000) {
      this.autoSaveTimer = 0;
      saveGame();
    }

    // Check campaign milestones
    this.campaignSystem.check();
  }

  /** Paradox-style camera panning with WASD/arrows and edge-scroll */
  private handleCameraPan(delta: number) {
    const cam = this.cameras.main;
    const panSpeed = 400 / cam.zoom; // Faster when zoomed out
    let panX = 0;
    let panY = 0;

    // WASD / arrow keys
    if (this.cursors.left.isDown || this.wasd.A.isDown) panX -= 1;
    if (this.cursors.right.isDown || this.wasd.D.isDown) panX += 1;
    if (this.cursors.up.isDown || this.wasd.W.isDown) panY -= 1;
    if (this.cursors.down.isDown || this.wasd.S.isDown) panY += 1;

    // Edge-scroll: pan when mouse is within 20px of screen edge
    const pointer = this.input.activePointer;
    const edgeSize = 20;
    const w = this.scale.width;
    const h = this.scale.height;
    if (pointer.x < edgeSize) panX -= 1;
    if (pointer.x > w - edgeSize) panX += 1;
    if (pointer.y < edgeSize) panY -= 1;
    if (pointer.y > h - edgeSize) panY += 1;

    if (panX !== 0 || panY !== 0) {
      this.isPanningCamera = true;
      // Stop following ship when panning manually
      cam.stopFollow();
      cam.scrollX += panX * panSpeed * (delta / 1000);
      cam.scrollY += panY * panSpeed * (delta / 1000);
    }

    // Spacebar: center camera on ship
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      this.isPanningCamera = false;
      cam.pan(this.ship.x, this.ship.y, 300, "Sine.easeInOut");
    }
  }

  /** Navigate ship to a tile coordinate using A* pathfinding */
  private navigateToTile(tileX: number, tileY: number) {
    const shipTileX = Math.floor(this.ship.x / TILE_SIZE);
    const shipTileY = Math.floor(this.ship.y / TILE_SIZE);

    // If clicking on land, find nearest water
    let targetX = tileX;
    let targetY = tileY;
    if (
      tileX < 0 || tileX >= MAP_WIDTH || tileY < 0 || tileY >= MAP_HEIGHT ||
      (this.mapData[tileY]?.[tileX] !== 0 && this.mapData[tileY]?.[tileX] !== 1)
    ) {
      const nearest = findNearestWater(this.mapData, tileX, tileY, MAP_WIDTH, MAP_HEIGHT);
      if (!nearest) return;
      targetX = nearest.x;
      targetY = nearest.y;
    }

    const rawPath = findPath(
      this.mapData, shipTileX, shipTileY, targetX, targetY, MAP_WIDTH, MAP_HEIGHT
    );
    if (!rawPath || rawPath.length === 0) return;

    // Smooth path to remove unnecessary waypoints
    const simplified = smoothPath(this.mapData, rawPath, MAP_WIDTH, MAP_HEIGHT);

    // Convert tile coords to pixel coords (center of tile)
    this.navPath = simplified.map(p => ({
      x: p.x * TILE_SIZE + TILE_SIZE / 2,
      y: p.y * TILE_SIZE + TILE_SIZE / 2,
    }));
    this.navIndex = 0;
    this.isNavigating = true;
    this.navTargetCity = null;

    // Show destination marker
    const dest = this.navPath[this.navPath.length - 1];
    this.destinationMarker.setPosition(dest.x, dest.y);
    this.destinationMarker.setVisible(true);
    this.destinationMarker.setScale(1);
    this.destinationMarker.setAlpha(0.7);

    // Pulse animation on destination marker
    this.tweens.killTweensOf(this.destinationMarker);
    this.tweens.add({
      targets: this.destinationMarker,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0.3,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    this.drawPath();

    // #20: Tutorial — started moving
    if (!this.tutorialShown && this.tutorialStep === 0) {
      this.tutorialStep = 1;
      this.showTutorialStep();
    }
  }

  /** Navigate to a city — sail there and open trade on arrival */
  private navigateToCity(city: CityData) {
    const citySprite = this.citySprites.get(city.id);
    if (!citySprite) return;

    const tileX = Math.floor(citySprite.x / TILE_SIZE);
    const tileY = Math.floor(citySprite.y / TILE_SIZE);

    // Find nearest water to the city
    const waterTile = findNearestWater(this.mapData, tileX, tileY, MAP_WIDTH, MAP_HEIGHT);
    if (!waterTile) return;

    this.navigateToTile(waterTile.x, waterTile.y);
    this.navTargetCity = city.id;
  }

  /** Stop navigation and clear visuals */
  private stopNavigation() {
    this.isNavigating = false;
    this.navPath = [];
    this.navIndex = 0;
    this.navTargetCity = null;
    this.pathGraphics.clear();
    this.destinationMarker.setVisible(false);
    this.tweens.killTweensOf(this.destinationMarker);
    this.wakeEmitter.emitting = false;
  }

  /** Draw dotted path line from ship to destination */
  private drawPath() {
    this.pathGraphics.clear();
    if (this.navPath.length === 0 || !this.isNavigating) return;

    const dashLen = 6;
    const gapLen = 4;
    const totalLen = dashLen + gapLen;

    this.pathGraphics.lineStyle(1.5, 0xaaddff, 0.45);

    // Start from current ship position
    const points: { x: number; y: number }[] = [
      { x: this.ship.x, y: this.ship.y },
      ...this.navPath.slice(this.navIndex),
    ];

    for (let i = 0; i < points.length - 1; i++) {
      const ax = points[i].x;
      const ay = points[i].y;
      const bx = points[i + 1].x;
      const by = points[i + 1].y;
      const segDist = Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2);
      const dx = (bx - ax) / segDist;
      const dy = (by - ay) / segDist;

      let traveled = -this.pathDashOffset % totalLen;
      while (traveled < segDist) {
        const start = Math.max(0, traveled);
        const end = Math.min(segDist, traveled + dashLen);
        if (end > start && start < segDist) {
          this.pathGraphics.beginPath();
          this.pathGraphics.moveTo(ax + dx * start, ay + dy * start);
          this.pathGraphics.lineTo(ax + dx * end, ay + dy * end);
          this.pathGraphics.strokePath();
        }
        traveled += totalLen;
      }
    }
  }

  /** Handle ship navigation along the path */
  private handleNavigation(delta: number) {
    if (!this.isNavigating || this.navPath.length === 0) {
      this.wakeEmitter.emitting = false;
      return;
    }

    const gameState = getState();
    const speed = gameState.shipSpeed;
    const target = this.navPath[this.navIndex];

    // Calculate direction to next waypoint
    const dx = target.x - this.ship.x;
    const dy = target.y - this.ship.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 4) {
      // Reached waypoint — advance to next
      this.navIndex++;
      if (this.navIndex >= this.navPath.length) {
        // Arrived at destination
        this.stopNavigation();

        // Open trade if navigating to a city
        if (this.navTargetCity) {
          const city = CITIES.find(c => c.id === this.navTargetCity);
          if (city) {
            this.onCityClick(city);
          }
          this.navTargetCity = null;
        }
        return;
      }
      return;
    }

    // Calculate target angle
    const targetAngle = Math.atan2(dy, dx);

    // Smooth rotation — lerp toward target angle
    const turnSpeed = 4.0; // radians per second
    let angleDiff = targetAngle - this.shipAngle;
    // Normalize to [-PI, PI]
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    const maxTurn = turnSpeed * (delta / 1000);
    if (Math.abs(angleDiff) < maxTurn) {
      this.shipAngle = targetAngle;
    } else {
      this.shipAngle += Math.sign(angleDiff) * maxTurn;
    }

    // Ship tilt: lean into the wind
    const windAngleDiff = this.windSystem.direction - this.shipAngle;
    const tilt = Math.sin(windAngleDiff) * 0.15 * this.windSystem.strength;
    this.ship.setRotation(this.shipAngle + Math.PI / 2 + tilt);

    // Apply wind effect + storm + navigator crew bonus
    let windMultiplier = this.windSystem.getSpeedMultiplier(this.shipAngle);

    // Storm increases wind effect
    if (gameState.stormActive) {
      windMultiplier *= (1 + gameState.stormIntensity * 0.5);
      if (Math.random() < 0.001 * gameState.stormIntensity) {
        applyCollisionDamage(1);
      }
    }

    const effectiveSpeed = speed * windMultiplier * CrewSystem.getWindBonus();

    // Move ship along current heading (not directly toward waypoint — allows for turning)
    const moveX = Math.cos(this.shipAngle) * effectiveSpeed * (delta / 1000);
    const moveY = Math.sin(this.shipAngle) * effectiveSpeed * (delta / 1000);
    const newX = this.ship.x + moveX;
    const newY = this.ship.y + moveY;

    // Collision check
    const tileX = Math.floor(newX / TILE_SIZE);
    const tileY = Math.floor(newY / TILE_SIZE);

    if (
      tileX >= 0 && tileX < MAP_WIDTH &&
      tileY >= 0 && tileY < MAP_HEIGHT
    ) {
      const terrain = this.mapData[tileY][tileX];
      this.collisionCooldown = Math.max(0, this.collisionCooldown - delta);

      if (terrain === 0 || terrain === 1) {
        this.ship.setPosition(newX, newY);
        this.wakeEmitter.emitting = true;
        this.wakeEmitter.setPosition(this.ship.x, this.ship.y);
      } else {
        // Hit land — stop navigation
        if (this.collisionCooldown <= 0) {
          this.cameras.main.shake(80, 0.003);
          this.collisionCooldown = 300;
          applyCollisionDamage(2);
          this.playSound("sfx_collision");
        }
        this.stopNavigation();
        return;
      }
    }

    // Animate path dash offset for marching-ants effect
    this.pathDashOffset += effectiveSpeed * (delta / 1000) * 0.5;
    this.drawPath();

    // If not manually panning, gently follow the ship
    if (!this.isPanningCamera) {
      const cam = this.cameras.main;
      const targetCamX = this.ship.x - cam.width / (2 * cam.zoom);
      const targetCamY = this.ship.y - cam.height / (2 * cam.zoom);
      cam.scrollX += (targetCamX - cam.scrollX) * 0.05;
      cam.scrollY += (targetCamY - cam.scrollY) * 0.05;
    }
  }

  private renderOutposts() {
    const state = getState();
    for (const outpost of state.outposts) {
      if (!this.outpostSprites.has(outpost.id)) {
        this.addOutpostSprite(outpost);
      }
    }
  }

  private renderPlayerCities() {
    const state = getState();
    for (const pc of state.playerCities) {
      const pos = this.findCoastalPosition(pc.x, pc.y);
      const pixelX = pos.x * TILE_SIZE + TILE_SIZE / 2;
      const pixelY = pos.y * TILE_SIZE + TILE_SIZE / 2;

      // Use city texture with player tint
      const sprite = this.add.sprite(pixelX, pixelY, "city");
      sprite.setDepth(5);
      sprite.setTint(0x44ddff); // cyan tint for player cities
      sprite.setInteractive({ useHandCursor: true });
      sprite.on("pointerdown", () => {
        const dist = Phaser.Math.Distance.Between(
          this.ship.x, this.ship.y, pixelX, pixelY
        );
        if (dist < TILE_SIZE * 4) {
          setState({ currentPlayerCity: pc.id, currentCity: null, currentOutpost: null });
        }
      });
      this.entityLayer.add(sprite);

      // Label
      const label = this.add.text(
        pixelX,
        pixelY - TILE_SIZE,
        pc.name,
        {
          fontSize: "7px",
          color: "#44ddff",
          fontFamily: "monospace",
          stroke: "#000000",
          strokeThickness: 2,
        }
      );
      label.setOrigin(0.5, 1);
      label.setDepth(6);
      this.entityLayer.add(label);
    }
  }

  private addOutpostSprite(outpost: { id: string; name: string; x: number; y: number }) {
    const sprite = this.add.sprite(
      outpost.x * TILE_SIZE + TILE_SIZE / 2,
      outpost.y * TILE_SIZE + TILE_SIZE / 2,
      "outpost"
    );
    sprite.setDepth(5);
    sprite.setInteractive({ useHandCursor: true });
    sprite.on("pointerdown", () => this.onOutpostClick(outpost.id));
    this.entityLayer.add(sprite);
    this.outpostSprites.set(outpost.id, sprite);

    const label = this.add.text(
      outpost.x * TILE_SIZE + TILE_SIZE / 2,
      outpost.y * TILE_SIZE - 4,
      outpost.name,
      {
        fontSize: "7px",
        color: "#22aa44",
        fontFamily: "monospace",
        stroke: "#000000",
        strokeThickness: 2,
      }
    );
    label.setOrigin(0.5, 1);
    label.setDepth(6);
    this.entityLayer.add(label);
    this.outpostLabels.set(outpost.id, label);
  }

  private onOutpostClick(outpostId: string) {
    const sprite = this.outpostSprites.get(outpostId);
    if (!sprite) return;
    const dist = Phaser.Math.Distance.Between(
      this.ship.x, this.ship.y, sprite.x, sprite.y
    );
    if (dist < TILE_SIZE * 4) {
      setState({ currentOutpost: outpostId, currentCity: null });
    }
  }

  private tryFoundOutpost() {
    if (getBattleState().active) return;
    if (getState().currentCity || getState().currentOutpost) return;

    const tileX = Math.floor(this.ship.x / TILE_SIZE);
    const tileY = Math.floor(this.ship.y / TILE_SIZE);

    // Check adjacent coast tiles (ship is on water, outpost goes on coast)
    const candidates = [
      { x: tileX - 1, y: tileY },
      { x: tileX + 1, y: tileY },
      { x: tileX, y: tileY - 1 },
      { x: tileX, y: tileY + 1 },
      { x: tileX - 1, y: tileY - 1 },
      { x: tileX + 1, y: tileY + 1 },
      { x: tileX - 1, y: tileY + 1 },
      { x: tileX + 1, y: tileY - 1 },
    ];

    for (const pos of candidates) {
      const check = this.colonySystem.canFoundOutpost(pos.x, pos.y);
      if (check.ok) {
        const outpost = this.colonySystem.foundOutpost(pos.x, pos.y);
        if (outpost) {
          this.addOutpostSprite(outpost);
          setState({ currentOutpost: outpost.id });
        }
        return;
      }
    }
  }

  private checkOutpostProximity() {
    const state = getState();
    let nearOutpost: string | null = null;

    for (const outpost of state.outposts) {
      const sprite = this.outpostSprites.get(outpost.id);
      if (!sprite) continue;

      const dist = Phaser.Math.Distance.Between(
        this.ship.x, this.ship.y, sprite.x, sprite.y
      );

      if (dist < TILE_SIZE * 4) {
        nearOutpost = outpost.id;
        sprite.setTint(0x44ff44);
      } else {
        sprite.clearTint();
      }
    }

    if (state.currentOutpost && nearOutpost !== state.currentOutpost) {
      setState({ currentOutpost: null });
    }
  }

  private checkPlayerCityProximity() {
    const state = getState();
    let nearCity: string | null = null;

    for (const pc of state.playerCities) {
      const pos = this.findCoastalPosition(pc.x, pc.y);
      const pcPixelX = pos.x * TILE_SIZE + TILE_SIZE / 2;
      const pcPixelY = pos.y * TILE_SIZE + TILE_SIZE / 2;
      const dist = Phaser.Math.Distance.Between(
        this.ship.x, this.ship.y, pcPixelX, pcPixelY
      );

      if (dist < TILE_SIZE * 4) {
        nearCity = pc.id;
      }
    }

    // If we moved away from a player city, close city panel
    if (state.currentPlayerCity && nearCity !== state.currentPlayerCity) {
      setState({ currentPlayerCity: null });
    }

    // Auto-dock at player city if close and not already docked somewhere
    if (nearCity && !state.currentPlayerCity && !state.currentCity && !state.currentOutpost) {
      setState({ currentPlayerCity: nearCity });
    }
  }

  private spawnEnemyShips() {
    // Spawn 5-8 enemy ships at random water positions
    const count = 5 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i++) {
      // Find random water position
      let attempts = 0;
      while (attempts < 50) {
        const tx = Math.floor(Math.random() * MAP_WIDTH);
        const ty = Math.floor(Math.random() * MAP_HEIGHT);
        if (this.mapData[ty][tx] === 0 || this.mapData[ty][tx] === 1) {
          const sprite = this.add.sprite(
            tx * TILE_SIZE + TILE_SIZE / 2,
            ty * TILE_SIZE + TILE_SIZE / 2,
            "enemy_ship"
          );
          sprite.setDepth(9);
          sprite.setRotation(Math.random() * Math.PI * 2);
          this.entityLayer.add(sprite);
          this.enemySprites.push(sprite);
          break;
        }
        attempts++;
      }
    }
  }

  private moveEnemyShips(delta: number) {
    for (const enemy of this.enemySprites) {
      if (!enemy.active) continue;
      // Simple patrol: drift slowly in their facing direction
      const speed = 15;
      const dx = Math.cos(enemy.rotation - Math.PI / 2) * speed * (delta / 1000);
      const dy = Math.sin(enemy.rotation - Math.PI / 2) * speed * (delta / 1000);
      const newX = enemy.x + dx;
      const newY = enemy.y + dy;
      const tileX = Math.floor(newX / TILE_SIZE);
      const tileY = Math.floor(newY / TILE_SIZE);
      if (
        tileX >= 0 && tileX < MAP_WIDTH &&
        tileY >= 0 && tileY < MAP_HEIGHT &&
        (this.mapData[tileY][tileX] === 0 || this.mapData[tileY][tileX] === 1)
      ) {
        enemy.setPosition(newX, newY);
      } else {
        // Turn around when hitting land
        enemy.setRotation(enemy.rotation + Math.PI);
      }
      // Randomly adjust direction
      if (Math.random() < 0.005) {
        enemy.setRotation(enemy.rotation + (Math.random() - 0.5) * 0.5);
      }
    }
  }

  private checkEnemyEncounters() {
    if (this.encounterCooldown > 0 || getBattleState().active) return;

    for (let i = this.enemySprites.length - 1; i >= 0; i--) {
      const enemy = this.enemySprites[i];
      if (!enemy.active) continue;

      const dist = Phaser.Math.Distance.Between(
        this.ship.x, this.ship.y, enemy.x, enemy.y
      );

      if (dist < TILE_SIZE * 3) {
        // Pick random enemy template
        const template = ENEMY_TEMPLATES[Math.floor(Math.random() * ENEMY_TEMPLATES.length)];
        const enemyShip = spawnEnemy(template);
        startBattle(enemyShip);
        // Remove the sprite
        enemy.destroy();
        this.enemySprites.splice(i, 1);
        // Cooldown prevents immediate re-encounter
        this.encounterCooldown = 10000;
        break;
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
        addNotification("Velkommen! Klikk på kartet for å seile skipet ditt.", "info");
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
