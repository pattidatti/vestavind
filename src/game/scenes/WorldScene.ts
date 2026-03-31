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
import { getState, setState, saveGame, addNotification } from "../GameState";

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
  }

  private updateWindHudPosition() {
    const w = this.scale.width;
    this.windIndicator.setPosition(w - 40, 40);
    this.windText.setPosition(w - 40, 60);
  }

  private renderTerrain() {
    // Only render visible chunks for performance
    // For now render all — optimize later with chunking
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
        // Collect shallow water tiles for ocean animation
        if (terrain === 1) {
          this.waterSprites.push(tile);
        }
      }
    }
  }

  private createCities() {
    for (const city of CITIES) {
      // Find nearest water tile for city placement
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
    // If already on water, use as-is
    if (
      x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT &&
      (this.mapData[y][x] === 0 || this.mapData[y][x] === 1)
    ) {
      return { x, y };
    }
    // Search outward for nearest water tile (shallow water preferred for realism)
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
    // Search for nearest coast/beach tile to the desired position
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
    const tileX = this.ship.x / TILE_SIZE;
    const tileY = this.ship.y / TILE_SIZE;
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
          }
        }
      }
    }
  }

  private onCityClick(city: CityData) {
    // Check if ship is close enough
    const citySprite = this.citySprites.get(city.id)!;
    const dist = Phaser.Math.Distance.Between(
      this.ship.x,
      this.ship.y,
      citySprite.x,
      citySprite.y
    );

    if (dist < TILE_SIZE * 4) {
      setState({ currentCity: city.id });
    }
  }

  update(_time: number, delta: number) {
    // Update wind
    this.windSystem.update(delta);

    // Handle ship movement
    this.handleMovement(delta);

    // Update fog
    this.revealFog();

    // Update wind indicator
    this.windIndicator.setRotation(this.windSystem.direction);
    this.windText.setText(
      `${this.windSystem.compassDirection} ${Math.round(this.windSystem.strength * 100)}%`
    );

    // Ocean animation (#2) — subtle alpha pulse on shallow water tiles
    this.oceanTime += delta * 0.001;
    // Only animate visible tiles for performance
    const cam = this.cameras.main;
    const camLeft = cam.scrollX - 50;
    const camRight = cam.scrollX + cam.width / cam.zoom + 50;
    const camTop = cam.scrollY - 50;
    const camBottom = cam.scrollY + cam.height / cam.zoom + 50;

    for (let i = 0; i < this.waterSprites.length; i += 3) {
      const sprite = this.waterSprites[i];
      if (
        sprite.x >= camLeft &&
        sprite.x <= camRight &&
        sprite.y >= camTop &&
        sprite.y <= camBottom
      ) {
        const phase = (sprite.x + sprite.y) * 0.02;
        sprite.setAlpha(0.85 + Math.sin(this.oceanTime * 1.5 + phase) * 0.15);
      }
    }

    // Update game state position
    setState({ playerX: this.ship.x, playerY: this.ship.y });

    // Check proximity to cities
    this.checkCityProximity();

    // Auto-save every 30 seconds
    this.autoSaveTimer += delta;
    if (this.autoSaveTimer > 30000) {
      this.autoSaveTimer = 0;
      saveGame();
    }
  }

  private handleMovement(delta: number) {
    const speed = getState().shipSpeed;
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

    // Calculate ship angle
    this.shipAngle = Math.atan2(dy, dx);

    // Ship tilt: lean into the wind (#3)
    const windAngleDiff = this.windSystem.direction - this.shipAngle;
    const tilt = Math.sin(windAngleDiff) * 0.15 * this.windSystem.strength;
    this.ship.setRotation(this.shipAngle + Math.PI / 2 + tilt);

    // Apply wind effect
    const windMultiplier = this.windSystem.getSpeedMultiplier(this.shipAngle);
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
      if (terrain === 0 || terrain === 1) {
        this.ship.setPosition(newX, newY);

        // Wake trail (#1)
        this.wakeEmitter.emitting = true;
        this.wakeEmitter.setPosition(this.ship.x, this.ship.y);
      } else {
        // Screen shake on land collision (#4)
        this.collisionCooldown -= delta;
        if (this.collisionCooldown <= 0) {
          this.cameras.main.shake(80, 0.003);
          this.collisionCooldown = 300;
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

        // Highlight city when nearby
        citySprite.setTint(0xffff00);
      } else {
        citySprite.clearTint();
      }
    }

    // If we moved away from a city, close trade panel
    if (state.currentCity && nearCity !== state.currentCity) {
      setState({ currentCity: null });
    }
  }
}
