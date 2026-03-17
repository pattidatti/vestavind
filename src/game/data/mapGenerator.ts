/**
 * Generates a simplified map of Europe/Mediterranean for the game world.
 * Each cell is a terrain type:
 *   0 = deep water
 *   1 = water (shallow/coastal)
 *   2 = coast/beach
 *   3 = land
 *   4 = mountain
 */

export const MAP_WIDTH = 200;
export const MAP_HEIGHT = 150;

export type TerrainType = 0 | 1 | 2 | 3 | 4;

// Simplified continental outlines — polygons defining land masses
// Coordinates are in tile-space (0-200, 0-150)
// These rough shapes represent: Scandinavia, British Isles, Western Europe,
// Iberian Peninsula, Italy, Balkans, North Africa, and Eastern Mediterranean
const LAND_POLYGONS: number[][][] = [
  // Scandinavia (Norway/Sweden)
  [
    [95, 5], [100, 3], [105, 5], [108, 10], [107, 20], [110, 25],
    [112, 30], [110, 35], [106, 38], [102, 35], [98, 30], [96, 25],
    [94, 20], [93, 15], [94, 10],
  ],
  // Denmark / Jutland
  [
    [96, 35], [100, 33], [102, 35], [101, 40], [98, 42], [96, 40],
  ],
  // British Isles - Great Britain
  [
    [75, 28], [80, 25], [83, 27], [84, 32], [82, 38], [80, 42],
    [78, 44], [76, 42], [74, 38], [73, 33],
  ],
  // Ireland
  [
    [68, 30], [72, 28], [74, 31], [73, 36], [70, 38], [67, 35],
  ],
  // France
  [
    [78, 45], [82, 42], [88, 42], [95, 43], [98, 46], [96, 52],
    [92, 56], [88, 58], [84, 58], [80, 56], [76, 52], [75, 48],
  ],
  // Iberian Peninsula (Spain/Portugal)
  [
    [68, 55], [75, 52], [80, 56], [84, 58], [82, 64], [78, 68],
    [72, 70], [66, 68], [62, 64], [64, 58],
  ],
  // Italy
  [
    [96, 52], [100, 50], [104, 52], [106, 56], [105, 60], [102, 65],
    [100, 70], [98, 72], [96, 70], [97, 65], [98, 60], [96, 56],
  ],
  // Balkans / Greece
  [
    [110, 45], [118, 42], [125, 45], [128, 50], [126, 55], [122, 60],
    [118, 65], [115, 62], [112, 58], [110, 52],
  ],
  // Turkey / Anatolia
  [
    [128, 48], [135, 45], [145, 44], [155, 46], [158, 50], [155, 54],
    [148, 56], [140, 55], [132, 54], [128, 52],
  ],
  // North Africa (Morocco to Libya)
  [
    [58, 78], [68, 74], [78, 72], [88, 73], [98, 76], [108, 78],
    [118, 76], [128, 75], [138, 76], [145, 78],
    [145, 95], [130, 95], [115, 95], [100, 95], [85, 95], [70, 95], [58, 95],
  ],
  // Sicily
  [
    [100, 72], [104, 71], [106, 73], [104, 76], [100, 76], [98, 74],
  ],
  // Sardinia
  [
    [92, 62], [95, 60], [96, 63], [95, 67], [92, 68], [90, 65],
  ],
  // Corsica
  [
    [92, 56], [94, 55], [95, 58], [93, 60], [91, 59],
  ],
  // Iceland
  [
    [50, 8], [56, 6], [60, 8], [58, 13], [53, 14], [49, 12],
  ],
  // Crete
  [
    [120, 70], [126, 69], [128, 71], [125, 73], [120, 73],
  ],
  // Cyprus
  [
    [142, 62], [147, 61], [148, 64], [143, 65],
  ],
  // Germany / Central Europe
  [
    [95, 38], [105, 36], [110, 38], [112, 42], [110, 45], [105, 48],
    [100, 50], [96, 52], [94, 48], [93, 44],
  ],
  // Poland / Eastern Europe
  [
    [110, 30], [120, 28], [128, 30], [130, 35], [128, 40], [125, 45],
    [118, 42], [112, 42], [110, 38],
  ],
  // Egypt / Nile Delta
  [
    [145, 70], [152, 68], [155, 72], [153, 78], [145, 78],
  ],
];

function pointInPolygon(x: number, y: number, polygon: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0],
      yi = polygon[i][1];
    const xj = polygon[j][0],
      yj = polygon[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLand(x: number, y: number): boolean {
  for (const polygon of LAND_POLYGONS) {
    if (pointInPolygon(x, y, polygon)) return true;
  }
  return false;
}

export function generateMap(): TerrainType[][] {
  const map: TerrainType[][] = [];

  // First pass: determine land vs water
  for (let y = 0; y < MAP_HEIGHT; y++) {
    map[y] = [];
    for (let x = 0; x < MAP_WIDTH; x++) {
      map[y][x] = isLand(x, y) ? 3 : 0;
    }
  }

  // Second pass: create coastal tiles (water adjacent to land = shallow water,
  // land adjacent to water = coast/beach)
  const coastMap: TerrainType[][] = map.map((row) => [...row]);
  for (let y = 1; y < MAP_HEIGHT - 1; y++) {
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      if (map[y][x] === 0) {
        // Water — check if adjacent to land
        let nearLand = false;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const ny = y + dy;
            const nx = x + dx;
            if (
              ny >= 0 &&
              ny < MAP_HEIGHT &&
              nx >= 0 &&
              nx < MAP_WIDTH &&
              map[ny][nx] === 3
            ) {
              nearLand = true;
            }
          }
        }
        if (nearLand) coastMap[y][x] = 1; // shallow water
      } else if (map[y][x] === 3) {
        // Land — check if adjacent to water
        let nearWater = false;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const ny = y + dy;
            const nx = x + dx;
            if (
              ny >= 0 &&
              ny < MAP_HEIGHT &&
              nx >= 0 &&
              nx < MAP_WIDTH &&
              map[ny][nx] === 0
            ) {
              nearWater = true;
            }
          }
        }
        if (nearWater) coastMap[y][x] = 2; // coast
      }
    }
  }

  // Third pass: add some mountains inland
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (coastMap[y][x] === 3) {
        // Check if deep inland (no coast nearby)
        let deepInland = true;
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const ny = y + dy;
            const nx = x + dx;
            if (
              ny >= 0 &&
              ny < MAP_HEIGHT &&
              nx >= 0 &&
              nx < MAP_WIDTH &&
              (coastMap[ny][nx] === 0 ||
                coastMap[ny][nx] === 1 ||
                coastMap[ny][nx] === 2)
            ) {
              deepInland = false;
            }
          }
        }
        // Pseudo-random mountains in inland areas
        if (deepInland && seededRandom(x * 7 + y * 13) > 0.7) {
          coastMap[y][x] = 4;
        }
      }
    }
  }

  return coastMap;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}
