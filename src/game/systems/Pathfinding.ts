import type { TerrainType } from "../data/mapGenerator";

/**
 * A* pathfinding on tile grid.
 * Water tiles (0 = deep_water, 1 = water) are walkable.
 * Returns array of tile coordinates from start to end (exclusive of start).
 */

// Binary min-heap for efficient open set
class MinHeap {
  private data: { key: number; f: number }[] = [];

  get size() {
    return this.data.length;
  }

  push(key: number, f: number) {
    this.data.push({ key, f });
    this.bubbleUp(this.data.length - 1);
  }

  pop(): number {
    const top = this.data[0];
    const last = this.data.pop()!;
    if (this.data.length > 0) {
      this.data[0] = last;
      this.sinkDown(0);
    }
    return top.key;
  }

  private bubbleUp(i: number) {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.data[i].f < this.data[parent].f) {
        [this.data[i], this.data[parent]] = [this.data[parent], this.data[i]];
        i = parent;
      } else break;
    }
  }

  private sinkDown(i: number) {
    const n = this.data.length;
    while (true) {
      let smallest = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < n && this.data[l].f < this.data[smallest].f) smallest = l;
      if (r < n && this.data[r].f < this.data[smallest].f) smallest = r;
      if (smallest !== i) {
        [this.data[i], this.data[smallest]] = [this.data[smallest], this.data[i]];
        i = smallest;
      } else break;
    }
  }
}

// 8-directional neighbors: dx, dy, cost
const DIRS: [number, number, number][] = [
  [0, -1, 1],    // N
  [1, -1, 1.41], // NE
  [1, 0, 1],     // E
  [1, 1, 1.41],  // SE
  [0, 1, 1],     // S
  [-1, 1, 1.41], // SW
  [-1, 0, 1],    // W
  [-1, -1, 1.41],// NW
];

function isWater(map: TerrainType[][], x: number, y: number, w: number, h: number): boolean {
  return x >= 0 && x < w && y >= 0 && y < h && (map[y][x] === 0 || map[y][x] === 1);
}

// Octile distance heuristic
function heuristic(ax: number, ay: number, bx: number, by: number): number {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  return Math.max(dx, dy) + 0.41 * Math.min(dx, dy);
}

export function findPath(
  map: TerrainType[][],
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  mapWidth: number,
  mapHeight: number,
): { x: number; y: number }[] | null {
  if (!isWater(map, startX, startY, mapWidth, mapHeight)) return null;
  if (!isWater(map, endX, endY, mapWidth, mapHeight)) return null;
  if (startX === endX && startY === endY) return [];

  const toKey = (x: number, y: number) => y * mapWidth + x;
  const startKey = toKey(startX, startY);
  const endKey = toKey(endX, endY);

  const gScore = new Map<number, number>();
  const cameFrom = new Map<number, number>();
  const inClosed = new Set<number>();

  gScore.set(startKey, 0);
  const open = new MinHeap();
  open.push(startKey, heuristic(startX, startY, endX, endY));

  // Limit iterations for large maps
  let iterations = 0;
  const MAX_ITER = 60000;

  while (open.size > 0 && iterations < MAX_ITER) {
    iterations++;
    const currentKey = open.pop();
    if (currentKey === endKey) {
      // Reconstruct path
      const path: { x: number; y: number }[] = [];
      let key = endKey;
      while (key !== startKey) {
        const x = key % mapWidth;
        const y = (key - x) / mapWidth;
        path.push({ x, y });
        key = cameFrom.get(key)!;
      }
      path.reverse();
      return path;
    }

    if (inClosed.has(currentKey)) continue;
    inClosed.add(currentKey);

    const cx = currentKey % mapWidth;
    const cy = (currentKey - cx) / mapWidth;
    const currentG = gScore.get(currentKey)!;

    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;

      if (!isWater(map, nx, ny, mapWidth, mapHeight)) continue;

      // For diagonal: require both adjacent cardinal tiles to be water (prevent corner-cutting)
      if (dx !== 0 && dy !== 0) {
        if (!isWater(map, cx + dx, cy, mapWidth, mapHeight) ||
            !isWater(map, cx, cy + dy, mapWidth, mapHeight)) {
          continue;
        }
      }

      const nKey = toKey(nx, ny);
      if (inClosed.has(nKey)) continue;

      const tentG = currentG + cost;
      const prevG = gScore.get(nKey);
      if (prevG === undefined || tentG < prevG) {
        gScore.set(nKey, tentG);
        cameFrom.set(nKey, currentKey);
        open.push(nKey, tentG + heuristic(nx, ny, endX, endY));
      }
    }
  }

  return null; // No path found
}

/**
 * Line-of-sight check between two tiles using Bresenham's algorithm.
 * Returns true if all tiles on the line are water.
 */
function hasLineOfSight(
  map: TerrainType[][],
  x0: number, y0: number,
  x1: number, y1: number,
  w: number, h: number,
): boolean {
  let dx = Math.abs(x1 - x0);
  let dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let cx = x0, cy = y0;

  while (true) {
    if (!isWater(map, cx, cy, w, h)) return false;
    if (cx === x1 && cy === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; cx += sx; }
    if (e2 < dx) { err += dx; cy += sy; }
  }
  return true;
}

/**
 * Simplify path by removing unnecessary waypoints where line-of-sight exists.
 * Produces straighter, more natural routes.
 */
export function smoothPath(
  map: TerrainType[][],
  path: { x: number; y: number }[],
  mapWidth: number,
  mapHeight: number,
): { x: number; y: number }[] {
  if (path.length <= 2) return path;

  const result: { x: number; y: number }[] = [path[0]];
  let anchor = 0;

  while (anchor < path.length - 1) {
    let furthest = anchor + 1;
    for (let i = anchor + 2; i < path.length; i++) {
      if (hasLineOfSight(map, path[anchor].x, path[anchor].y, path[i].x, path[i].y, mapWidth, mapHeight)) {
        furthest = i;
      }
    }
    result.push(path[furthest]);
    anchor = furthest;
  }

  return result;
}

/**
 * Find nearest water tile to given coordinates using spiral search.
 */
export function findNearestWater(
  map: TerrainType[][],
  x: number,
  y: number,
  mapWidth: number,
  mapHeight: number,
): { x: number; y: number } | null {
  if (isWater(map, x, y, mapWidth, mapHeight)) return { x, y };
  for (let r = 1; r < 30; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue; // Only check perimeter
        const nx = x + dx;
        const ny = y + dy;
        if (isWater(map, nx, ny, mapWidth, mapHeight)) {
          return { x: nx, y: ny };
        }
      }
    }
  }
  return null;
}
