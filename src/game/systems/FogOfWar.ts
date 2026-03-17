import { MAP_WIDTH, MAP_HEIGHT } from "../data/mapGenerator";

/**
 * Fog of war system.
 * Tracks which tiles have been revealed by the player.
 */
export class FogOfWar {
  revealed: boolean[][];
  revealRadius: number;

  constructor(revealRadius = 8) {
    this.revealRadius = revealRadius;
    this.revealed = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      this.revealed[y] = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        this.revealed[y][x] = false;
      }
    }
  }

  /**
   * Reveal tiles around a position (in tile coordinates).
   * Returns the list of newly revealed tiles.
   */
  reveal(tileX: number, tileY: number): { x: number; y: number }[] {
    const newlyRevealed: { x: number; y: number }[] = [];
    const r = this.revealRadius;
    const rSq = r * r;

    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > rSq) continue;

        const x = Math.floor(tileX) + dx;
        const y = Math.floor(tileY) + dy;

        if (x < 0 || x >= MAP_WIDTH || y < 0 || y >= MAP_HEIGHT) continue;

        if (!this.revealed[y][x]) {
          this.revealed[y][x] = true;
          newlyRevealed.push({ x, y });
        }
      }
    }

    return newlyRevealed;
  }

  isRevealed(x: number, y: number): boolean {
    if (x < 0 || x >= MAP_WIDTH || y < 0 || y >= MAP_HEIGHT) return false;
    return this.revealed[y][x];
  }
}
